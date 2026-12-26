import {CPU_RATINGS as CPU,GPU_RATINGS as GPU,MOBILE_GPU_RATINGS as MOBILE} from "./fpshq-ratings.js";
import {optionalGpuMemory} from "./hardware-options.js";
// Optimistic sustained-FPS target model for favorable gameplay, not a measured 1% low or guarantee.
// Gaming relative indices: FPSHQ (CC BY 4.0); see fpshq-ratings.js for provenance.
// Model reference FPS values are separately sourced and are not FPSHQ measurements.
export const FPS_REFERENCES={
 "fortnite": {
  "gpu": 626,
  "gpuReference": "RX 9060 XT",
  "cpu": 303,
  "cpuReference": "Ryzen 5 5600",
  "scenario": "Modo Rendimiento · escena favorable",
  "source": "https://www.bestcomp.cz/herni-pocitace-na-fortnite/?pv92=782",
  "referenceNote": "Modelo de límites: referencia favorable GPU de 626 FPS con RX 9060 XT y Ryzen 7 9800X3D; límite CPU de 303 FPS (mediana de referencias 292, 303 y 313 con Ryzen 5 5600). No son mínimos estables.",
  "secondSource": "https://www.youtube.com/watch?v=p8wwqpaP5bE",
  "matchReference": {
   "cpu": "Ryzen 5 5600",
   "gpu": "RTX 3060",
   "fps": 210,
   "upperGameplayFPS": 292,
   "source": "https://www.youtube.com/watch?v=9ARBPsN78_s",
   "note": "Partida reportada de 210 FPS con RTX 3060 y Ryzen 5 5600. El límite CPU aproximado es el punto medio entre esa partida y otra prueba de gameplay de 292 FPS con el mismo CPU; esta segunda no confirma la misma escena. Modelo experimental, no mínimo estable."
  }
 },
 "valorant": {
  "gpu": 550,
  "cpu": 865,
  "cpuReference": "Ryzen 7 9800X3D",
  "cap": 999,
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/valorant/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/valorant/"
 },
 "cs2": {
  "gpu": 400,
  "cpu": 560,
  "cpuReference": "Ryzen 7 9800X3D",
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/cs2/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/cs2/"
 },
 "warzone": {
  "gpu": 160,
  "cpu": 250,
  "cpuReference": "Ryzen 7 9800X3D",
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/warzone/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/warzone/"
 },
 "minecraft": {
  "gpu": 365,
  "cpu": 430,
  "cpuReference": "Ryzen 7 9800X3D",
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/minecraft/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/minecraft/"
 },
 "rocket-league": {
  "gpu": 365,
  "cpu": 380,
  "cpuReference": "Ryzen 5 7600",
  "source": "https://pc-metrics.com/en/fps-tests/rtx-4060-rocket-league-fps/",
  "cpuSource": "https://pc-metrics.com/en/fps-tests/rtx-4090-rocket-league-fps/"
 },
 "gta-v": {
  "gpu": 135,
  "cpu": 215,
  "cpuReference": "Ryzen 7 9800X3D",
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/gta5/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/gta5/",
  "variant": "GTA V"
 },
 "apex": {
  "gpu": 185,
  "cpu": 240,
  "cpuReference": "Ryzen 5 7600",
  "cap": 300,
  "source": "https://www.pc-metrics.com/en/fps-tests/rtx-4060-apex-legends-fps/",
  "cpuSource": "https://www.pc-metrics.com/en/fps-tests/rtx-4090-apex-legends-fps/"
 },
 "league": {
  "gpu": 430,
  "cpu": 650,
  "cpuReference": "Ryzen 7 9800X3D",
  "source": "https://www.pc-metrics.com/en/fps/rtx-4060/lol/",
  "cpuSource": "https://www.pc-metrics.com/en/fps/rtx-4090/lol/"
 },
 "fc": {
  "gpu": 135,
  "cpu": 145,
  "cpuReference": "Ryzen 5 7600",
  "source": "https://pc-metrics.com/en/fps-tests/rtx-4060-ea-sports-fc-27-fps/",
  "cpuSource": "https://pc-metrics.com/en/fps-tests/rtx-4090-ea-sports-fc-27-fps/",
  "variant": "EA Sports FC 27"
 }
};
const normalize=value=>String(value||"").toLowerCase().replace(/\(r\)|\(tm\)|®|™/g,"").replace(/[^a-z0-9]+/g," ").replace(/(\d+)\s+gb\b/g,"$1gb").trim();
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
 return Math.min(profile.gpu*gpuScore/gpuReference,profile.cpu*cpuScore/CPU[profile.cpuReference],profile.cap??Infinity);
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
  if(!gpuTable[variant])return unavailable("Todavía no tenemos una referencia para esa versión de memoria de la gráfica.");
  gpuKey=variant;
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
 // Separate match model: independently sourced match GPU anchor, and a
 // provisional CPU ceiling between the reported match and a second gameplay sample.
 // The upper sample is not confirmed to be the same match scenario.
 const match=profile.matchReference;
 const matchLimit=match?Math.min(
  match.fps*gpuTable[gpuKey]/GPU[match.gpu],
  ((match.fps+match.upperGameplayFPS)/2)*cpuScore/CPU[match.cpu]
 )*ramFactor:null;
 const matchFps=matchLimit===null?null:roundFps(Math.min(limit,matchLimit));
 return {fps,matchFps,reason:null};
}
export function estimateMaximumFPS(components={},game){
 return getFpsEstimate(components,game).fps;
}
export function fpsEstimates(components={},games=[]){
 return [...new Set(games)].map(id=>{const {fps,matchFps}=getFpsEstimate(components,id);return {id,fps,matchFps,variant:FPS_REFERENCES[id]?.variant||null,scenario:FPS_REFERENCES[id]?.scenario||null};});
}
