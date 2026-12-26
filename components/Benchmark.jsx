"use client";
import {useState,useRef} from "react";
import {MAX_CAPTURE_BYTES,parseCapture,compareCaptures} from "../lib/frame-benchmark.js";
const fmt=n=>new Intl.NumberFormat("es-AR",{maximumFractionDigits:1}).format(n);
const percentage=n=>(n>0?"+":"")+fmt(n)+"%";
function CaptureSide({title,entries,setEntries}){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const lock=useRef(false);
 async function load(e){
  const chosen=Array.from(e.target.files||[]);e.target.value="";
  if(lock.current||!chosen.length)return;
  if(entries.length+chosen.length>3){setError("Podés incorporar hasta tres capturas por grupo. Quitá una para reemplazarla.");return;}
  lock.current=true;setBusy(true);setError("");
  const results=[];
  try{
   for(const f of chosen){
    if(f.size>MAX_CAPTURE_BYTES)throw Error("Hay un CSV de más de 15 MB.");
    const buffer=await f.arrayBuffer();
    const digest=await crypto.subtle.digest("SHA-256",buffer);
    const fingerprint=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
    if([...entries,...results].some(r=>r.fingerprint===fingerprint))throw Error("Ya agregaste esta captura.");
    const data=parseCapture(new TextDecoder().decode(buffer));
    results.push({name:f.name,streams:data.streams,fingerprint,id:crypto.randomUUID(),selected:data.streams.length===1?data.streams[0].id:""});
   }
   setEntries(p=>[...p,...results]);
  }catch(err){setError(err.message);}
  finally{lock.current=false;setBusy(false);}
 }
 const selected=e=>e.streams.find(s=>s.id===e.selected);
 return <section className="flow-section benchmark-side"><h2>{title}</h2><p className="muted">{entries.length} de 3 capturas</p>
  <label className="field">Añadir archivos CSV <input type="file" accept=".csv,text/csv" multiple disabled={busy||entries.length>=3} onChange={load}/></label>
  {busy&&<p role="status">Analizando localmente…</p>}{error&&<p role="alert" className="feedback error">{error}</p>}
  {entries.map(e=>{const s=selected(e);return <div className="benchmark-file" key={e.id}><div className="benchmark-file-head"><strong>{e.name}</strong><button className="subtle-button" type="button" disabled={busy} onClick={()=>setEntries(p=>p.filter(x=>x.id!==e.id))}>Quitar</button></div>
   {e.streams.length>1&&<label className="field">Secuencia del juego<select value={e.selected} onChange={ev=>setEntries(p=>p.map(x=>x.id===e.id?{...x,selected:ev.target.value}:x))}><option value="">Elegí proceso y swapchain</option>{e.streams.map(x=><option value={x.id} key={x.id}>{x.application} · {x.address} · {fmt(x.seconds)} s</option>)}</select></label>}
   {s&&<div className="benchmark-run"><span>{s.application} · {fmt(s.seconds)} s</span><strong>{fmt(s.average)} FPS medios</strong><span>1% low: {fmt(s.low)} FPS · {s.invalid} filas inválidas</span></div>}</div>})}
 </section>;
}
export default function Benchmark(){
 const [before,setBefore]=useState([]),[after,setAfter]=useState([]),[matched,setMatched]=useState(false);
 const pick=entries=>entries.map(e=>{const s=e.streams.find(s=>s.id===e.selected);return s?{...s,fingerprint:e.fingerprint}:null;});
 const result=compareCaptures(pick(before),pick(after),matched);
 return <><div className="benchmark-grid"><CaptureSide title="Antes de optimizar" entries={before} setEntries={setBefore}/><CaptureSide title="Después de optimizar" entries={after} setEntries={setAfter}/></div>
 <section className="flow-section benchmark-result"><h2>Comparación</h2><label className="benchmark-confirm"><input type="checkbox" checked={matched} onChange={e=>setMatched(e.target.checked)}/> Las seis capturas tienen la misma escena, resolución, gráficos, límite de FPS y condiciones comparables, sin cambiar la generación de cuadros.</label>
 {result.error?<p className="muted" role="status">{result.error}</p>:<div aria-live="polite"><p className="muted">{result.application} · {result.metric==="present"?"FPS presentados":"Intervalos CPU"} · mediana de 3 capturas por grupo</p>
 <div className="benchmark-metrics"><div><small>FPS medios</small><strong>{fmt(result.after.average)}</strong><span>{fmt(result.before.average)} antes · {percentage(result.deltaAverage)}</span></div><div><small>1% low</small><strong>{fmt(result.after.low)}</strong><span>{fmt(result.before.low)} antes · {percentage(result.deltaLow)}</span></div><div><small>P99 tiempo de cuadro</small><strong>{fmt(result.after.p99)} ms</strong><span>{fmt(result.before.p99)} ms antes</span></div></div>
 <p className="muted">{result.overlap?"Los rangos de FPS medios se solapan: no queda demostrada una mejora consistente.":"Los rangos de FPS medios no se solapan en estas seis capturas. Esto describe las mediciones, no demuestra por sí solo causalidad."}</p></div>}
 <p className="muted">El 1% low se calcula como 1000 dividido por el tiempo medio del 1% de cuadros más lentos. No equivale al FPS mínimo ni a la frecuencia del monitor. Se conservan los tirones reales, sin eliminar valores altos arbitrariamente.</p></section></>;
}
