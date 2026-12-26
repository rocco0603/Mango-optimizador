"use client";
import {useState,useEffect,useRef} from "react";
import {GAMES,formatPrice} from "../lib/optimizer-catalog.js";
import {cpu,gpu,fields,hardwareModelIdentity,hardwareModelFamilies,filteredHardwareModels} from "../lib/hardware-options.js";
import {browserSignals,missingHardware,detectionFields,mergeDetectedHardware} from "../lib/browser-diagnostics.js";
import {estimateMaximumFPS,FPS_REFERENCES} from "../lib/fps-estimates.js";
import {AUTOMATED_SERVICES,selectedModules,buildOptimizationScript} from "../lib/automated-services.js";
function HardwareInput({field,components,change,detect,busy,status}){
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
   <option value="">{catalog?"Seleccioná el modelo":"Seleccioná una opción"}</option>
   {groups?Object.entries(groups).map(([name,models])=><optgroup key={name} label={name}>{models.map(x=><option key={x} value={x}>{x}</option>)}</optgroup>):options.map(x=><option key={x} value={x}>{x}</option>)}
   {customOption&&<option value={customOption}>{customOption}</option>}
   <option value="__custom">Otro (escribir manualmente)</option>
  </select>
  {custom&&<input aria-label={label+" personalizado"} maxLength={100} value={value} placeholder="Escribí el dato" onChange={e=>change(key,e.target.value)}/>}
  <button className="hardware-detect-one" type="button" disabled={Boolean(busy)} onClick={()=>{setCustom(false);detect(key);}}>{busy===key?"Detectando…":"Detectar automáticamente"}</button>
  {status&&<small role="status" className={"field-detection "+(exact?"found":"")}>{status.kind==="found"&&!exact&&value?"Se conservó el dato manual.":status.kind==="found"&&!exact?"No se completó por incompatibilidad. Revisá el menú.":status.message}</small>}
 </div>;
}

