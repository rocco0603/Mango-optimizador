// Local analysis of per-frame PresentMon CSV exports. No telemetry or browser FPS inference.
// Console: MsBetweenPresents. Capture application: FrameTime (CPU frame interval).
export const MAX_CAPTURE_BYTES=15*1024*1024;
const MAX_ROWS=300000;
function csvRow(line){
 const values=[];let cell="",quoted=false,closed=false;
 for(let i=0;i<line.length;i++){
  const ch=line[i];
  if(quoted){if(ch==='"'){if(line[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=ch;}
  else if(ch===','){values.push(cell);cell="";closed=false;}
  else if(ch==='"'&&!cell&&!closed)quoted=true;
  else if(closed){if(!/\s/.test(ch))throw Error("CSV con comillas inválidas.");}
  else if(ch==='"')throw Error("CSV con comillas inválidas.");
  else cell+=ch;
 }
 if(quoted)throw Error("CSV con filas incompletas o campos multilínea no compatibles.");
 values.push(cell);return values;
}
function stats(times,invalid){
 const ordered=[...times].sort((a,b)=>b-a),count=times.length,seconds=times.reduce((a,b)=>a+b,0)/1000;
 const slow=ordered.slice(0,Math.ceil(count*.01));
 return {count,seconds,invalid,average:count/seconds,low:1000/(slow.reduce((a,b)=>a+b,0)/slow.length),p99:ordered[Math.min(count-1,Math.floor(count*.01))]};
}
export function parseCapture(raw){
 if(typeof raw!=="string"||raw.length>MAX_CAPTURE_BYTES)throw Error("CSV demasiado grande o inválido.");
 const lines=raw.replace(/^\uFEFF/,"").split(/\r?\n/);
 if(lines.length>MAX_ROWS+2)throw Error("La captura tiene demasiadas filas.");
 const headers=csvRow(lines.shift()||"").map(h=>h.trim().toLowerCase());
 if(new Set(headers).size!==headers.length)throw Error("CSV con columnas repetidas.");
 const col=name=>headers.indexOf(name);
 const app=col("application"),pid=col("processid"),chain=col("swapchainaddress");
 const time=col("msbetweenpresents")>=0?col("msbetweenpresents"):col("frametime");
 if([app,pid,chain,time].some(i=>i<0))throw Error("Necesitamos un CSV por frame de PresentMon con Application, ProcessID, SwapChainAddress y MsBetweenPresents o FrameTime.");
 const metric=headers[time]==="msbetweenpresents"?"present":"cpu";
 const groups=new Map();
 for(const line of lines){
  if(!line.trim())continue;
  const cells=csvRow(line);
  if(cells.length!==headers.length)throw Error("CSV incompleto: una fila no coincide con sus columnas.");
  const name=cells[app].trim(),process=cells[pid].trim(),address=cells[chain].trim();
  if(!name||!process||!address)throw Error("Hay filas sin identificación de proceso o swapchain.");
  const key=JSON.stringify([name,process,address]);
  if(!groups.has(key)){
   if(groups.size>=100)throw Error("Demasiados procesos. Exportá una captura del juego específico.");
   groups.set(key,{id:key,application:name,process,address,times:[],invalid:0});
  }
  const group=groups.get(key),value=cells[time].trim(),ms=Number(value);
  if(!value||!Number.isFinite(ms)||ms<=0){group.invalid++;continue;}
  group.times.push(ms);
 }
 const streams=[...groups.values()].filter(g=>g.times.length>=100).map(({times,...g})=>({...g,...stats(times,g.invalid),metric})).sort((a,b)=>b.count-a.count);
 if(!streams.length)throw Error("No hay una secuencia válida con al menos 100 frames.");
 return {metric,streams};
}
const median=values=>{const sorted=[...values].sort((a,b)=>a-b),i=Math.floor(sorted.length/2);return sorted.length%2?sorted[i]:(sorted[i-1]+sorted[i])/2;};
function summarize(runs){
 return {average:median(runs.map(r=>r.average)),low:median(runs.map(r=>r.low)),p99:median(runs.map(r=>r.p99)),min:Math.min(...runs.map(r=>r.average)),max:Math.max(...runs.map(r=>r.average))};
}
export function compareCaptures(before,after,matched){
 if(!matched)return {error:"Confirmá que las capturas se hicieron con la misma escena, resolución, ajustes y límite de FPS."};
 if(before.length!==3||after.length!==3)return {error:"Elegí tres capturas antes y tres después."};
 const all=[...before,...after];
 if(all.some(r=>!r))return {error:"Seleccioná la secuencia del juego en cada captura."};
 const fingerprints=all.map(r=>r.fingerprint).filter(Boolean);
 if(new Set(fingerprints).size!==fingerprints.length)return {error:"Hay capturas duplicadas. Usá seis ejecuciones independientes."};
 const app=all[0].application.toLowerCase(),metric=all[0].metric;
 if(all.some(r=>r.application.toLowerCase()!==app||r.metric!==metric))return {error:"Las seis capturas deben ser del mismo ejecutable y usar la misma métrica."};
 if(all.some(r=>r.seconds<30||r.seconds>180||r.invalid>Math.max(2,r.count*.01)))return {error:"Usá capturas válidas de 30 a 180 segundos con menos de 1% de filas inválidas."};
 const durations=all.map(r=>r.seconds);
 if(Math.max(...durations)>Math.min(...durations)*1.2)return {error:"Las duraciones deben ser similares (diferencia máxima del 20%)."};
 const a=summarize(before),b=summarize(after),pct=(x,y)=>(y/x-1)*100;
 return {before:a,after:b,deltaAverage:pct(a.average,b.average),deltaLow:pct(a.low,b.low),overlap:a.max>=b.min&&b.max>=a.min,metric,application:all[0].application};
}

export function benchmarkConclusion(result){
 if(result.error)return null;
 if(result.overlap)return "Los rangos de FPS medios se solapan: no se demuestra una mejora consistente.";
 if(result.after.min>result.before.max)return "Las tres mediciones posteriores superaron el rango de las tres anteriores.";
 return "Las tres mediciones posteriores quedaron por debajo del rango anterior.";
}
export function benchmarkReport(result){
 if(!result||result.error)throw Error("Primero completá una comparación válida.");
 const number=n=>new Intl.NumberFormat("es-AR",{maximumFractionDigits:1}).format(n);
 const delta=n=>(n>0?"+":"")+number(n)+"%";
 // No raw filename, process path, checksum, username, hardware ID or CSV is exported.
 const app=String(result.application||"").split(/[\\/]/).pop().replace(/[\u0000-\u001f\u007f]/g,"").slice(0,80)||"Juego";
 return [
  "MANGO | Comparación de rendimiento",
  "Aplicación: "+app,
  "Métrica: "+(result.metric==="present"?"FPS presentados":"Intervalos CPU"),
  "Mediana de 3 capturas antes y 3 después. Condiciones comparables declaradas por quien midió.",
  "",
  "FPS medios: "+number(result.before.average)+" → "+number(result.after.average)+" ("+delta(result.deltaAverage)+")",
  "1% low: "+number(result.before.low)+" → "+number(result.after.low)+" ("+delta(result.deltaLow)+")",
  "P99 tiempo de cuadro: "+number(result.before.p99)+" → "+number(result.after.p99)+" ms",
  "Rango FPS medios antes: "+number(result.before.min)+"–"+number(result.before.max),
  "Rango FPS medios después: "+number(result.after.min)+"–"+number(result.after.max),
  "",
  benchmarkConclusion(result),
  "Datos aportados por el usuario, calculados localmente. Mango no verifica el origen de las capturas ni certifica que el cambio se deba a la optimización."
 ].join("\n");
}
