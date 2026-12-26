"use client";
import { useState,useEffect } from "react";
import { GAMES,GOALS,formatPrice } from "../lib/catalog.js";
import { preliminaryAssessment } from "../lib/diagnostic.js";
function Brand() {
  return <a className="brand" href="#inicio" aria-label="Mango Optimizador, inicio"><span className="brand-icon"><span></span><span></span><span></span></span><span>MANGO<span className="accent">.</span><small>OPTIMIZADOR</small></span></a>;
}

function Signal() {
  return <div className="signal" aria-hidden="true">{[28, 42, 35, 60, 47, 72, 55, 82, 68, 92, 77, 97, 85, 100, 92, 100, 87, 97, 95, 100].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>;
}

function PerformancePanel() {
  return <div className="performance" aria-label="Visualización ilustrativa de rendimiento">
    <div className="panel-top"><div className="panel-dots"><span></span><span></span><span></span></div><span>MANGO / SYSTEM</span><span className="panel-online"><i></i> READY</span></div>
    <div className="panel-main">
      <div className="panel-header"><div><p className="mono-text">SISTEMA DE OPTIMIZACIÓN</p><h2>Tu PC.<br />En su mejor versión.</h2></div><div className="target"><span></span><b>+</b></div></div>
      <div className="graph"><div className="graph-title"><span>FLUIDEZ DEL JUEGO</span><span>OBJETIVO</span></div><Signal /><div className="graph-caption"><span>Configuración base</span><span>Optimización</span></div></div>
      <div className="metric-row"><div><p>01 / FPS</p><strong>Fluidez <span>↗</span></strong></div><div><p>02 / INPUT</p><strong>Respuesta <span>↗</span></strong></div><div><p>03 / SYSTEM</p><strong>Estabilidad <span>↗</span></strong></div></div>
      <p className="illustrative">Visualización ilustrativa. Los resultados dependen de cada equipo.</p>
    </div>
  </div>;
}

function Heading({ label, title, description }) {
  return <div className="section-heading"><div><p className="eyebrow"><span></span>{label}</p><h2>{title}</h2></div>{description && <p>{description}</p>}</div>;
}


const cpu={Intel:["Core i3","Core i5","Core i7","Core i9","Core Ultra 5","Core Ultra 7","Core Ultra 9","Core i3-10100F","Core i3-12100F","Core i5-10400F","Core i5-11400F","Core i5-12400F","Core i5-13400F","Core i5-14400F","Core i5-13600K","Core i7-12700K","Core i7-13700K","Core i7-14700K","Core i9-12900K","Core i9-13900K","Core i9-14900K","Pentium","Celeron"],AMD:["Ryzen 3","Ryzen 5","Ryzen 7","Ryzen 9","Ryzen 5 2600","Ryzen 5 3600","Ryzen 5 4500","Ryzen 5 5500","Ryzen 5 5600","Ryzen 5 5600X","Ryzen 5 7600","Ryzen 5 9600X","Ryzen 7 5700X","Ryzen 7 5800X3D","Ryzen 7 7700","Ryzen 7 7800X3D","Ryzen 7 9800X3D","Ryzen 9 5900X","Ryzen 9 7900X","Athlon","Threadripper"]};
const gpu={NVIDIA:["GeForce GTX","GeForce RTX 20","GeForce RTX 30","GeForce RTX 40","GeForce RTX 50","GTX 1050 Ti","GTX 1060","GTX 1650","GTX 1660 SUPER","RTX 2060","RTX 2070","RTX 2080","RTX 3050","RTX 3060","RTX 3060 Ti","RTX 3070","RTX 3080","RTX 4060","RTX 4060 Ti","RTX 4070","RTX 4070 SUPER","RTX 4080","RTX 4090","RTX 5060","RTX 5070","RTX 5080"],AMD:["Radeon RX 5000","Radeon RX 6000","Radeon RX 7000","Radeon RX 9000","RX 570","RX 580","RX 5500 XT","RX 5600 XT","RX 5700 XT","RX 6600","RX 6650 XT","RX 6700 XT","RX 6800","RX 7600","RX 7700 XT","RX 7800 XT","RX 7900 XT","RX 9060 XT","RX 9070 XT","Radeon Vega"],Intel:["Arc A","Arc B","Arc A380","Arc A750","Arc A770","Arc B570","Arc B580","Intel UHD","Iris Xe"]};
const fields=[["device","Equipo",["PC de escritorio","Notebook"]],["cpuBrand","Marca del procesador",Object.keys(cpu)],["cpuModel","Modelo del procesador",[]],["gpuBrand","Marca de la gráfica",Object.keys(gpu)],["gpuModel","Modelo de la gráfica",[]],["ramSize","RAM",["4 GB","8 GB","16 GB","24 GB","32 GB","48 GB","64 GB","128 GB"]],["ramType","Tipo de RAM",["DDR3","DDR4","DDR5"]],["ramModules","Módulos de RAM",["1","2","3","4","No sé"]],["ramSpeed","Velocidad de RAM (MT/s)",["2133","2400","2666","2933","3200","3600","4800","5200","5600","6000","6400","7200"]],["motherboard","Motherboard",["ASUS","MSI","Gigabyte","ASRock"]],["storage","Almacenamiento",["SSD NVMe","SSD SATA","HDD","SSD + HDD"]],["os","Sistema operativo",["Windows 10","Windows 11","Linux"]],["monitor","Frecuencia del monitor",["60 Hz","75 Hz","120 Hz","144 Hz","165 Hz","180 Hz","240 Hz","280 Hz","360 Hz","480 Hz"]],["internet","Internet",["Ethernet","Wi-Fi","Datos móviles"]]];
const steps=["Componentes","Servicios","Juegos y objetivos","Contacto"];
function HardwareField({field,values,update}){
 const [key,label,options]=field,list=key==="cpuModel"?cpu[values.cpuBrand]||[]:key==="gpuModel"?gpu[values.gpuBrand]||[]:options;
 return <div className="field"><label htmlFor={key}>{label}</label><input id={key} list={key+"-options"} maxLength={100} value={values[key]||""} placeholder="Buscá o escribí" onChange={e=>update(key,e.target.value)}/><datalist id={key+"-options"}>{[...list,"Otro","No sé"].map(x=><option key={x} value={x}/>)}</datalist></div>;
}
export default function Home(){
 const [step,setStep]=useState(0),[components,setComponents]=useState({}),[services,setServices]=useState(null),[catalogError,setCatalogError]=useState(false);
 const [selected,setSelected]=useState([]),[games,setGames]=useState([]),[form,setForm]=useState({name:"",email:"",contact:"",goal:"",otherGame:"",notes:"",consent:false,website:""});
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState(null);
 const [measurement,setMeasurement]=useState({benchmarkGame:"",currentFps:"",resolution:"",graphicsQuality:""});
 const load=()=>{setCatalogError(false);fetch("/api/services",{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();return r.json();}).then(d=>setServices(d.services)).catch(()=>{setServices(null);setCatalogError(true);});};
 useEffect(load,[]);
 const change=(k,v)=>{setForm(p=>({...p,[k]:v}));if(step===2&&(k==="goal"||k==="otherGame"))setFeedback(null);};
 const hardware=(k,v)=>setComponents(p=>({...p,[k]:v,...(k==="cpuBrand"?{cpuModel:""}:k==="gpuBrand"?{gpuModel:""}:{})}));
 const toggle=(setter,id)=>{setter(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);setFeedback(null);};
 const toggleGame=id=>{toggle(setGames,id);if(games.includes(id)&&measurement.benchmarkGame===id)setMeasurement({benchmarkGame:"",currentFps:"",resolution:"",graphicsQuality:""});};
 const measuredGames=games.filter(id=>id!=="pc-general");
 const measuredGame=measuredGames.includes(measurement.benchmarkGame)?measurement.benchmarkGame:"";
 const assessment=preliminaryAssessment({...components,...(measuredGame?measurement:{})},form.goal,measuredGames.length>0);
 const chosen=(services||[]).filter(s=>selected.includes(s.id)),total=chosen.reduce((n,s)=>n+s.price_ars,0);
 const advance=()=>{
  setFeedback(null);
  if(step===1&&(!services||services.length&&chosen.length===0)){setFeedback({message:"Elegí al menos un servicio disponible."});return;}
  if(step===2&&measuredGame&&measurement.currentFps&&(!/^\d{1,4}$/.test(measurement.currentFps)||Number(measurement.currentFps)<1||Number(measurement.currentFps)>2000)){setFeedback({message:"Ingresá FPS enteros entre 1 y 2000 o dejá ese dato en blanco."});return;}
  if(step===2&&(!games.length||!form.goal||games.includes("other")&&form.otherGame.trim().length<2)){setFeedback({message:"Elegí al menos un juego o PC en general, el objetivo y el nombre de otro juego si corresponde."});return;}
  setStep(p=>Math.min(3,p+1));
 };
 async function submit(e){
  e.preventDefault();if(step!==3||busy||feedback?.success)return;
  setBusy(true);setFeedback(null);
  try{
   const r=await fetch("/api/solicitudes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,otherGame:games.includes("other")?form.otherGame:"",components:Object.fromEntries(Object.entries({...components,...(measuredGame?measurement:{})}).filter(([,v])=>v.trim())),serviceIds:chosen.map(s=>s.id),games})});
   const data=await r.json();if(!r.ok){if(r.status===409){setSelected([]);setServices(null);setStep(1);load();}throw Error(data.error);}setFeedback({success:true,message:data.emailSent?"Solicitud recibida. Te enviamos un enlace de seguimiento.":"Solicitud recibida. El correo no pudo enviarse; guardá la referencia y solicitá un enlace cuando esté disponible.",code:data.code});
  }catch(e){setFeedback({message:e.message||"No pudimos enviar la solicitud."});}finally{setBusy(false);}
 }
 return <>
 <header className="site-header"><div className="container nav"><Brand/><nav aria-label="Navegación principal"><a href="/optimizar">Optimizar mi PC</a><a href="#solicitud">Soporte</a><a href="#como-funciona">Cómo funciona</a><a href="/cuenta">Mi cuenta</a></nav><a href="/seguimiento" className="nav-cta">Seguimiento ↗</a></div></header>
 <main id="inicio">
       <section className="hero">
        <div className="hero-grid"></div>
        <div className="container hero-layout">
          <div className="hero-copy">
            <p className="eyebrow"><span></span> OPTIMIZACIÓN GAMING · WINDOWS PC</p>
            <h1>Más FPS.<br /><span className="accent">Menos lag.</span><br />Mejor juego.</h1>
            <p className="hero-description">Sacale el máximo partido a tu PC. Generá tu plan de optimización, detectá componentes y aplicá ajustes por tu cuenta. Si necesitás ayuda, te ofrecemos soporte personalizado.</p>
            <div className="hero-actions"><a className="primary button" href="/optimizar">Optimizar mi PC <span aria-hidden="true">→</span></a><a className="text-link" href="#solicitud">Necesito soporte <span aria-hidden="true">↗</span></a></div>
            <div className="hero-note"><span>✓</span> Ajustes personalizados <span>✓</span> Sin promesas irreales de FPS</div>
          </div>
          <PerformancePanel />
        </div>
      </section>

      <div className="benefit-strip"><div className="container benefit-inner"><div><span className="benefit-symbol">↗</span><span><b>Mayor fluidez</b><small>Configuración de FPS</small></span></div><div><span className="benefit-symbol">⌁</span><span><b>Menos tirones</b><small>Estabilidad del sistema</small></span></div><div><span className="benefit-symbol">◴</span><span><b>Mejor respuesta</b><small>Ajustes de latencia</small></span></div><div><span className="benefit-symbol">⌘</span><span><b>Tu propio hardware</b><small>Configuración a medida</small></span></div></div></div>


 <section className="section container" id="solicitud">
 <Heading label="SOPORTE PERSONALIZADO" title="¿Necesitás ayuda con tu PC?" description="El optimizador automático está disponible sin solicitar asistencia. Si necesitás soporte, contanos qué ocurre y revisaremos tu solicitud."/>
 <div className="wizard-steps" aria-label="Progreso">{steps.map((s,i)=><button type="button" className={i===step?"current":""} key={s} disabled={i>step||feedback?.success} onClick={()=>{setStep(i);setFeedback(null);}} aria-current={i===step?"step":undefined}><span>{i+1}</span>{s}</button>)}</div>
 <div className="request-layout"><form className="request-form" onSubmit={submit}>
 {step===0&&<><h3>Componentes de tu computadora</h3><p className="muted">Todos los campos son opcionales. Podés buscar, escribir el modelo exacto o dejarlo en blanco.</p><div className="hardware-grid">{fields.map(f=><HardwareField key={f[0]} field={f} values={components} update={hardware}/>)}</div><details className="hardware-help"><summary>¿Dónde encuentro los componentes?</summary><p className="muted">En Windows, abrí el Administrador de tareas con Ctrl + Shift + Esc y entrá en Rendimiento para consultar CPU, GPU, memoria y discos. En Configuración → Sistema → Pantalla avanzada podés consultar el monitor. Si falta algún dato, seguí sin completarlo.</p></details></>}
 {step===1&&<><h3>Elegí los servicios</h3>{catalogError?<div className="feedback">El catálogo no está disponible. <button type="button" onClick={load}>Reintentar</button></div>:services===null?<p>Cargando servicios…</p>:!services.length?<p className="muted">Todavía no hay servicios publicados. Podés enviar una solicitud personalizada para que revisemos tus objetivos y preparemos un presupuesto.</p>:<div className="service-list">{services.map(s=><label className={selected.includes(s.id)?"service-option picked":"service-option"} key={s.id}><input type="checkbox" checked={selected.includes(s.id)} onChange={()=>toggle(setSelected,s.id)}/><span><strong>{s.name}</strong><small>{s.description}</small></span><b>{formatPrice(s.price_ars)}</b></label>)}</div>}</>}
 {step===2&&<><h3>¿Qué querés mejorar?</h3><p className="muted">Elegí uno o más juegos, o el rendimiento general de tu PC.</p><div className="games">{GAMES.map(g=><button key={g.id} type="button" aria-pressed={games.includes(g.id)} className={"game-card "+(games.includes(g.id)?"active":"")} onClick={()=>toggleGame(g.id)}><div className={"game-icon "+g.color}>{g.short}</div><span className="game-label"><b>{g.name}</b><small>{g.category}</small></span><span className="check-circle">{games.includes(g.id)?"✓":"+"}</span></button>)}</div>{games.includes("other")&&<div className="field"><label htmlFor="otherGame">Otro juego</label><input id="otherGame" maxLength={80} value={form.otherGame} onChange={e=>change("otherGame",e.target.value)}/></div>}{measuredGames.length>0&&<div className="diagnostic-inputs"><h4>Medición inicial (opcional)</h4><p className="muted">Datos de una partida real. Nos ayudan a evaluar tu caso, no a prometer una cifra de FPS.</p><div className="field"><label htmlFor="benchmarkGame">Juego de la medición</label><select id="benchmarkGame" value={measuredGame} onChange={e=>setMeasurement({benchmarkGame:e.target.value,currentFps:"",resolution:"",graphicsQuality:""})}><option value="">No tengo una medición</option>{measuredGames.map(id=><option key={id} value={id}>{id==="other"?form.otherGame||"Otro juego":GAMES.find(g=>g.id===id)?.name}</option>)}</select></div>{measuredGame&&<div className="hardware-grid"><div className="field"><label htmlFor="currentFps">FPS promedio actuales</label><input id="currentFps" type="number" min={1} max={2000} step={1} inputMode="numeric" placeholder="Ej. 120" value={measurement.currentFps} onChange={e=>setMeasurement(p=>({...p,currentFps:e.target.value}))}/></div><div className="field"><label htmlFor="resolution">Resolución utilizada</label><select id="resolution" value={measurement.resolution} onChange={e=>setMeasurement(p=>({...p,resolution:e.target.value}))}><option value="">No sé</option>{["1280 × 720","1920 × 1080","2560 × 1440","3840 × 2160","Otra"].map(x=><option key={x}>{x}</option>)}</select></div><div className="field"><label htmlFor="graphicsQuality">Configuración gráfica</label><select id="graphicsQuality" value={measurement.graphicsQuality} onChange={e=>setMeasurement(p=>({...p,graphicsQuality:e.target.value}))}><option value="">No sé</option>{["Competitiva","Baja","Media","Alta","Ultra","Personalizada"].map(x=><option key={x}>{x}</option>)}</select></div></div>}</div>}<div className="field"><label htmlFor="goal">Objetivo principal</label><select id="goal" value={form.goal} onChange={e=>change("goal",e.target.value)}><option value="">Elegí un objetivo</option>{GOALS.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></div><div className="field"><label htmlFor="notes">¿Qué problema estás teniendo? (opcional)</label><textarea id="notes" rows={3} maxLength={1000} value={form.notes} onChange={e=>change("notes",e.target.value)}/></div></>}
 {step===3&&<><h3>Datos de contacto</h3><div className="form-row"><div className="field"><label htmlFor="name">Nombre *</label><input id="name" autoComplete="name" required minLength={2} maxLength={80} value={form.name} onChange={e=>change("name",e.target.value)}/></div><div className="field"><label htmlFor="email">Email *</label><input id="email" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={e=>change("email",e.target.value)}/></div></div><div className="field"><label htmlFor="contact">WhatsApp o usuario de Discord (opcional)</label><input id="contact" maxLength={120} value={form.contact} onChange={e=>change("contact",e.target.value)}/></div><div className="honeypot" aria-hidden="true"><label htmlFor="website">Dejar vacío</label><input id="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>change("website",e.target.value)}/></div><label className="consent"><input type="checkbox" required checked={form.consent} onChange={e=>change("consent",e.target.checked)}/><span>Autorizo a Mango a evaluar mi solicitud y contactarme. No incluyo contraseñas ni datos de pago.</span></label></>}
 {feedback&&<div className={"feedback "+(feedback.success?"success":"error")} role={feedback.success?"status":"alert"}>{feedback.message}{feedback.code&&<small>Referencia: {feedback.code}</small>}</div>}
 <div className="wizard-actions">{step>0&&!feedback?.success&&<button type="button" className="secondary" onClick={()=>{setStep(p=>p-1);setFeedback(null);}}>Atrás</button>}{step===0&&<button type="button" className="secondary" onClick={()=>{setComponents({});setStep(1);}}>Saltear componentes</button>}{step<3?<button type="button" className="primary" onClick={advance}>Continuar →</button>:<button type="submit" className="primary" disabled={busy||feedback?.success}>{busy?"Enviando…":feedback?.success?"Solicitud recibida":"Enviar solicitud →"}</button>}</div>
 </form><aside className="summary-card"><p className="eyebrow"><span/> TU SOLICITUD</p><h3>Resumen</h3><div className="summary-item"><span>Componentes</span><b>{Object.values(components).filter(v=>v.trim()).length||"Sin completar"}</b></div><div className="summary-item"><span>Servicios</span><b>{chosen.length||"A definir"}</b></div>{chosen.map(s=><div className="summary-item" key={s.id}><span>{s.name}</span><b>{formatPrice(s.price_ars)}</b></div>)}<div className="summary-item"><span>Uso</span><b>{games.map(g=>g==="other"?form.otherGame||"Otro":GAMES.find(x=>x.id===g)?.name).join(", ")||"Sin elegir"}</b></div>{step>=2&&games.length>0&&<section className="mini-diagnostic"><h4>Orientación inicial</h4>{assessment.comparison&&<div className="diagnostic-metrics"><div><small>FPS observados</small><strong>{assessment.comparison.fps}</strong></div><div><small>Frecuencia del monitor</small><strong>{assessment.comparison.hz} Hz</strong></div></div>}<ul>{assessment.tips.map(t=><li key={t}>{t}</li>)}</ul><small>No es una estimación de FPS ni una garantía. Más FPS que Hz también pueden ayudar a la respuesta de entrada.</small></section>}<div className="total"><span>Precio estimado</span><strong>{chosen.length?formatPrice(total):"A definir"} {chosen.length>0&&<small>ARS</small>}</strong></div><p className="summary-note">No hay ningún cobro al enviar la solicitud. Confirmarás el presupuesto definitivo antes de pagar.</p></aside></div>
 </section>
       <section className="section process-section" id="como-funciona"><div className="container">
        <Heading label="EL PROCESO" title="Tu PC, en tus manos." description="Usá el optimizador de autoservicio y pedí asistencia solo si la necesitás." />
        <div className="process-grid"><article><span>01</span><h3>Diagnóstico</h3><p>Ingresá tus componentes o importá un diagnóstico local para generar un plan.</p></article><article><span>02</span><h3>Configuración</h3><p>Aplicá los pasos recomendados y probá ajustes reversibles con la herramienta local.</p></article><article><span>03</span><h3>Comprobación</h3><p>Compará tus mediciones antes y después. Pedí soporte si tenés dudas.</p></article></div>
      </div></section>

      <section className="section container faq-section" id="preguntas"><Heading label="PREGUNTAS FRECUENTES" title="Antes de empezar." /><div className="faq">
        <details><summary>¿Me garantizan una cantidad de FPS?</summary><p>No. Los FPS dependen del hardware, la temperatura, el juego y sus actualizaciones. Buscamos mejorar la configuración sin prometer cifras que no podemos garantizar.</p></details>
        <details><summary>¿Necesito una PC nueva?</summary><p>No necesariamente. El servicio se centra en la configuración de tu PC actual; si encontramos una limitación de hardware, te la explicaremos.</p></details>
        <details><summary>¿Usan cheats, macros o herramientas prohibidas?</summary><p>No. El trabajo se enfoca en ajustes legítimos de rendimiento y no contempla cheats, modificaciones que vulneren reglas del juego ni desactivar protecciones de seguridad.</p></details>
        <details><summary>¿Cuándo tengo que pagar?</summary><p>Enviar una solicitud no tiene costo. Después de revisar tu solicitud te enviamos un presupuesto. Solo se habilita el pago cuando lo confirmás. El servicio es exclusivamente remoto.</p></details>
      </div></section>
    </main>
    <footer><div className="container footer-inner"><Brand /><p>Optimización personalizada para PC gamer.</p><span>© Mango Optimizador</span></div></footer>
  </>;
}
