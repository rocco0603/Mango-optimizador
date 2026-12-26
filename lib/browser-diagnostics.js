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
import { fields } from "./hardware-options.js";
// Module count is available only through the explicit local Windows inventory, not the browser.
export const hardwareKeys=fields.map(([key])=>key).filter(key=>key!=="ramModules");
// Only use reliable matching signals for a field; privacy-limited hints never become exact specifications.
export function detectionFields(data={},target="all"){
 const keys=target==="all"?hardwareKeys:hardwareKeys.includes(target)?[target]:[];
 const values={},statuses={};
 for(const key of keys){
  let value=null, hint="";
  if(key==="gpuModel") {value=data[key];if(value)hint="Detectado por WebGL. Verificá que sea la GPU con la que jugás.";}
  if(key==="os"&&data.os)value=/^Windows/i.test(data.os)?"Windows":data.os;
  if(key==="cpuModel"){if(data.threads)hint=data.threads+" hilos visibles; el modelo no está disponible.";}
  if(key==="ramSize"&&data.memoryHint)hint="El navegador informa hasta/aprox. "+data.memoryHint+" GB; confirmá la RAM instalada.";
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
