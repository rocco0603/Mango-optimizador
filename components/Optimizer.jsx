"use client";
import {useState} from "react";
import PaymentOptions from "./PaymentOptions.jsx";
import {formatPrice} from "../lib/optimizer-catalog.js";
import {AUTOMATED_SERVICES,selectedModules,quoteModules,COMPLETE_QUOTE,buildOptimizationScript} from "../lib/automated-services.js";
export default function Optimizer({contact={phone:"",alias:""}}){
 const [services,setServices]=useState([]),[error,setError]=useState(""),[downloadBusy,setDownloadBusy]=useState(false);
 const selected=selectedModules(services),quote=quoteModules(services);
 const allIds=AUTOMATED_SERVICES.map(s=>s.id);
 function toggle(id){setServices(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);setError("");}
 function choosePack(){setServices(allIds);setError("");}
 async function download(e){e.preventDefault();if(!selected.length)return;setDownloadBusy(true);setError("");try{const r=await fetch("/tools/mango-windows.ps1",{cache:"no-store"});if(!r.ok)throw Error("No se pudo descargar la herramienta.");const script=buildOptimizationScript(await r.text(),services);const url=URL.createObjectURL(new Blob(["\ufeff",script],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="mango-"+(quote.complete?"completo":selected.map(s=>s.id).join("-"))+".ps1";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError(e.message);}finally{setDownloadBusy(false);}}
 return <section className="mango-optimizer commerce-optimizer" id="optimizar">
  <div className="commerce-head"><div><h2>Armá tu optimización</h2><p className="muted">Elegí los módulos que necesitás. Precios por módulo en pesos argentinos.</p></div><span className="commerce-currency">ARS</span></div>
  <article className={"complete-offer "+(quote.complete?"complete-selected":"")}>
   <div className="complete-copy"><span className="complete-kicker">MANGO COMPLETO</span><h3>Optimización completa</h3><p>Los cinco módulos en un solo archivo, con un punto de restauración antes de aplicar los cambios.</p><div className="complete-savings">Ahorrás {formatPrice(COMPLETE_QUOTE.discount)} al elegir todo</div></div>
   <div className="complete-price"><div><s>{formatPrice(COMPLETE_QUOTE.subtotal)}</s><span className="complete-discount">−10%</span></div><strong>{formatPrice(COMPLETE_QUOTE.total)} <small>ARS</small></strong><button type="button" className="primary" onClick={choosePack} aria-pressed={quote.complete}>{quote.complete?"Pack seleccionado ✓":"Elegir pack completo →"}</button></div>
  </article>
  <div className="builder-layout commerce-layout"><form id="mango-builder" className="request-form mango-flow" onSubmit={download}>
   <section className="flow-section service-catalog commerce-catalog"><div className="catalog-top"><div><h3>Elegí por separado</h3><p className="muted">Combiná los módulos a tu medida.</p></div><button type="button" className="subtle-button" disabled={!selected.length} onClick={()=>{setServices([]);setError("");}}>Quitar selección</button></div>
   <div className="mango-module-list">{AUTOMATED_SERVICES.map(s=><article key={s.id} className={"mango-module-card "+(services.includes(s.id)?"picked":"")}><label className="mango-module"><input type="checkbox" checked={services.includes(s.id)} onChange={()=>toggle(s.id)}/><span className="module-content"><span className="module-name">{s.name}</span><span className="module-detail">{s.detail}</span></span><span className="module-price">{formatPrice(s.price)}<small>ARS</small></span></label><details className="module-more"><summary>Qué incluye</summary><ul className="module-features">{s.features.map(f=><li key={f}>{f}</li>)}</ul></details></article>)}</div>
   </section>{error&&<p role="alert" className="feedback error">{error}</p>}</form>
   <aside className="builder-summary commerce-summary" id="resumen-compra"><h2>Tu selección</h2><p className="muted">{selected.length?selected.length+" de "+AUTOMATED_SERVICES.length+" módulos seleccionados":"Seleccioná uno o más módulos."}</p>{selected.length?<ul className="chosen-list">{selected.map(s=><li key={s.id}><span>{s.name}</span><strong>{formatPrice(s.price)}</strong><button type="button" aria-label={"Quitar "+s.name} onClick={()=>toggle(s.id)}>×</button></li>)}</ul>:<div className="empty-summary">Todavía no elegiste optimizaciones.</div>}
   {quote.complete&&<div className="quote-discount"><span>Subtotal <b>{formatPrice(quote.subtotal)}</b></span><span>Descuento completo (10%) <b>−{formatPrice(quote.discount)}</b></span></div>}
   <div className="estimate-line" aria-live="polite"><span>Total</span><strong>{formatPrice(quote.total)} <small>ARS</small></strong></div>
   <PaymentOptions services={services} selected={selected} quote={quote} contact={contact}/>
   <details className="hardware-guide"><summary>Probar la descarga del archivo</summary><p className="payment-note">Solo demostración, sin compra ni cobro.</p><button type="submit" form="mango-builder" className="subtle-button" disabled={!selected.length||downloadBusy}>{downloadBusy?"Preparando…":"Descargar archivo de prueba"}</button></details>
   <ul className="purchase-assurances"><li>✓ Se exige un punto de restauración antes de aplicar</li><li>✓ Solo se aplican los módulos elegidos</li><li>✓ Sin cambiar protecciones de seguridad</li></ul>
   <details className="hardware-guide"><summary>Qué recibís y qué necesitás</summary><p className="muted">Un archivo de Windows PowerShell (.ps1) con los módulos elegidos. Antes de cambiar Windows solicita confirmación y verifica un punto de restauración nuevo. Si falla esa verificación se detiene. La limpieza necesita una confirmación adicional; el respaldo de Windows no reemplaza una copia de tus archivos personales.</p><p className="muted">Podés <a href="/diagnostico">revisar los ajustes actuales gratis</a> antes de elegir.</p></details><p className="payment-note">Windows 10/11 · permisos de administrador. Los resultados dependen del equipo. Los archivos requieren validación en una máquina de prueba antes de la venta.</p></aside>
  </div>
  {selected.length>0&&<div className="mobile-quote"><div><small>{selected.length} {selected.length===1?"módulo":"módulos"}{quote.complete?" · 10% de descuento":""}</small><strong>{formatPrice(quote.total)} <small>ARS</small></strong></div><a className="primary button" href="#resumen-compra">Ver selección</a></div>}
 </section>;
}
