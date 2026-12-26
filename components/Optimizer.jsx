"use client";
import { useState,useEffect,useRef } from "react";
import { GAMES,formatPrice } from "../lib/optimizer-catalog.js";
import { buildPlan,customizeScript } from "../lib/self-service.js";
import { cpu,gpu,fields,hardwareModelIdentity,hardwareModelFamilies,filteredHardwareModels } from "../lib/hardware-options.js";
import { INDIVIDUAL_SERVICES,SERVICE_GROUPS,estimateServices } from "../lib/individual-services.js";
const toggle=(set,id)=>set(p=>p.includes(id)?p.filter(v=>v!==id):[...p,id]);
import { browserSignals,missingHardware,fpsDiagnosis,detectionFields,mergeDetectedHardware } from "../lib/browser-diagnostics.js";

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
 const [services,setServices]=useState([]),[games,setGames]=useState([]),[components,setComponents]=useState({}),[other,setOther]=useState(""),[notes,setNotes]=useState("");
 const [category,setCategory]=useState("Limpieza"),[search,setSearch]=useState("");
 const selected=INDIVIDUAL_SERVICES.filter(s=>services.includes(s.id));
 const visible=INDIVIDUAL_SERVICES.filter(s=>search.trim()? (s.name+" "+s.detail+" "+s.group).toLocaleLowerCase("es").includes(search.trim().toLocaleLowerCase("es")):category==="Todos"||s.group===category);
 const estimate=estimateServices(services);
 const [plan,setPlan]=useState([]),[done,setDone]=useState([]),[error,setError]=useState(""),[detectBusy,setDetectBusy]=useState(null),[fieldStatuses,setFieldStatuses]=useState({}),[diagnosis,setDiagnosis]=useState(null),[downloadBusy,setDownloadBusy]=useState(false);
 useEffect(()=>{if(plan.length)document.getElementById("mango-plan")?.scrollIntoView({behavior:"smooth",block:"start"});},[plan]);
 const missing=missingHardware(components);
 const detectionLock=useRef(false);
 const dirty=()=>{setPlan([]);setDone([]);setDiagnosis(null);setError("");};
 const change=(key,value)=>{setFieldStatuses(p=>({...p,[key]:undefined}));setComponents(p=>({...p,[key]:value}));dirty();};
 function openHardware(){const el=document.getElementById("hardware-panel");if(el){el.open=true;el.scrollIntoView({behavior:"smooth",block:"start"});}}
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
 function runDiagnosis(){const result=fpsDiagnosis(components,games,other);setDiagnosis(result);if(!result.ready)openHardware();}
 function generate(e){e.preventDefault();if(!services.length){setError("Elegí al menos un servicio para generar tu plan.");return;}setError("");if(!missing.length)setDiagnosis(fpsDiagnosis(components,games,other));setPlan(buildPlan({services,games,components,goal:"fps",notes}));setDone([]);}
 async function download(){setDownloadBusy(true);setError("");try{const r=await fetch("/tools/mango-windows.ps1",{cache:"no-store"});if(!r.ok)throw Error("No se pudo descargar la herramienta.");const automation=plan.filter(p=>p.kind==="automatic").map(p=>p.id==="power"?"energy":p.id);const text=customizeScript(await r.text(),automation);const url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="mango-mi-optimizacion.ps1";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError(e.message);}finally{setDownloadBusy(false);}}
 return <section className="mango-optimizer" id="optimizar"><div className="builder-layout"><form id="mango-builder" className="request-form mango-flow" onSubmit={generate}>
 <section className="flow-section service-catalog"><div className="catalog-top"><div><h2>Elegí qué querés mejorar</h2><p className="muted">Combiná ajustes individuales. Podés volver a cambiar tu selección.</p></div><span className="catalog-count">{INDIVIDUAL_SERVICES.length} opciones</span></div>
 <div className="catalog-tools"><input type="search" aria-label="Buscar servicios" placeholder="Buscar un ajuste..." value={search} onChange={e=>setSearch(e.target.value)}/><button type="button" className="subtle-button" onClick={()=>{setServices([]);dirty();}} disabled={!services.length}>Quitar selección</button></div>
 <div className="category-tabs" aria-label="Filtrar servicios">{["Todos",...SERVICE_GROUPS].map(g=><button key={g} type="button" aria-pressed={!search&&category===g} onClick={()=>{setCategory(g);setSearch("");}} className={!search&&category===g?"active":""}>{g}{selected.filter(s=>g==="Todos"||s.group===g).length>0&&<span>{selected.filter(s=>g==="Todos"||s.group===g).length}</span>}</button>)}</div>
 <div className="mango-service-grid compact-services">{visible.map(service=><label key={service.id} className={"mango-service "+(services.includes(service.id)?"picked":"")}><input type="checkbox" checked={services.includes(service.id)} onChange={()=>{toggle(setServices,service.id);dirty();}}/><span className="service-copy"><strong>{service.name}</strong><small>{service.detail}</small><span className="service-meta">{service.time} · {service.mode}</span></span><span className="service-value">{formatPrice(service.price)}<small>ref.</small></span></label>)}</div>{!visible.length&&<p className="muted empty-services">No encontramos ajustes con esa búsqueda.</p>}
 <div className="catalog-foot"><button type="button" className="subtle-button" disabled={!visible.length} onClick={()=>{setServices(p=>[...new Set([...p,...visible.map(s=>s.id)])]);dirty();}}>Seleccionar visibles</button><small>Precios de referencia en ARS; sin cobros en esta versión.</small></div></section>
 <section className="flow-section optional-panel"><details id="hardware-panel" open><summary><span>Tu computadora <small>Opcional para el plan</small></span><span className="optional-caption">{3-missing.length} de 3 datos clave</span></summary>
 <div className="hardware-discovery"><div className="discovery-copy"><h3>Completá tus componentes</h3><p className="muted">Elegí tus datos en los menús o detectá lo que permita el navegador.</p></div><button type="button" className="primary detect-button" disabled={Boolean(detectBusy)} onClick={()=>detectHardware("all")}>{detectBusy==="all"?"Detectando…":"Detectar todo"}</button></div>
 <div className="hardware-grid">{fields.map(field=><HardwareInput key={field[0]} field={field} components={components} change={change} detect={detectHardware} busy={detectBusy} status={fieldStatuses[field[0]]}/>)}</div>
 <details className="hardware-guide"><summary>¿Cómo encuentro los datos de mi equipo?</summary><ol><li>Presioná <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Esc</kbd> para abrir el Administrador de tareas.</li><li>En <strong>Rendimiento</strong>, revisá CPU, GPU y el total de memoria.</li></ol><p className="muted">Si un dato no se detecta, podés completarlo manualmente o dejarlo vacío.</p></details>
 </details></section>
 <section className="flow-section optional-panel"><details><summary><span>Juegos y preferencias <small>Opcional</small></span><span className="optional-caption">{games.length?games.length+" juegos":"Elegir juegos"}</span></summary><p className="muted">Si jugás, elegí todos los juegos que quieras. También podés dejarlo vacío.</p><div className="game-chips">{GAMES.filter(g=>g.id!=="pc-general").map(g=><button key={g.id} type="button" className={"secondary "+(games.includes(g.id)?"selected-game":"")} aria-pressed={games.includes(g.id)} onClick={()=>{toggle(setGames,g.id);dirty();}}>{g.name}{games.includes(g.id)?" ✓":""}</button>)}</div>{games.includes("other")&&<div className="field"><label htmlFor="otherGame">Otro juego (opcional)</label><input id="otherGame" value={other} maxLength={80} onChange={e=>{setOther(e.target.value);dirty();}}/></div>}<div className="field"><label htmlFor="notes">Notas para vos (opcional)</label><textarea id="notes" maxLength={1000} rows={2} value={notes} placeholder="Ej. tirones al entrar a partidas. No incluyas datos personales." onChange={e=>{setNotes(e.target.value);dirty();}}/></div></details></section>
 {error&&<p role="alert" className="feedback error">{error}</p>}
 </form><div className="builder-side"> <section className="fps-panel fps-sidebar-card"><div className="fps-panel-heading"><div><h2>FPS posibles</h2><p className="muted">Rendimiento de tu equipo en juegos</p></div></div>
 <div className="fps-hero-metric"><strong>{missing.length?"—":diagnosis?.ready?"Sin medición":"Por analizar"}</strong><span>FPS en juego</span><p>{missing.length?"Completá CPU, GPU y RAM para obtener recomendaciones.": "No hay un benchmark de juego disponible. Los FPS reales dependen del juego, resolución y ajustes."}</p></div>
 {missing.length>0?<div className="fps-wait"><p>Primero necesitamos conocer estos componentes:</p><div className="missing-chips">{missing.map(x=><span key={x}>{x}</span>)}</div><button type="button" className="secondary" onClick={openHardware}>Completar componentes →</button><small>Podés saltear este diagnóstico y generar el plan general.</small></div>:<div className="fps-ready"><div><strong>{components.cpuModel} · {components.gpuModel} · {components.ramSize}</strong><p className="muted">Hardware confirmado. {games.length?"El análisis incluye tus juegos elegidos.":"Podés elegir juegos para obtener recomendaciones específicas."}</p></div><button type="button" className="primary" onClick={runDiagnosis}>Analizar rendimiento</button></div>}
 {diagnosis?.ready&&<div className="fps-report" role="status"><div className="fps-report-top"><h3>Recomendaciones para tu equipo</h3><span>Diagnóstico local</span></div>{diagnosis.priorities.map(item=><article key={item.name}><strong>{item.name}</strong><p>{item.detail}</p></article>)}{diagnosis.games.length>0&&<><h4>Ajustes según el juego</h4>{diagnosis.games.map(g=><article key={g.id}><strong>{g.id==="other"?g.name:GAMES.find(x=>x.id===g.id)?.name||g.name}</strong><p>{g.detail}</p></article>)}</>}<p className="fps-disclaimer">No es un benchmark de juegos: una página web no puede medir los FPS reales de Fortnite u otros juegos. Para saber tus FPS máximos reales, probá los ajustes en juego y compará la misma escena.</p></div>}
 </section>
