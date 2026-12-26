"use client";
import { useEffect,useState } from "react";
import { api,statusLabel } from "../../lib/client.js";
import { formatPrice } from "../../lib/catalog.js";
export default function Tracking(){
 const [token,setToken]=useState(""),[id,setId]=useState(""),[email,setEmail]=useState(""),[item,setItem]=useState(null),[payments,setPayments]=useState(false),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 async function read(t,ref){try{const d=await api("/api/seguimiento",{action:"read",...(t?{token:t}:{}),...(ref?{id:ref}:{})});setItem(d.request);setId(d.request.id);setPayments(d.paymentsEnabled);}catch(e){setMessage(e.message);}}
 useEffect(()=>{const t=window.location.hash.slice(1),ref=new URLSearchParams(window.location.search).get("id");if(t){setToken(t);window.history.replaceState(null,"",window.location.pathname);}if(t||ref)read(t,ref);},[]);
 async function action(kind){
  setBusy(true);setMessage("");
  try{
   const data=kind==="resend"?{action:"resend",email,id}:{action:kind,id:item.id,...(token?{token}:{}),...(kind==="confirm"?{quoteId:item.quote_id}:{})};
   const r=await api("/api/seguimiento",data);
   if(kind==="pay"){window.location.assign(r.url);return;}
   if(r.request){setItem(r.request);setPayments(r.paymentsEnabled);}
   setMessage(r.message||"Presupuesto confirmado.");
  }catch(e){setMessage(e.message);}finally{setBusy(false);}
 }
 return <main className="portal"><a className="text-link" href="/">← Mango Optimizador</a><h1>Seguimiento de solicitud</h1>{message&&<p className="feedback" role="status">{message}</p>}
 {item?<div className="portal-card"><p>Referencia: {item.id}</p><h2>{statusLabel(item.state)}</h2><p>Cliente: {item.name}</p><h3>Presupuesto</h3>{item.quote_items?.map(s=><p key={s.id}>{s.name} — {formatPrice(s.price_ars)}</p>)}<p>{item.total_ars?formatPrice(item.total_ars)+" ARS":item.selected_services?.length?"Estimado: "+formatPrice(item.estimated_ars):"A definir"}</p>{item.quote_notes&&<p>{item.quote_notes}</p>}{item.state==="quoted"&&<button className="primary" disabled={busy} onClick={()=>{if(window.confirm("¿Confirmás este presupuesto definitivo?"))action("confirm");}}>Confirmar presupuesto</button>}
 {item.state==="confirmed"&&<><h3>Pago</h3><p>{statusLabel(item.payment_state)}</p>{["not_created","pending"].includes(item.payment_state)&&(payments?<button className="primary" disabled={busy} onClick={()=>action("pay")}>Ir a Mercado Pago (prueba)</button>:<p>El pago aún no está habilitado.</p>)}<h3>Optimización</h3><p>{statusLabel(item.optimization_state)}</p><p>{item.coordination}</p></>}
 <div className="portal-actions"><button className="secondary" onClick={()=>read(token,item.id)}>Actualizar estado</button></div></div>:
 <form className="request-form" onSubmit={e=>{e.preventDefault();action("resend");}}><p>Solicitá un enlace seguro con tu correo y la referencia de la solicitud.</p><div className="field"><label htmlFor="reference">Referencia</label><input id="reference" required value={id} onChange={e=>setId(e.target.value)}/></div><div className="field"><label htmlFor="email">Correo</label><input id="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div><button className="primary" disabled={busy}>Enviar enlace</button></form>}
 <a className="text-link" href="/cuenta">Mi cuenta →</a></main>;
}
