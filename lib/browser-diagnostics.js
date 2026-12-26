// Local-only browser signals. These are hints, not a hardware inventory or a game benchmark.
const known=v=>typeof v==="string"&&v.trim()&&!/^(no s[eé]|otro|desconocido|no especificar)$/i.test(v.trim());
export function gpuFromRenderer(value){
 if(typeof value!=="string"||!value.trim()||/swiftshader|llvmpipe|basic render|software|microsoft basic|webgl renderer/i.test(value))return null;
 let model=value.trim();
 const angle=model.match(/^ANGLE\s*\([^,]+,\s*(.+?)(?:\s+Direct3D(?:11|12|9).*|,\s*(?:D3D|OpenGL|Vulkan).*)\)$/i);
 if(angle)model=angle[1].trim();
 const brand=/nvidia|geforce|\brtx\b|\bgtx\b/i.test(model)?"NVIDIA":/amd|radeon/i.test(model)?"AMD":/intel|iris|\buhd\b|\barc\b/i.test(model)?"Intel":"";
 if(!brand||!/[0-9]|radeon|geforce|intel|iris/i.test(model))return null;
 return {gpuBrand:brand,gpuModel:model.slice(0,100)};
}
export function browserSignals(nav={},display={},renderer=""){
 const data={};
 const gpu=gpuFromRenderer(renderer);if(gpu)Object.assign(data,gpu);
 if(Number.isInteger(nav.hardwareConcurrency)&&nav.hardwareConcurrency>0)data.threads=nav.hardwareConcurrency;
 if(typeof nav.deviceMemory==="number"&&nav.deviceMemory>0)data.memoryHint=nav.deviceMemory;
 const platform=nav.userAgentData?.platform||nav.platform||"";
 if(/windows|win32|win64/i.test(platform))data.os="Windows (versión por confirmar)";
 else if(/mac/i.test(platform))data.os="macOS";
 else if(/linux/i.test(platform))data.os="Linux";
 if(Number.isFinite(display.width)&&Number.isFinite(display.height)&&display.width>0&&display.height>0)data.screen=display.width+" × "+display.height;
 if(typeof nav.connection?.type==="string"&&["wifi","ethernet"].includes(nav.connection.type))data.connection=nav.connection.type==="wifi"?"Wi-Fi":"Ethernet";
 return data;
}
export function browserCadence(timestamps){
 if(!Array.isArray(timestamps)||timestamps.length<10)return null;
 const deltas=timestamps.slice(1).map((t,i)=>t-timestamps[i]).filter(n=>n>0&&Number.isFinite(n));
 if(deltas.length<9)return null;
 deltas.sort((a,b)=>a-b);const mid=deltas[Math.floor(deltas.length/2)];const rate=Math.round(1000/mid);
 return rate>=10&&rate<=500?rate:null;
}
export function missingHardware(components={}){
 return [["cpuModel","Procesador"],["gpuModel","Tarjeta gráfica"],["ramSize","Memoria RAM"]].filter(([key])=>!known(components[key])).map(([,label])=>label);
}
const gameProfiles={
 fortnite:["Compará el modo de rendimiento y los otros modos compatibles en la misma partida o mapa. Empezá con sombras, efectos y posprocesado bajos; mantené la distancia de visión que necesites para competir."],
 valorant:["Empezá con calidad baja y compará los FPS y la respuesta en una situación repetible."],
 cs2:["Probá calidad baja y resolución competitiva; conservá los detalles necesarios para distinguir rivales."],
 warzone:["Bajá sombras y efectos primero. Si la GPU limita, compará la resolución de renderizado sin sacrificar visibilidad."],
 minecraft:["Reducí la distancia de renderizado y simulación. Compará la misma zona sin shaders."],
 "rocket-league":["Reducí efectos y detalles que no aporten visibilidad competitiva."],
 "gta-v":["Reducí sombras, reflejos y densidad cuando sean el factor limitante; compará en la misma zona."],
 apex:["Reducí efectos y sombras; revisá la resolución de renderizado y estabilidad."],
 league:["Reducí efectos y sombras; medí en peleas de equipo y no solo en una zona vacía."],
 fc:["Compará presets bajos y medios en una partida real; evitá juzgar los FPS por el menú."]
};
export function fpsDiagnosis(components={},games=[],other=""){
 const missing=missingHardware(components);if(missing.length)return {ready:false,missing};
 if(/linux|macos/i.test(components.os||""))return {ready:true,unsupported:true,priorities:[{name:"Sistema operativo",detail:"El optimizador está diseñado para Windows. No apliques sus ajustes automáticos en este sistema."}],games:[]};
 const gpu=components.gpuModel,ram=parseInt(components.ramSize,10),integrated=/\buhd\b|\biris\b|intel hd|radeon\s*\(tm\)\s*graphics/i.test(gpu);
 const priorities=[
 {name:"Gráficos y renderizado",detail:integrated?"La gráfica parece integrada. Empezá con calidad baja y probá una resolución de renderizado menor si perdés fluidez; compará la visibilidad.":"Empezá con sombras, efectos y posprocesado bajos. Si la GPU llega al límite, reducí la resolución de renderizado gradualmente; si no, no sacrifiques resolución sin beneficio."},
 {name:"Procesador y estabilidad",detail:"Tu CPU es "+components.cpuModel+". Compará el uso por núcleo y los tiempos de fotograma en una escena repetible; si la CPU está al límite, bajar resolución suele aportar poco. Reducí tareas de fondo que reconozcas."},
 {name:"Memoria",detail:ram>0&&ram<=8?"Con "+components.ramSize+", revisá la presión de memoria y cerrá aplicaciones conocidas que no uses antes de jugar. Si se agota, priorizá estabilidad frente a más calidad.":"Con "+components.ramSize+", revisá el uso durante la partida y las ranuras/velocidad detectadas en el Administrador de tareas. No cambies voltajes o BIOS automáticamente."},
 {name:"FPS y monitor",detail:known(components.monitor)?"Con un monitor de "+components.monitor+", compará FPS y tiempos de fotograma en la misma escena. Probá el límite de FPS solo si mejora estabilidad o respuesta.":"Comprobá los Hz reales en Pantalla avanzada. Probá FPS sin limitar y con un límite estable; conservá el ajuste que ofrezca mejor fluidez sin temperaturas excesivas."},
 {name:"Temperatura y drivers",detail:"Revisá el controlador oficial de tu GPU y las temperaturas bajo carga. Si el equipo se calienta demasiado, no fuerces mayor consumo ni sigas aumentando carga."}
 ];
 return {ready:true,priorities,games:[...new Set(games)].map(id=>({id,detail:(gameProfiles[id]||["Probá un preset competitivo con calidad baja y compará la misma escena; subí solo lo que necesites para ver bien."])[0],name:id==="other"?other.trim()||"Otro juego":id}))};
}

