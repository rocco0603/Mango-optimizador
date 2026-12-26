"use client";
import {useState,useEffect,useRef} from "react";
import {GAMES} from "../lib/optimizer-catalog.js";
import {cpu,gpu,requiredFields,optionalFields,optionalGpuMemory,hardwareModelIdentity,hardwareModelFamilies,filteredHardwareModels} from "../lib/hardware-options.js";
import {browserSignals,missingHardware,detectionFields,mergeDetectedHardware} from "../lib/browser-diagnostics.js";
import {WINDOWS_INVENTORY_COMMAND,parseWindowsInventory} from "../lib/local-hardware.js";
import {getFpsEstimate,fpsEstimates,FPS_REFERENCES} from "../lib/fps-estimates.js";
function HardwareInput({field,components,change,detect,busy,status,optional=false}){
 const [key,label,options]=field;
 const [custom,setCustom]=useState(false);
 const [brand,setBrand]=useState(""),[family,setFamily]=useState("");
 const catalog=key==="cpuModel"?cpu:key==="gpuModel"?gpu:null;
 const groups=catalog?filteredHardwareModels(key,brand,family):null;
 const list=groups?Object.values(groups).flat():options;
 const value=components[key]||"";
 const identity=catalog?hardwareModelIdentity(key,value):{};
 const families=catalog?[...new Set([...hardwareModelFamilies(key,brand),...(identity.brand===brand&&identity.family?[identity.family]:[])])]:[];
 const customOption=value&&!list.includes(value)?value:null;
 const exact=status?.kind==="found"&&value===status.value;
 // A detected model selects its own independent brand and family filters.
 useEffect(()=>{if(exact){setCustom(false);if(catalog){const found=hardwareModelIdentity(key,value);setBrand(found.brand);setFamily(found.family);}}},[exact,key,value,catalog]);
 function chooseBrand(next){
  setBrand(next);setFamily("");
  if(value&&next&&identity.brand!==next){setCustom(false);change(key,"");}
 }
 function chooseFamily(next){
  setFamily(next);
  if(value&&next&&identity.family!==next){setCustom(false);change(key,"");}
 }
 function chooseModel(next){
  if(next==="__custom"){setCustom(true);change(key,"");return;}
  setCustom(false);change(key,next);
  if(catalog&&next){const found=hardwareModelIdentity(key,next);if(found.brand){setBrand(found.brand);setFamily(found.family);}}
 }
 return <div className="field hardware-field">
  <label htmlFor={key}>{label}</label>
  {catalog&&<div className="hardware-model-filters">
   <div><label htmlFor={key+"-brand"}>Marca</label><select id={key+"-brand"} value={brand} onChange={e=>chooseBrand(e.target.value)}><option value="">Todas</option>{Object.keys(catalog).map(name=><option key={name} value={name}>{name}</option>)}</select></div>
   <div><label htmlFor={key+"-family"}>Serie</label><select id={key+"-family"} value={family} disabled={!brand||!families.length} onChange={e=>chooseFamily(e.target.value)}><option value="">Todas</option>{families.map(name=><option key={name} value={name}>{name}</option>)}</select></div>
  </div>}
  <select id={key} value={custom?"__custom":value} onChange={e=>chooseModel(e.target.value)}>
   <option value="">{catalog?"Seleccioná el modelo":optional?"No sé / sin completar":"Seleccioná una opción"}</option>
   {groups?Object.entries(groups).map(([name,models])=><optgroup key={name} label={name}>{models.map(x=><option key={x} value={x}>{x}</option>)}</optgroup>):options.map(x=><option key={x} value={x}>{x}</option>)}
   {customOption&&<option value={customOption}>{customOption}</option>}
   {!optional&&<option value="__custom">Otro (escribir manualmente)</option>}
  </select>
  {custom&&<input aria-label={label+" personalizado"} maxLength={100} value={value} placeholder="Escribí el dato" onChange={e=>change(key,e.target.value)}/>}
  {["gpuModel","os"].includes(key)&&<button className="hardware-detect-one" type="button" disabled={Boolean(busy)} onClick={()=>{setCustom(false);detect(key);}}>{busy===key?"Detectando…":"Detectar automáticamente"}</button>}
  {status&&<small role="status" className={"field-detection "+(exact?"found":"")}>{status.kind==="found"&&!exact&&value?"Se conservó el dato manual.":status.kind==="found"&&!exact?"No se completó por incompatibilidad. Revisá el menú.":status.message}</small>}
 </div>;
}