<aside className="builder-summary"><h2>Tu optimización</h2><p className="muted">{selected.length?selected.length+(selected.length===1?" ajuste seleccionado":" ajustes seleccionados"):"Elegí los ajustes que necesitás."}</p>{selected.length>0?<ul className="chosen-list">{selected.map(item=><li key={item.id}><span>{item.name}</span><strong>{formatPrice(item.price)}</strong><button type="button" aria-label={"Quitar "+item.name} onClick={()=>{toggle(setServices,item.id);dirty();}}>×</button></li>)}</ul>:<div className="empty-summary">Todavía no elegiste servicios.</div>}<div className="estimate-line"><span>Valor de referencia</span><strong>{formatPrice(estimate)} <small>ARS</small></strong></div><button type="submit" form="mango-builder" className="primary generate-button" disabled={!selected.length}>Generar mi plan <span>→</span></button><p className="payment-note">No se solicita pago ni registro. Los importes son provisionales y no representan un presupuesto definitivo.</p></aside></div></div>
 {plan.length>0&&<section id="mango-plan" className="self-results" aria-label="Plan de optimización"><div className="self-result-heading"><div><p className="eyebrow"><span/> TU PLAN PERSONALIZADO</p><h2>Tu optimización está lista</h2></div><b>{done.length} de {plan.length} pasos completados</b></div>{notes.trim()&&<p className="plan-user-note"><strong>Tus notas:</strong> {notes}</p>}<progress value={done.length} max={plan.length} aria-label="Progreso del plan"/>{plan.some(p=>p.kind==="automatic")&&<div className="portal-card auto-card"><h3>Descargá la herramienta para los ajustes compatibles</h3><p>Descargá el archivo personalizado según tus servicios. Los cambios disponibles se muestran antes de aplicarlos, con opciones de restauración. Los demás pasos quedan como guía. No hace falta ejecutar nada como administrador ni desactivar protecciones.</p><button type="button" disabled={downloadBusy} className="primary" onClick={download}>{downloadBusy?"Preparando…":"Descargar mi optimización"}</button><p className="muted">Revisá el archivo antes de ejecutarlo. Si Windows lo bloquea, no cambies la política de ejecución. Es una herramienta de prueba.</p></div>}<div className="portal-card"><h3>Antes de modificar Windows</h3><p>Registrá la configuración actual y, si vas a hacer cambios delicados manualmente, creá un punto de restauración desde Windows. La herramienta no toca BIOS, registro ni seguridad.</p></div><h3>Pasos recomendados</h3><div className="plan-list">{plan.map((step,i)=><article className={"plan-row "+(done.includes(step.id)?"is-done":"")} key={step.id}><details open={i===0?true:undefined}><summary><span className="plan-number">{String(i+1).padStart(2,"0")}</span><span><strong>{step.title}</strong><small>{step.time} · {step.impact} · {step.kind==="automatic"?"Automatizable":step.kind==="settings"?"Windows":"Guiado"}</small></span></summary><div className="plan-detail"><p>{step.detail}</p>{step.uri&&<a className="text-link" href={step.uri}>Abrir configuración de Windows →</a>}</div></details><label className="plan-check"><input type="checkbox" checked={done.includes(step.id)} onChange={()=>toggle(setDone,step.id)}/><span>Hecho</span></label></article>)}</div><div className="portal-card"><h3>Comprobá los FPS en tu juego</h3><p>Medí los FPS con el contador del juego en una escena repetible antes y después de cambiar cada ajuste. El diagnóstico está orientado a maximizar los FPS sin inventar resultados ni sacrificar estabilidad.</p></div></section>}
 </section>;
}