export const hardwareKeys=["device","cpuBrand","cpuModel","gpuBrand","gpuModel","ramSize","ramType","ramModules","ramSpeed","motherboard","storage","os","monitor","internet"];
// Only use reliable matching signals for a field; privacy-limited hints never become exact specifications.
export function detectionFields(data={},target="all"){
 const keys=target==="all"?hardwareKeys:hardwareKeys.includes(target)?[target]:[];
 const values={},statuses={};
 for(const key of keys){
  let value=null, hint="";
  if(key==="gpuBrand"||key==="gpuModel") {value=data[key];if(value)hint="Detectado por WebGL. Verificá que sea la GPU con la que jugás.";}
  if(key==="os"){if(data.os&&!/por confirmar/i.test(data.os))value=data.os;else if(data.os)hint=data.os+". Elegí tu versión.";}
  if(key==="internet")value=data.connection;
  if(key==="cpuModel"||key==="cpuBrand"){if(data.threads)hint=data.threads+" hilos visibles; el modelo no está disponible.";}
  if(key==="ramSize"&&data.memoryHint)hint="El navegador informa hasta/aprox. "+data.memoryHint+" GB; confirmá la RAM instalada.";
  if(key==="monitor"&&data.cadence)hint="Animación web: "+data.cadence+" FPS. Confirmá los Hz físicos en Windows.";
  if(value){values[key]=value;statuses[key]={kind:"found",message:hint||"Detectado automáticamente."};}
  else statuses[key]={kind:"manual",message:hint||"No se pudo detectar. Completá el menú manualmente."};
 }
 return {values,statuses};
}
export function mergeDetectedHardware(current={},values={},signals=values){
 const next={...current};
 for(const [key,value] of Object.entries(values)){
  if(known(next[key]))continue;
  if(key==="gpuModel"&&known(next.gpuBrand)&&signals.gpuBrand&&next.gpuBrand!==signals.gpuBrand)continue;
  if(key==="gpuBrand"&&known(next.gpuModel))continue;
  next[key]=value;
 }
 return next;
}