export default function FpsCalculator(){
 const [game,setGame]=useState("pc-general"),[components,setComponents]=useState({});
 const [error,setError]=useState(""),[detectBusy,setDetectBusy]=useState(null),[fieldStatuses,setFieldStatuses]=useState({});
 const [inventoryText,setInventoryText]=useState(""),[inventoryGPUs,setInventoryGPUs]=useState([]),[inventoryMessage,setInventoryMessage]=useState(""),[copied,setCopied]=useState(false);
 const vramOptions=optionalGpuMemory(components);
 const missing=missingHardware(components),{fps,matchFps,reason}=getFpsEstimate(components,game),detectionLock=useRef(false);
 const dirty=()=>setError("");
 const change=(key,value)=>{setFieldStatuses(p=>({...p,[key]:undefined}));setComponents(p=>({...p,[key]:value,...(key==="gpuModel"?{gpuMemory:""}:{})}));dirty();};
 function importInventory(){
  try{
   const {values,gpus}=parseWindowsInventory(inventoryText);
   setComponents(p=>mergeDetectedHardware(p,values));
   setFieldStatuses(p=>({...p,...Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{kind:"found",value,message:"Importado del diagnóstico de Windows."}]))}));
   setInventoryGPUs(gpus.length>1?gpus:[]);
   setInventoryText("");setInventoryMessage(gpus.length>1?"Seleccioná la gráfica que usás para jugar.":"Diagnóstico importado. Se conservaron los datos que ya habías completado.");
  }catch(e){setInventoryMessage(e.message);}
 }
 function selectImportedGPU(value){
  if(!value)return;
  setComponents(p=>({...p,gpuModel:value,gpuMemory:""}));
  setFieldStatuses(p=>({...p,gpuModel:{kind:"found",value,message:"Seleccionada del diagnóstico de Windows."}}));
 }
 async function copyInventory(){
  try{await navigator.clipboard.writeText(WINDOWS_INVENTORY_COMMAND);setCopied(true);}
  catch{setCopied(false);setInventoryMessage("No pudimos copiar automáticamente. Seleccioná el comando y copialo.");}
 }
 async function detectHardware(target="all"){
  if(detectionLock.current)return;
  detectionLock.current=true;setDetectBusy(target);dirty();
  try{
   let renderer="";
   if(target==="all"||target==="gpuModel"){
    try{const canvas=document.createElement("canvas"),gl=canvas.getContext("webgl2")||canvas.getContext("webgl");const ext=gl?.getExtension("WEBGL_debug_renderer_info");if(ext)renderer=String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||"");gl?.getExtension("WEBGL_lose_context")?.loseContext();}catch{}
   }
   // Read only useful browser signals; no exact CPU/RAM model is guessed.
   const data=browserSignals({platform:navigator.platform,userAgentData:navigator.userAgentData},{},renderer);
   const {values,statuses}=detectionFields(data,target);
   const shown=Object.fromEntries(Object.entries(statuses).filter(([key])=>["gpuModel","os"].includes(key)));
   setComponents(p=>mergeDetectedHardware(p,values,data));
   setFieldStatuses(p=>({...p,...Object.fromEntries(Object.entries(shown).map(([key,status])=>[key,{...status,value:values[key]}]))}));
  }catch{setError("No pudimos leer los datos del navegador. Podés completar los componentes manualmente.");}
  finally{detectionLock.current=false;setDetectBusy(null);}
 }


 return <div className="builder-layout fps-page-layout">
  <section className="flow-section fps-inputs" id="hardware-panel">
   <div className="field fps-game-select"><label htmlFor="game">Juego</label><select id="game" value={game} onChange={e=>setGame(e.target.value)}>{GAMES.filter(g=>g.id!=="other").map(g=><option key={g.id} value={g.id}>{g.id==="pc-general"?"Seleccioná un juego":g.name}</option>)}</select></div>
   <div className="hardware-discovery"><div className="discovery-copy"><h3>Tu computadora</h3><p className="muted">Detectá gráfica y sistema si tu navegador lo permite. Completá los otros datos necesarios manualmente.</p></div><button type="button" className="primary detect-button" disabled={Boolean(detectBusy)} onClick={()=>detectHardware("all")}>{detectBusy==="all"?"Detectando…":"Detectar disponibles"}</button></div>
   <details className="hardware-guide local-inventory"><summary>Completar más componentes desde Windows</summary>
    <p className="muted">Opcional. Lee CPU, GPU, RAM, cantidad de memorias y tipo de equipo sin instalar nada, sin administrador y sin enviar datos a Mango.</p>
    <ol><li>Copiá el comando y pegalo en PowerShell de Windows; presioná Enter.</li><li>El resultado se copia al portapapeles. Pegalo abajo e importalo.</li></ol>
    <button className="secondary" type="button" onClick={copyInventory}>{copied?"Comando copiado":"Copiar comando de diagnóstico"}</button>
    <textarea readOnly aria-label="Comando de diagnóstico" value={WINDOWS_INVENTORY_COMMAND} rows={2} className="inventory-command"/>
    <label htmlFor="inventory-json">Resultado del diagnóstico</label>
    <textarea id="inventory-json" rows={2} maxLength={12000} value={inventoryText} onChange={e=>setInventoryText(e.target.value)} placeholder="Pegá el resultado aquí"/>
    <button type="button" className="primary" disabled={!inventoryText.trim()} onClick={importInventory}>Importar componentes</button>
    {inventoryGPUs.length>1&&<div className="field"><label htmlFor="inventory-gpu">Gráfica que usás para jugar</label><select id="inventory-gpu" value={inventoryGPUs.includes(components.gpuModel)?components.gpuModel:""} onChange={e=>selectImportedGPU(e.target.value)}><option value="">Seleccioná la GPU</option>{inventoryGPUs.map(gpu=><option key={gpu} value={gpu}>{gpu}</option>)}</select></div>}
    {inventoryMessage&&<p role="status" className="muted">{inventoryMessage}</p>}
   </details>
   <h3>Componentes necesarios</h3><div className="hardware-grid">{requiredFields.map(field=><HardwareInput key={field[0]} field={field} components={components} change={change} detect={detectHardware} busy={detectBusy} status={fieldStatuses[field[0]]}/>)}</div>
   <details className="hardware-guide"><summary>Datos opcionales para afinar el cálculo</summary><p className="muted">Completá solo lo que sabés. Si los dejás vacíos, igual podés calcular tus FPS.</p><div className="hardware-grid">{optionalFields.map(field=><HardwareInput key={field[0]} field={field} components={components} change={change} detect={detectHardware} busy={detectBusy} status={fieldStatuses[field[0]]} optional/>)}{vramOptions.length>0&&<HardwareInput field={["gpuMemory","Memoria de la gráfica",vramOptions]} components={components} change={change} detect={detectHardware} busy={detectBusy} optional/>}</div>{vramOptions.length>0&&!components.gpuMemory&&<p className="muted">Si no conocés la memoria de la gráfica, se usa la versión de referencia de ese modelo.</p>}<p className="muted">¿Cantidad de memorias? En el Administrador de tareas, Rendimiento → Memoria, revisá “Ranuras usadas”, si aparece.</p></details>
   <details className="hardware-guide"><summary>¿Cómo encuentro los datos de mi equipo?</summary><ol><li>Presioná <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Esc</kbd> para abrir el Administrador de tareas.</li><li>En <strong>Rendimiento</strong>, revisá el modelo de CPU, GPU y la memoria instalada.</li></ol><p className="muted">El navegador no puede saber con precisión el modelo del procesador ni la RAM instalada.</p></details>
   {error&&<p role="alert" className="feedback error">{error}</p>}
  </section>
  <div className="fps-calculation-result"><section className="fps-panel fps-sidebar-card"><div className="fps-panel-heading"><div><h2>Rendimiento esperado</h2><p className="muted">1080p · gráficos mínimos competitivos</p></div></div>
 {game==="pc-general"?<div className="fps-wait"><p>Elegí un juego para calcular sus FPS.</p></div>:missing.length?<div className="fps-wait"><p>Completá los componentes faltantes.</p><div className="missing-chips">{missing.map(x=><span key={x}>{x}</span>)}</div></div>:<div className="fps-result-list" aria-live="polite"><article className="fps-game-result"><div className="fps-game-label"><span>{GAMES.find(g=>g.id===game)?.name}</span>{matchFps!==null?<small>En partida · Battle Royale</small>:FPS_REFERENCES[game]?.scenario&&<small>{FPS_REFERENCES[game].scenario}</small>}</div>{fps!==null?<strong>~{matchFps??fps} <small>FPS</small></strong>:<small>{reason}</small>}</article>{matchFps!==null&&<article className="fps-game-result"><div className="fps-game-label"><span>Escena favorable</span><small>Ej. creativo ligero</small></div><strong>~{fps} <small>FPS</small></strong></article>}</div>}
 {fps!==null&&<details className="hardware-guide"><summary>Ver otros juegos con este equipo</summary><div className="fps-result-list">{fpsEstimates(components,GAMES.filter(g=>g.id!==game&&FPS_REFERENCES[g.id]).map(g=>g.id)).map(result=><article key={result.id} className="fps-game-result"><div className="fps-game-label"><span>{GAMES.find(g=>g.id===result.id)?.name}</span>{result.matchFps!==null?<small>En partida</small>:result.scenario&&<small>{result.scenario}</small>}</div>{result.fps===null?<small>Sin referencia</small>:<strong>~{result.matchFps??result.fps} <small>FPS</small></strong>}</article>)}</div></details>}
 <p className="fps-disclaimer">Estimación orientativa del potencial del equipo bien configurado. No es un mínimo estable medido ni una mejora garantizada tras comprar una optimización. <a href={FPS_REFERENCES[game]?.source||"https://www.pc-metrics.com/en/fps/rtx-4060/"} target="_blank" rel="noreferrer">Referencia del juego</a>{FPS_REFERENCES[game]?.matchReference&&<> · <a href={FPS_REFERENCES[game].matchReference.source} target="_blank" rel="noreferrer">Referencia de partida</a>. La partida se modela con una prueba en partida y <a href={FPS_REFERENCES[game].secondSource} target="_blank" rel="noreferrer">otra referencia de gameplay</a> no idéntica; las escenas intensas pueden rendir menos.</>}{components.ramModules==="1 módulo"&&<> · <a href="https://www.techspot.com/article/3066-single-stick-vs-dual-channel-ram/" target="_blank" rel="noreferrer">Referencia de memoria</a> (ajuste orientativo en escritorio).</>} · Índices FPSHQ: <a href="https://fpshq.com/en/data/cpu-rating/" target="_blank" rel="noreferrer">CPU</a> / <a href="https://fpshq.com/en/data/gpu-rating/" target="_blank" rel="noreferrer">GPU</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, octubre de 2026, vía <a href="https://www.gameintellab.com/data-sources" target="_blank" rel="noreferrer">GameIntelLab</a>). Modelo experimental.</p></section><a className="secondary button fps-back-plans" href="/#optimizar">Ver planes de optimización →</a><a className="secondary button fps-back-plans" href="/benchmark">Comparar FPS medidos antes y después →</a></div>
 </div>;
}
