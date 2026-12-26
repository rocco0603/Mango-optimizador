// Orientación preliminar: nunca calcula FPS esperados ni promete mejoras.
export const TECH_LABELS={
 device:"Equipo",cpuBrand:"Marca del procesador",cpuModel:"Procesador",gpuBrand:"Marca de gráfica",gpuModel:"Gráfica",
 ramSize:"RAM",ramType:"Tipo de RAM",ramSpeed:"Velocidad de RAM",ramModules:"Módulos de RAM",motherboard:"Motherboard",
 storage:"Almacenamiento",os:"Sistema operativo",monitor:"Monitor",internet:"Conexión",benchmarkGame:"Juego medido",
 resolution:"Resolución",graphicsQuality:"Calidad gráfica",currentFps:"FPS promedio observado"
};
export function preliminaryAssessment(specs,goal,hasGame=true){
 const fpsText=String(specs.currentFps??"");
 const fps=/^\d{1,4}$/.test(fpsText)&&Number(fpsText)>=1&&Number(fpsText)<=2000?Number(fpsText):null;
 const match=String(specs.monitor??"").trim().match(/^(\d{2,3}(?:[.,]\d+)?)\s*hz$/i);
 const hz=match?Number(match[1].replace(",",".")):null;
 const comparison=fps!==null&&hz!==null?{fps,hz,difference:Math.round((fps-hz)*10)/10}:null;
 const tips=[];
 if(hasGame)tips.push("Registrá FPS y tirones en la misma situación del juego antes y después de cualquier ajuste.");
 else tips.push("Registrá el uso de CPU, RAM y disco durante una tarea que se sienta lenta.");
 if(comparison&&comparison.difference<0)tips.push("Los FPS anotados están por debajo de la frecuencia de tu monitor; primero conviene identificar qué provoca esa diferencia.");
 if(specs.ramModules==="1")tips.push("Verificá en el manual de la motherboard si tu configuración de memoria aprovecha todos los canales disponibles.");
 if(/hdd/i.test(specs.storage??""))tips.push("Revisá el uso del disco y el espacio libre cuando aparezcan demoras o tirones.");
 if(/wi.fi/i.test(specs.internet??"")&&["latency","complete"].includes(goal))tips.push("Si es posible, compará la estabilidad de tu conexión por Wi-Fi con Ethernet.");
 return {comparison,tips:tips.slice(0,4)};
}
