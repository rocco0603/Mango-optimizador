export const cpu={Intel:["Core i3","Core i5","Core i7","Core i9","Core Ultra 5","Core Ultra 7","Core Ultra 9","Core i3-10100F","Core i3-12100F","Core i3-13100F","Core i5-12600K","Core i5-14600K","Core i7-14700F","Core i9-14900HX","Core Ultra 7 265K","Core Ultra 9 285K","Core i5-10400F","Core i5-11400F","Core i5-12400F","Core i5-13400F","Core i5-14400F","Core i5-13600K","Core i7-12700K","Core i7-13700K","Core i7-14700K","Core i9-12900K","Core i9-13900K","Core i9-14900K","Core i9-13900HX","Core i7-13700HX","Core i5-13500HX","Core i7-13700H","Core i7-13620H","Core i7-12700H","Core i5-13500H","Core i5-12500H","Core i5-12450H","Pentium","Celeron"],AMD:["Ryzen 3","Ryzen 5","Ryzen 7","Ryzen 9","Ryzen 5 2600","Ryzen 5 3600","Ryzen 5 7500F","Ryzen 5 7600X","Ryzen 5 5600G","Ryzen 7 5700G","Ryzen 7 9700X","Ryzen 7 9850X3D","Ryzen 9 9950X3D","Ryzen 9 9900X3D","Ryzen 9 7950X3D","Ryzen 5 5500U","Ryzen 7 5800H","Ryzen 5 5600H","Ryzen 5 4600H","Ryzen 5 4500","Ryzen 5 5500","Ryzen 5 5600","Ryzen 5 5600X","Ryzen 5 7600","Ryzen 5 9600X","Ryzen 7 5700X","Ryzen 7 5800X3D","Ryzen 7 7700","Ryzen 7 7800X3D","Ryzen 7 9800X3D","Ryzen 9 5900X","Ryzen 9 7900X","Ryzen 7 8845HS","Ryzen 7 7840HS","Ryzen 7 7735HS","Ryzen 5 7535HS","Athlon","Threadripper"]};
export const gpu={NVIDIA:["GeForce GTX","GeForce RTX 20","GeForce RTX 30","GeForce RTX 40","GeForce RTX 50","GTX 1050","GTX 1050 Ti","GTX 1060","GTX 1060 3GB","GTX 1060 6GB","GTX 1660","GTX 1660 Ti","RTX 2060 SUPER","RTX 2070 SUPER","RTX 2080 Ti","RTX 3070 Ti","RTX 3080 Ti","RTX 3090","RTX 4080 SUPER","RTX 5050","RTX 5060 Ti","RTX 5070 Ti","RTX 5090","GTX 1650","GTX 1660 SUPER","RTX 2060","RTX 2070","RTX 2080","RTX 3050","RTX 3050 6GB","RTX 3050 8GB","RTX 3060","RTX 3060 12GB","RTX 3060 Ti","RTX 3070","RTX 3080","RTX 4060","RTX 4060 Ti","RTX 4060 Ti 8GB","RTX 4060 Ti 16GB","RTX 4070","RTX 4070 SUPER","RTX 4080","RTX 4090","RTX 5060","RTX 5070","RTX 5080"],AMD:["Radeon RX 5000","Radeon RX 6000","Radeon RX 7000","Radeon RX 9000","RX 570","RX 580","RX 5700","RX 6600 XT","RX 6750 XT","RX 6800 XT","RX 7600 XT","RX 7900 XTX","RX 7900 GRE","RX 5500 XT","RX 5600 XT","RX 5700 XT","RX 6600","RX 6650 XT","RX 6700 XT","RX 6800","RX 7600","RX 7700 XT","RX 7800 XT","RX 7900 XT","RX 9060 XT","RX 9060 XT 8GB","RX 9060 XT 16GB","RX 9070 XT","Radeon Vega"],Intel:["Arc A","Arc B","Arc A380","Arc A580","Arc A750","Arc A770 8GB","Arc A770","Arc B570","Arc B580","Intel UHD","Iris Xe"]};
// Only ask for inputs that affect the personalized plan or OS/energy safety.
export const requiredFields=[
 ["cpuModel","Procesador",[]],
 ["gpuModel","Tarjeta gráfica",[]],
 ["ramSize","Memoria RAM total",["4 GB","8 GB","12 GB","16 GB","24 GB","32 GB","48 GB","64 GB","96 GB","128 GB"]]
];
export const optionalFields=[
 ["device","Tipo de equipo",["PC de escritorio","Notebook"]],
 ["os","Sistema operativo",["Windows","macOS","Linux"]],
 ["ramModules","Cantidad de memorias RAM",["1 módulo","2 módulos","3 o más módulos"]]
];
export const fields=[...requiredFields,...optionalFields];
// Ask VRAM only for ambiguous desktop models. Missing variant scores remain unsupported.
export function optionalGpuMemory(components={}){
 if(components.device==="Notebook"||/\b(laptop|mobile|notebook)\b/i.test(components.gpuModel||"")||/\d(?:HX|HS|H|U|P)(?:\b|$)/i.test(components.cpuModel||""))return [];
 const exact=String(components.gpuModel||"").replace(/^(?:NVIDIA |GeForce |AMD |Radeon )+/i,"").toUpperCase();
 return {"GTX 1060":["3 GB","6 GB"],"RTX 3050":["6 GB","8 GB"],"RTX 3060":["8 GB","12 GB"],"RTX 4060 TI":["8 GB","16 GB"],"RX 9060 XT":["8 GB","16 GB"]}[exact]||[];
}