export default function Optimizer(){
 const [services,setServices]=useState([]),[game,setGame]=useState("pc-general"),[components,setComponents]=useState({});
 const [error,setError]=useState(""),[detectBusy,setDetectBusy]=useState(null),[fieldStatuses,setFieldStatuses]=useState({}),[downloadBusy,setDownloadBusy]=useState(false);
 const selected=selectedModules(services),missing=missingHardware(components),fps=estimateMaximumFPS(components,game);
 const estimate=selected.reduce((sum,s)=>sum+s.price,0);
 const detectionLock=useRef(false);
 const dirty=()=>setError("");
 const change=(key,value)=>{setFieldStatuses(p=>({...p,[key]:undefined}));setComponents(p=>({...p,[key]:value}));dirty();};
 function toggle(id){setServices(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);dirty();}
 async function detectHardware(target="all"){
  if(detectionLock.current)return;
  detectionLock.current=true;setDetectBusy(target);dirty();
  try{
   let renderer="";
   if(target==="all"||target==="gpuModel"){
    try{const canvas=document.createElement("canvas"),gl=canvas.getContext("webgl2")||canvas.getContext("webgl");const ext=gl?.getExtension("WEBGL_debug_renderer_info");if(ext)renderer=String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||"");gl?.getExtension("WEBGL_lose_context")?.loseContext();}catch{}
   }
   // Read only signals that can help with one of the five fields.
   const data=browserSignals({hardwareConcurrency:navigator.hardwareConcurrency,deviceMemory:navigator.deviceMemory,platform:navigator.platform,userAgentData:navigator.userAgentData},{},renderer);
   const {values,statuses}=detectionFields(data,target);
   setComponents(p=>mergeDetectedHardware(p,values,data));
   setFieldStatuses(p=>({...p,...Object.fromEntries(Object.entries(statuses).map(([key,status])=>[key,{...status,value:values[key]}]))}));
  }catch{setError("No pudimos leer los datos del navegador. Podés completar los componentes manualmente.");}
  finally{detectionLock.current=false;setDetectBusy(null);}
 }

 async function download(e){e.preventDefault();setDownloadBusy(true);setError("");try{const r=await fetch("/tools/mango-windows.ps1",{cache:"no-store"});if(!r.ok)throw Error("No se pudo descargar la herramienta.");const script=buildOptimizationScript(await r.text(),services);const url=URL.createObjectURL(new Blob(["\ufeff",script],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="mango-"+selected.map(s=>s.id).join("-")+".ps1";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError(e.message);}finally{setDownloadBusy(false);}}
 return <section className="mango-optimizer" id="optimizar"><div className="builder-layout"><form id="mango-builder" className="request-form mango-flow" onSubmit={download}>
 <section className="flow-section optional-panel"><details id="hardware-panel" open><summary><span>Tu computadora <small>Opcional</small></span><span className="optional-caption">{3-missing.length} de 3 datos clave</span></summary>
 <div className="hardware-discovery"><div className="discovery-copy"><h3>Componentes y juego</h3><p className="muted">Elegí tus datos en los menús o detectá lo que permita el navegador.</p></div><button type="button" className="primary detect-button" disabled={Boolean(detectBusy)} onClick={()=>detectHardware("all")}>{detectBusy==="all"?"Detectando…":"Detectar todo"}</button></div>
 <div className="hardware-grid">{fields.map(field=><HardwareInput key={field[0]} field={field} components={components} change={change} detect={detectHardware} busy={detectBusy} status={fieldStatuses[field[0]]}/>)}</div>
 <details className="hardware-guide"><summary>¿Cómo encuentro los datos de mi equipo?</summary><ol><li>Presioná <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Esc</kbd> para abrir el Administrador de tareas.</li><li>En <strong>Rendimiento</strong>, revisá CPU, GPU y el total de memoria.</li></ol><p className="muted">Si un dato no se detecta, podés completarlo manualmente o dejarlo vacío.</p></details>
 <div className="field"><label htmlFor="game">Juego</label><select id="game" value={game} onChange={e=>setGame(e.target.value)}>{GAMES.filter(g=>g.id!=="other").map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
 </details></section>

 <section className="flow-section service-catalog"><div className="catalog-top"><div><h2>Elegí qué querés optimizar</h2><p className="muted">Todos los ajustes se aplican mediante un archivo personalizado.</p></div></div>
 <div className="mango-service-grid compact-services">{AUTOMATED_SERVICES.map(s=><label key={s.id} className={"mango-service "+(services.includes(s.id)?"picked":"")}><input type="checkbox" checked={services.includes(s.id)} onChange={()=>toggle(s.id)}/><span className="service-copy"><strong>{s.name}</strong><small>{s.detail}</small></span><span className="service-value">{formatPrice(s.price)}</span></label>)}</div>
 <div className="catalog-foot"><button type="button" className="subtle-button" onClick={()=>{setServices(selected.length===AUTOMATED_SERVICES.length?[]:AUTOMATED_SERVICES.map(s=>s.id));dirty();}}>{selected.length===AUTOMATED_SERVICES.length?"Quitar selección":"Seleccionar todo"}</button></div></section>
 {error&&<p role="alert" className="feedback error">{error}</p>}
 </form><div className="builder-side"><section className="fps-panel fps-sidebar-card"><div className="fps-panel-heading"><div><h2>FPS máximos estimados</h2><p className="muted">1080p · gráficos mínimos competitivos</p></div></div>
 {game==="pc-general"?<div className="fps-wait"><p>Elegí un juego para calcular sus FPS.</p></div>:missing.length?<div className="fps-wait"><p>Completá los componentes faltantes.</p><div className="missing-chips">{missing.map(x=><span key={x}>{x}</span>)}</div></div>:<div className="fps-result-list" aria-live="polite"><article className="fps-game-result"><div className="fps-game-label"><span>{GAMES.find(g=>g.id===game)?.name}</span>{FPS_REFERENCES[game]?.scenario&&<small>{FPS_REFERENCES[game].scenario}</small>}</div>{fps!==null?<strong>~{fps} <small>FPS</small></strong>:<small>Sin datos suficientes</small>}</article></div>}
 <p className="fps-disclaimer">Objetivo de rendimiento estimado en condiciones favorables; no es una medición ni una garantía. <a href={FPS_REFERENCES[game]?.source||"https://www.pc-metrics.com/en/fps/rtx-4060/"} target="_blank" rel="noreferrer">Referencia del juego</a> · <a href="https://github.com/emilioagustin83/pc-game-fps-dataset" target="_blank" rel="noreferrer">Datos GPU (CC BY 4.0)</a>.</p></section>
 <aside className="builder-summary"><h2>Tu optimización</h2>{selected.length?<ul className="chosen-list">{selected.map(s=><li key={s.id}><span>{s.name}</span><strong>{formatPrice(s.price)}</strong><button type="button" aria-label={"Quitar "+s.name} onClick={()=>toggle(s.id)}>×</button></li>)}</ul>:<p className="muted">Elegí las optimizaciones que necesitás.</p>}
 <div className="estimate-line"><span>Total de referencia</span><strong>{formatPrice(estimate)} <small>ARS</small></strong></div><button type="submit" form="mango-builder" className="primary generate-button" disabled={!selected.length||downloadBusy}>{downloadBusy?"Preparando…":"Descargar archivo de prueba"}</button><p className="payment-note">Versión de prueba sin cobro. El archivo contiene únicamente los módulos seleccionados, requiere Windows y permisos de administrador, y se detiene si no puede crear un punto de restauración nuevo.</p></aside></div></div></section>;
}
