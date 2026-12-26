import {optionalGpuMemory} from "./hardware-options.js";
// Optimistic sustained-FPS target model for favorable gameplay, not a measured 1% low or guarantee.
// PROTOTYPE ONLY: GPU score origin and commercial redistribution rights must be verified before release.
// Candidate replacement: FPSHQ original GPU/CPU rankings (CC BY 4.0), https://fpshq.com/en/data/
// CPU gaming indices and low-preset reference estimates: pc-metrics (see source links below).
const CPU={
 "Core i3-10100F": 36,
 "Core i3-12100F": 54,
 "Core i5-10400F": 44,
 "Core i5-11400F": 50,
 "Core i5-12400F": 62,
 "Core i5-13400F": 64,
 "Core i5-14400F": 66,
 "Core i5-13600K": 75,
 "Core i7-12700K": 74,
 "Core i7-13700K": 80,
 "Core i7-14700K": 82,
 "Core i9-12900K": 76,
 "Core i9-13900K": 84,
 "Core i9-14900K": 85,
 "Ryzen 5 2600": 33,
 "Ryzen 5 3600": 43,
 "Ryzen 5 4500": 43,
 "Ryzen 5 5500": 49,
 "Ryzen 5 5600": 57,
 "Ryzen 5 5600X": 58,
 "Ryzen 5 7600": 70,
 "Ryzen 5 9600X": 77,
 "Ryzen 7 5700X": 59,
 "Ryzen 7 5800X3D": 72,
 "Ryzen 7 7700": 73,
 "Ryzen 7 7800X3D": 88,
 "Ryzen 7 9800X3D": 100,
 "Ryzen 9 5900X": 62,
 "Ryzen 9 7900X": 76,
 "Core i9-13900HX": 72,
 "Core i7-13700HX": 67,
 "Ryzen 7 8845HS": 65,
 "Ryzen 7 7840HS": 64,
 "Core i5-13500HX": 62,
 "Core i7-13700H": 58,
 "Core i7-13620H": 56,
 "Ryzen 7 7735HS": 56,
 "Core i7-12700H": 56,
 "Core i5-13500H": 55,
 "Ryzen 5 7535HS": 52,
 "Core i5-12500H": 52,
 "Core i5-12450H": 49
};
const GPU={
 "GTX 1050 Ti": 6359,
 "GTX 1060": 10055,
 "GTX 1650": 7873,
 "GTX 1660 SUPER": 12683,
 "RTX 2060": 14103,
 "RTX 2070": 16061,
 "RTX 2080": 18617,
 "RTX 3060": 17008,
 "RTX 3060 Ti": 20283,
 "RTX 3070": 22135,
 "RTX 3080": 25038,
 "RTX 4060": 19530,
 "RTX 4060 Ti": 22628,
 "RTX 4060 Ti 8GB": 22628,
 "RTX 4060 Ti 16GB": 22670,
 "RTX 4070": 26918,
 "RTX 4070 SUPER": 29969,
 "RTX 4080": 34446,
 "RTX 4090": 38081,
 "RTX 5060": 20836,
 "RTX 5070": 28771,
 "RTX 5080": 35712,
 "RX 580": 8791,
 "RX 5500 XT": 9072,
 "RX 5600 XT": 13415,
 "RX 5700 XT": 16114,
 "RX 6600": 15072,
 "RX 6650 XT": 17116,
 "RX 6700 XT": 19739,
 "RX 6800": 22036,
 "RX 7600": 16548,
 "RX 7700 XT": 22635,
 "RX 7800 XT": 24322,
 "RX 7900 XT": 28994,
 "RX 9070 XT": 26897,
 "Arc A380": 6284,
 "Arc A750": 12620,
 "Arc A770": 13352,
 "Arc B570": 13962,
 "Arc B580": 15865,
 "RTX 3050": 10765,
 "RTX 3050 6GB": 10765,
 "RTX 3050 8GB": 12509,
 "RX 9060 XT": 19823,
 "RX 9060 XT 8GB": 19823,
 "RX 9060 XT 16GB": 20084,
 "Iris Xe": 2610
};
const MOBILE={
 "RTX 3060": 13148,
 "RTX 3070": 15121,
 "RTX 3080": 16142,
 "RTX 4060": 17402,
 "RTX 4070": 19538,
 "RTX 4080": 24719,
 "RTX 4090": 27120,
 "RTX 5060": 16948,
 "RTX 5070": 19271,
 "RTX 5080": 26499,
 "RTX 3050": 12003,
 "RTX 3050 6GB": 10130,
 "Iris Xe": 2610
};
export const FPS_REFERENCES={
 "fortnite": {
  "gpu": 290,
  "gpuReference": "RTX 5060",
  "cpu": 290,
  "base": 57,
  "scenario": "Modo Rendimiento · escena favorable",
  "source": "https://www.bestcomp.cz/herni-testy/kolik-fps-ma-rtx-5060/",
  "referenceNote": "Referencias independientes Ryzen 5 5600 + RTX 5060: 292 FPS y 303 FPS promedio a 1080p modo Rendimiento. Objetivo redondeado conservador de 290, no un 1% low.",
  "secondSource": "https://www.youtube.com/watch?v=p8wwqpaP5bE",
  "matchReference": {
   "cpu": "Ryzen 5 5600",
   "gpu": "RTX 3060",
   "fps": 210,
   "source": "https://www.youtube.com/watch?v=9ARBPsN78_s",
   "note": "Prueba de partida reportada: 1080p, modo Rendimiento, todo al mínimo, 16 GB. Extrapolación experimental desde una sola captura, no un mínimo estable."
  }
 },
 "valorant": {
  "gpu": 550,
  "cpu": 865,
  "base": 100,
  "cap": 999,
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/valorant/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/valorant/"
 },
 "cs2": {
  "gpu": 400,
  "cpu": 560,
  "base": 100,
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/cs2/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/cs2/"
 },
 "warzone": {
  "gpu": 160,
  "cpu": 250,
  "base": 100,
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/warzone/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/warzone/"
 },
 "minecraft": {
  "gpu": 365,
  "cpu": 430,
  "base": 100,
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/minecraft/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/minecraft/"
 },
 "rocket-league": {
  "gpu": 365,
  "cpu": 380,
  "base": 70,
  "source": "https://pc-metrics.com/en/fps-tests/rtx-4060-rocket-league-fps/",
  "cpuSource": "https://pc-metrics.com/en/fps-tests/rtx-4090-rocket-league-fps/"
 },
 "gta-v": {
  "gpu": 135,
  "cpu": 215,
  "base": 100,
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/gta5/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/gta5/",
  "variant": "GTA V"
 },
 "apex": {
  "gpu": 185,
  "cpu": 240,
  "base": 70,
  "cap": 300,
  "source": "https://www.pc-metrics.com/en/fps-tests/rtx-4060-apex-legends-fps/",
  "cpuSource": "https://www.pc-metrics.com/en/fps-tests/rtx-4090-apex-legends-fps/"
 },
 "league": {
  "gpu": 430,
  "cpu": 650,
  "base": 100,
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/lol/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/lol/"
 },
 "fc": {
  "gpu": 135,
  "cpu": 145,
  "base": 70,
  "source": "https://pc-metrics.com/en/fps-tests/rtx-4060-ea-sports-fc-27-fps/",
  "cpuSource": "https://pc-metrics.com/en/fps-tests/rtx-4090-ea-sports-fc-27-fps/",
  "variant": "EA Sports FC 27"
 }
};
const normalize=value=>String(value||"").toLowerCase().replace(/\(r\)|\(tm\)|®|™/g,"").replace(/[^a-z0-9]+/g," ").trim();
function identify(value,models){
 const input=normalize(value);
 // Match full model tokens, prefer the longest name (e.g. 4060 Ti over 4060).
 const candidates=Object.keys(models).sort((a,b)=>normalize(b).length-normalize(a).length);
 return candidates.find(name=>{
  const needle=normalize(name);
  if(input===needle)return true;
  if(needle==="iris xe"&&/\bmax\b/.test(input))return false;
  const i=(" "+input+" ").indexOf(" "+needle+" ");
  if(i<0)return false;
  const tail=(" "+input+" ").slice(i+needle.length+2).trim();
  // Do not silently treat an unknown variant as the base card or chip.
  return !/^(ti|super|xt|xtx|pro|oem|g|ge|gt|x|xt3d|\d+\s*gb)\b/.test(tail);
 });
}
const roundFps=limit=>Math.max(1,limit<20?Math.floor(limit):Math.floor((limit+1e-9)/5)*5);
function modeledLimit(profile,cpuScore,gpuScore){
 const gpuReference=GPU[profile.gpuReference||"RTX 4060"];
 return Math.min(profile.gpu*gpuScore/gpuReference,profile.cpu*cpuScore/profile.base,profile.cap??Infinity);
}
export function getFpsEstimate(components={},game){
 const unavailable=reason=>({fps:null,matchFps:null,reason});
 const profile=FPS_REFERENCES[game];
 if(!profile)return unavailable("Elegí un juego compatible.");
 if(/linux|macos/i.test(components.os||""))return unavailable("El modelo actual está calibrado para Windows.");
 const cpuKey=identify(components.cpuModel,CPU);
 if(!cpuKey)return unavailable("Todavía no tenemos una referencia para ese modelo de procesador.");
 const mobileCpu=/\d(?:HX|HS|H|U|P)$/i.test(cpuKey);
 const mobileGpu=/\b(laptop|mobile|notebook)\b/i.test(components.gpuModel||"");
 if(components.device==="PC de escritorio"&&(mobileCpu||mobileGpu))return unavailable("El modelo parece de notebook. Revisá el tipo de equipo.");
 const isMobile=components.device==="Notebook"||mobileCpu||mobileGpu;
 const gpuTable=isMobile?MOBILE:GPU;
 let gpuKey=identify(components.gpuModel,gpuTable);
 if(gpuKey&&!isMobile&&optionalGpuMemory(components).includes(components.gpuMemory)){
  const variant=gpuKey+" "+components.gpuMemory.replace(/\s/g,"");
  if(gpuTable[variant])gpuKey=variant;
 }
 if(!gpuKey)return unavailable(isMobile?"Todavía no tenemos una referencia para esa gráfica de notebook.":"Todavía no tenemos una referencia para ese modelo de gráfica.");
 const ramMatch=String(components.ramSize??"").trim().match(/^(\d+)\s*(?:GB|GiB)?$/i);
 const ram=ramMatch?Number(ramMatch[1]):NaN;
 if(!Number.isSafeInteger(ram)||ram<1||ram>1024)return unavailable("Ingresá una cantidad válida de RAM en GB.");
 if(ram<8)return unavailable("El modelo actual requiere al menos 8 GB de RAM.");
 // Lower of CPU/GPU modeled limits, normalized to the scenario's reference hardware.
 const ramFactor=ram<16?0.9:1;
 // One physical desktop memory module can constrain CPU-limited gameplay.
 // Conservative experimental 10% CPU-side factor; not a measured universal loss.
 // Source: https://www.techspot.com/article/3066-single-stick-vs-dual-channel-ram/
 const oneModule=!isMobile&&components.ramModules==="1 módulo";
 const cpuScore=CPU[cpuKey]*(oneModule?0.9:1);
 const limit=modeledLimit(profile,cpuScore,gpuTable[gpuKey])*ramFactor;
 const fps=roundFps(limit);
 // Match-specific calibration: ratio of reported match average to the model's
 // favorable estimate for the exact independent reference hardware (16 GB).
 // A single sample is not a universal measured match/creative ratio.
 const match=profile.matchReference;
 const matchFactor=match?Math.min(1,match.fps/modeledLimit(profile,CPU[match.cpu],GPU[match.gpu])):null;
 const matchFps=matchFactor===null?null:roundFps(limit*matchFactor);
 return {fps,matchFps,reason:null};
}
export function estimateMaximumFPS(components={},game){
 return getFpsEstimate(components,game).fps;
}
export function fpsEstimates(components={},games=[]){
 return [...new Set(games)].map(id=>{const {fps,matchFps}=getFpsEstimate(components,id);return {id,fps,matchFps,variant:FPS_REFERENCES[id]?.variant||null,scenario:FPS_REFERENCES[id]?.scenario||null};});
}
