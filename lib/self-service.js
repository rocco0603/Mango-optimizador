import { GAMES,GOALS } from "./optimizer-catalog.js";
import { INDIVIDUAL_SERVICES } from "./individual-services.js";
export const SELF_SERVICES=[
 {id:"cleanup",name:"Limpieza digital",detail:"Revisar temporales, espacio y aplicaciones innecesarias.",icon:"⌁"},
 {id:"startup",name:"Inicio y fluidez de Windows",detail:"Mejorar el arranque y reducir carga innecesaria.",icon:"↗"},
 {id:"gaming",name:"FPS y configuración gaming",detail:"Ajustes de juegos, pantalla, gráfica y energía.",icon:"▣"},
 {id:"stability",name:"Estabilidad y menos tirones",detail:"Detectar uso alto de CPU, RAM, disco y drivers.",icon:"◴"},
 {id:"network",name:"Conexión y latencia",detail:"Revisar pérdidas, estabilidad y tráfico en segundo plano.",icon:"⌘"},
 {id:"thermal",name:"Temperatura y consumo",detail:"Medir temperaturas y revisar ajustes de rendimiento, sin intervenciones físicas.",icon:"◇"}
];
const legacyIds=new Set(SELF_SERVICES.map(s=>s.id));
const ids=new Set([...legacyIds,...INDIVIDUAL_SERVICES.map(s=>s.id)]);
const clean=(v,max=100)=>typeof v==="string"?v.trim().slice(0,max):"";
export function selectedServices(input){return Array.isArray(input)?[...new Set(input.filter(id=>ids.has(id)))]:[];}
export function importDiagnostic(data){
 if(!data||typeof data!=="object"||Array.isArray(data)||data.schema!==1)throw new Error("El archivo no es un diagnóstico Mango válido.");
 return {cpuModel:clean(data.cpu),gpuModel:clean(data.gpu),ramSize:typeof data.ramGB==="number"&&Number.isFinite(data.ramGB)&&data.ramGB>0&&data.ramGB<=4096?String(Math.round(data.ramGB))+" GB":"",os:clean(data.os),device:data.device==="desktop"?"PC de escritorio":data.device==="laptop"?"Notebook":"",storage:clean(data.storage)};
}
const make=(id,title,detail,time,impact,kind="manual",uri=null)=>({id,title,detail,time,impact,kind,uri});
function buildLegacyPlan(input={}){
 const selected=selectedServices(input.services);if(!selected.length)return [];
 const has=x=>selected.includes(x),games=Array.isArray(input.games)?input.games.filter(id=>GAMES.some(g=>g.id===id)&&id!=="pc-general"):[],hw=input.components||{},goal=GOALS.find(g=>g.id===input.goal)?.id||"";
 const plan=[],push=(...args)=>plan.push(make(...args));
 const unsupported=/linux|macos/i.test(hw.os||"");if(unsupported){push("other-os","Sistema no compatible","Los ajustes automáticos están diseñados para Windows. No ejecutes esta herramienta en otro sistema.","1 min","Esencial");return plan;}
 push("baseline","Registrá el estado inicial","Si tenés una medición, guardala; si no, podés continuar sin ella. Compará cada cambio por separado.","2–5 min","Esencial");
 if(has("cleanup")){
  push("temp","Revisá y separá temporales antiguos","La herramienta local identifica archivos temporales del usuario sin tocar Descargas, documentos, registro ni aplicaciones. Podés mover candidatos a una cuarentena reversible; eso no libera espacio hasta que decidas descartarlos.","3–5 min","Variable","automatic");
  push("storage","Liberá espacio de forma controlada","Abrí Almacenamiento → Archivos temporales. Revisá qué categorías seleccionás; no marques Descargas ni archivos que quieras conservar.","3–10 min","Variable","settings","ms-settings:storagesense");
  push("apps","Revisá aplicaciones que ya no usás","Desinstalá únicamente programas que reconozcas y que no necesites. No elimines drivers, anticheat ni herramientas de seguridad.","5–15 min","Variable","settings","ms-settings:appsfeatures");
 }
 if(has("startup"))push("startup","Reducí programas al iniciar Windows","Desactivá únicamente aplicaciones no esenciales que conozcas. Conservá antivirus, controladores y funciones necesarias.","3–5 min","Medio","settings","ms-settings:startupapps");
 if(has("gaming")){
  push("game-mode","Revisá el Modo Juego","Comprobá que el Modo Juego esté activo y compará la misma situación antes y después.","1 min","Variable","settings","ms-settings:gaming-gamemode");
  const graphics=games.includes("fortnite")?"En Fortnite, compará los modos de renderizado compatibles y reducí sombras y efectos por separado.":games.length?"En los juegos elegidos, probá sombras y efectos por separado, sin cambiar varias opciones a la vez.":"En el juego que uses, probá reducir sombras y efectos de forma gradual.";
  push("graphics","Configurá gráficos según el equipo",graphics+" Revisá también resolución y límite de FPS.","5–10 min","Alto si limita la GPU","manual");
  push("refresh","Comprobá la frecuencia del monitor","Elegí una frecuencia compatible en Pantalla avanzada. Los FPS superiores a los Hz todavía pueden afectar la respuesta de entrada.","2 min","Variable","settings","ms-settings:display-advanced");
  if(hw.device==="PC de escritorio")push("power","Probá el plan de energía de alto rendimiento","Opción reversible solo para escritorio confirmado. Puede aumentar temperatura y consumo; no garantiza más FPS.","2 min","Variable","automatic");
 }
 if(has("stability")){
  push("resource","Identificá el cuello de botella","Abrí el Administrador de tareas durante el problema y observá CPU, gráfica, memoria y disco. No cierres procesos desconocidos.","5 min","Alto si hay saturación");
  if(/^1$/.test(hw.ramModules||""))push("memory-channel","Revisá la configuración de memoria","Consultá el manual de tu motherboard para comprobar los canales compatibles; no cambies BIOS automáticamente.","3 min","Variable");
  if(parseInt(hw.ramSize,10)>0&&parseInt(hw.ramSize,10)<=8)push("memory","Reducí presión de memoria","Cerrá aplicaciones reconocidas que no necesites y comprobá si se reducen los tirones.","3 min","Variable");
  if(/hdd/i.test(hw.storage||""))push("disk","Revisá actividad del disco rígido","Comprobá si llega al 100% y qué programa lo ocupa cuando ocurre el problema.","3 min","Variable");
 }
 if(has("gaming")||has("stability")){
  const gpu=hw.gpuBrand||hw.gpuModel||"";
  const vendor=/nvidia|geforce|rtx|gtx/i.test(gpu)?"NVIDIA":/amd|radeon|rx\s?\d/i.test(gpu)?"AMD":/intel|arc/i.test(gpu)?"Intel":"el fabricante correspondiente";
  push("drivers","Revisá la versión del controlador gráfico","Consultá el sitio o aplicación oficial de "+vendor+". No instales controladores de fuentes desconocidas; conservá una versión estable.","5–15 min","Variable");
 }
 if(has("network"))push("network","Comprobá latencia y pérdida de paquetes",/wi.fi/i.test(hw.internet||"")?"Compará Ethernet con Wi-Fi y evitá descargas durante la prueba.":"Medí la conexión durante una partida y evitá descargas simultáneas. No alteres DNS, firewall ni registro sin diagnóstico.","5 min","Alto si hay pérdida");
 if(has("thermal"))push("thermal","Medí temperaturas y frecuencia","Usá las lecturas del fabricante durante una tarea real; revisá si hay limitación térmica. Si hay temperaturas anómalas, detené pruebas intensivas y pedí soporte. No se ofrecen servicios físicos.","5–10 min","Alto si hay limitación térmica");
 if(goal==="latency"&&has("network")){const idx=plan.findIndex(x=>x.id==="network");if(idx>1)plan.splice(1,0,plan.splice(idx,1)[0]);}
 push("retest","Comprobá el resultado","Si mediste FPS o tiempos, repetí la misma prueba. Si no, verificá que el equipo y las aplicaciones se comporten normalmente.","3–5 min","Esencial");
 return plan;
}
const individualGuides={
 "storage-sense":make("storage-sense","Revisá la limpieza programada","Entrá en Almacenamiento y abrí Sensor de almacenamiento. Revisá su frecuencia y dejá Descargas en Nunca si guardás archivos allí. No actives borrado automático sin revisar las categorías.","3 min","Variable","settings","ms-settings:storagesense"),
 "background":make("background","Revisá grabaciones y aplicaciones de fondo","Abrí el Administrador de tareas y revisá recursos consumidos por aplicaciones reconocidas. Si no usás grabación en segundo plano, compará con esa función desactivada. No desactives anticheat, antivirus ni controladores.","5 min","Variable","settings","ms-settings:gaming-gamedvr"),
 "disk-health":make("disk-health","Comprobá el almacenamiento","Observá el uso del disco durante el problema y revisá Optimizar unidades desde Inicio. No fuerces desfragmentación de SSD ni ejecutes reparaciones sin copia de seguridad.","5 min","Variable"),
 "security-check":make("security-check","Revisá el estado de seguridad de Windows","Abrí Seguridad de Windows y comprobá que las protecciones estén activas. Revisá actualizaciones pendientes de Windows. No desactives protecciones para buscar más FPS.","10 min","Esencial","settings","ms-settings:windowsdefender"),
 "input-latency":make("input-latency","Compará la respuesta de entrada","Probá una misma escena con los ajustes de sincronización y límite de FPS compatibles con tu pantalla. Cambiá una opción por vez y conservá la que dé estabilidad y mejor respuesta. No uses macros ni herramientas prohibidas.","8 min","Variable"),
 "ram-check":make("ram-check","Revisá la memoria instalada","En Administrador de tareas > Rendimiento > Memoria, anotá capacidad, velocidad y ranuras usadas. Compará con las especificaciones del equipo. No cambies BIOS ni voltajes automáticamente.","5 min","Variable"),
 "network-load":make("network-load","Identificá congestión local","En Administrador de tareas, ordená los procesos por uso de red durante el problema. Pausá descargas propias que reconozcas y repetí la prueba. No cambies firewall, DNS ni servicios de red sin diagnóstico.","5 min","Variable")
};
export function buildPlan(input={}){
 const selected=selectedServices(input.services), individual=INDIVIDUAL_SERVICES.filter(s=>selected.includes(s.id));
 const legacy=selected.filter(s=>legacyIds.has(s));
 if(!individual.length)return buildLegacyPlan({...input,services:legacy});
 if(/linux|macos/i.test(input.components?.os||""))return buildLegacyPlan({...input,services:["cleanup"]});
 const base=buildLegacyPlan({...input,services:legacy.length?legacy:["cleanup"]});
 const list=[base[0],...base.slice(1,-1).filter(()=>legacy.length>0)];
 for(const item of individual){
  let step=individualGuides[item.id];
  if(!step&&item.legacy){step=buildLegacyPlan({...input,services:[item.legacy]}).find(p=>p.id===item.step);}
  if(item.id==="energy"&&!step)step=make("energy-review","Revisá el modo de energía","En notebooks o equipos no identificados, revisá el modo de energía en Windows. Mantené el perfil recomendado por el fabricante si hay problemas de temperatura o batería.","3 min","Variable","settings","ms-settings:powersleep");
  if(step&&!list.some(p=>p.id===step.id))list.push(step);
 }
 if(input.goal==="latency"){const idx=list.findIndex(s=>s.id==="network");if(idx>1)list.splice(1,0,list.splice(idx,1)[0]);}
 return [...list,base.at(-1)];
}
export function automationServices(input){
 const allowed=selectedServices(input);
 return [...new Set(allowed.flatMap(id=>id==="temp"||id==="cleanup"?["cleanup"]:id==="energy"||id==="gaming"?["gaming"]:[]))];
}

export function customizeScript(source,services){
 const clean=automationServices(services);if(!clean.length||typeof source!=="string"||!source.includes("# MANGO_PROFILE"))throw new Error("No se pudo generar la herramienta personalizada.");
 return source.replace("# MANGO_PROFILE","$MangoServices = @("+clean.map(id=>"'"+id+"'").join(",")+")");
}
export function measuredChange(before,after){
 const valid=v=>typeof v==="string"&&/^\d{1,4}$/.test(v)&&Number(v)>0&&Number(v)<=2000;
 if(!valid(before)||!valid(after))return null;return {difference:Number(after)-Number(before),percent:Math.round((Number(after)-Number(before))/Number(before)*1000)/10};
}