const modelCatalog=key=>key==="cpuModel"?cpu:key==="gpuModel"?gpu:{};
function modelIdentity(key,value){
 const v=String(value||"");
 if(!v)return {brand:"",family:""};
 if(key==="cpuModel"){
  const intel=v.match(/\bCore\s+(?:Ultra\s+[3579]|i[3579])\b/i);
  if(intel)return {brand:"Intel",family:intel[0].replace(/core/i,"Core").replace(/ultra/i,"Ultra").replace(/I([3579])/i,"i$1")};
  const ryzen=v.match(/\bRyzen\s+([3579])\b/i);
  if(ryzen)return {brand:"AMD",family:"Ryzen "+ryzen[1]};
  for(const [brand,pattern] of [["Intel",/\b(Pentium|Celeron)\b/i],["AMD",/\b(Athlon|Threadripper)\b/i]]){
   const match=v.match(pattern);if(match)return {brand,family:match[1][0].toUpperCase()+match[1].slice(1).toLowerCase()};
  }
  if(/intel/i.test(v))return {brand:"Intel",family:""};
  if(/amd/i.test(v))return {brand:"AMD",family:""};
 }
 if(key==="gpuModel"){
  const rtx=v.match(/\bRTX\s*(\d{2})/i);
  if(rtx)return {brand:"NVIDIA",family:"RTX "+rtx[1]};
  if(/\bGTX\b/i.test(v))return {brand:"NVIDIA",family:"GTX"};
  const rx=v.match(/\bRX\s*(\d{3,4})/i);
  if(rx){const number=Number(rx[1]);return {brand:"AMD",family:number>=1000?"RX "+Math.floor(number/1000)+"000":"RX "+Math.floor(number/100)+"00"};}
  if(/vega/i.test(v))return {brand:"AMD",family:"Vega"};
  const arc=v.match(/\bArc\s*([AB])/i);
  if(arc)return {brand:"Intel",family:"Arc "+arc[1].toUpperCase()};
  if(/\bUHD\b/i.test(v))return {brand:"Intel",family:"UHD"};
  if(/\bIris\b/i.test(v))return {brand:"Intel",family:"Iris"};
  if(/nvidia|geforce/i.test(v))return {brand:"NVIDIA",family:""};
  if(/amd|radeon/i.test(v))return {brand:"AMD",family:""};
  if(/intel/i.test(v))return {brand:"Intel",family:""};
 }
 return {brand:"",family:""};
}
export function hardwareModelIdentity(key,value){
 const catalog=modelCatalog(key);
 const knownBrand=Object.entries(catalog).find(([,models])=>models.includes(value))?.[0];
 const identity=modelIdentity(key,value);
 return {...identity,brand:knownBrand||identity.brand};
}
export function hardwareModelFamilies(key,brand){
 if(!brand)return [];
 return [...new Set((modelCatalog(key)[brand]||[]).map(value=>hardwareModelIdentity(key,value).family).filter(Boolean))];
}
// Family names are filters, never offered as exact models.
const familyOnly=/^(?:Core (?:i[3579]|Ultra [3579])|Ryzen [3579]|Pentium|Celeron|Athlon|Threadripper|GeForce GTX|GeForce RTX [2345]0|Radeon RX [5679]000|Radeon Vega|Arc [AB]|Intel UHD)$/i;
export function filteredHardwareModels(key,brand="",family=""){
 return Object.fromEntries(Object.entries(modelCatalog(key))
  .filter(([name])=>!brand||name===brand)
  .map(([name,models])=>[name,models.filter(value=>!familyOnly.test(value)&&(!family||hardwareModelIdentity(key,value).family===family))])
  .filter(([,models])=>models.length));
}
