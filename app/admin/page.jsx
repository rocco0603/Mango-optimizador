"use client";
import { useEffect,useState } from "react";
import { api,statusLabel } from "../../lib/client.js";
import { formatPrice } from "../../lib/catalog.js";
const blank={name:"",description:"",price_ars:0,active:false};
function ServiceEditor({service,save,busy}){
 const [v,setV]=useState(service||blank);const change=(k,x)=>setV(p=>({...p,[k]:x}));
 return <form className="portal-card" onSubmit={e=>{e.preventDefault();save({action:"service",data:{...(v.id?{id:v.id}:{}),name:v.name,description:v.description,price_ars:v.price_ars,active:v.active}});}}>
 <h3>{service?.name||"Nuevo servicio"}</h3><div className="field"><label>Nombre<input required minLength={2} maxLength={100} value={v.name} onChange={e=>change("name",e.target.value)}/></label></div><div className="field"><label>Descripción<textarea maxLength={1000} value={v.description} onChange={e=>change("description",e.target.value)}/></label></div><div className="field"><label>Precio en ARS<input type="number" required min={0} max={100000000} step={1} value={v.price_ars} onChange={e=>change("price_ars",Number(e.target.value))}/></label></div><label><input type="checkbox" checked={v.active} onChange={e=>change("active",e.target.checked)}/> Publicado</label><div className="portal-actions"><button disabled={busy} className="primary">Guardar servicio</button></div></form>;
}
function RequestCard({r,services,save,busy,paymentsEnabled}){
 const [chosen,setChosen]=useState(Object.fromEntries((r.quote_items||r.selected_services||[]).map(s=>[s.id,s.price_ars]))),[notes,setNotes]=useState(r.quote_notes||""),[coordination,setCoordination]=useState(r.coordination||"");
 const active=services.filter(s=>s.active),items=active.filter(s=>Object.hasOwn(chosen,s.id)).map(s=>({id:s.id,price_ars:chosen[s.id]}));
 const edit=key=>setChosen(p=>{const next={...p};if(Object.hasOwn(next,key))delete next[key];else next[key]=active.find(s=>s.id===key).price_ars;return next;});
 const [next,setNext]=useState("scheduled");
 return <article className="portal-card"><h3>{r.name} · {statusLabel(r.state)}</h3><p>{r.email} {r.contact&&"· "+r.contact}</p><p>Juegos: {r.games?.join(", ")} {r.other_game}</p><p>Objetivo: {r.goal} · {r.notes}</p><p>Estimado: {formatPrice(r.estimated_ars)} ARS</p><details><summary>Componentes y referencia</summary><p>{r.id}</p>{Object.entries(r.components||{}).map(([k,v])=><p key={k}>{k}: {v}</p>)}</details>
 {["pending","quoted"].includes(r.state)&&<details><summary>{r.state==="pending"?"Preparar presupuesto":"Modificar presupuesto"}</summary><form onSubmit={e=>{e.preventDefault();save({action:"quote",data:{requestId:r.id,items,notes}});}}>{active.map(s=><div className="field" key={s.id}><label><input type="checkbox" checked={Object.hasOwn(chosen,s.id)} onChange={()=>edit(s.id)}/> {s.name}</label>{Object.hasOwn(chosen,s.id)&&<input type="number" min={0} max={100000000} required step={1} value={chosen[s.id]} onChange={e=>setChosen(p=>({...p,[s.id]:Number(e.target.value)}))}/>}</div>)}<div className="field"><label>Notas del presupuesto<textarea maxLength={1000} value={notes} onChange={e=>setNotes(e.target.value)}/></label></div><p>Total: {formatPrice(items.reduce((n,i)=>n+i.price_ars,0))}</p><div className="portal-actions"><button disabled={busy||!items.length} className="primary">Enviar presupuesto</button><button disabled={busy} type="button" className="secondary" onClick={()=>{if(window.confirm("¿Rechazar esta solicitud?"))save({action:"reject",id:r.id});}}>Rechazar</button></div></form></details>}
 {r.total_ars!=null&&<p>Presupuesto: {formatPrice(r.total_ars)} ARS</p>}{r.payment_state&&<p>Pago (prueba): {statusLabel(r.payment_state)}</p>}
 {paymentsEnabled&&r.payment_state==="approved"&&<button className="secondary" disabled={busy} onClick={()=>{if(window.confirm("¿Solicitar el reembolso total del pago de prueba?"))save({action:"refund",id:r.id});}}>Reembolsar prueba</button>}
 {r.optimization_state&&<p>Optimización: {statusLabel(r.optimization_state)}</p>}
 {r.payment_state==="approved"&&["ready","scheduled","in_progress"].includes(r.optimization_state)&&<form onSubmit={e=>{e.preventDefault();save({action:"optimization",id:r.id,state:next,coordination});}}><div className="field"><label>Coordinación<textarea maxLength={500} value={coordination} onChange={e=>setCoordination(e.target.value)}/></label></div><div className="field"><label>Estado<select value={next} onChange={e=>setNext(e.target.value)}><option value="scheduled">Coordinada</option><option value="in_progress">En curso</option><option value="completed">Finalizada</option><option value="cancelled">Cancelada</option></select></label></div><button className="primary" disabled={busy}>Actualizar optimización</button></form>}
 <button className="secondary" disabled={busy} onClick={()=>{if(window.confirm("¿Revocar enlaces de seguimiento existentes?"))save({action:"revoke",id:r.id});}}>Revocar enlaces</button></article>;
}
export default function Admin(){
 const [data,setData]=useState(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[tab,setTab]=useState("Solicitudes"),[revision,setRevision]=useState(0);
 async function refresh(){try{setData(await api("/api/admin"));}catch(e){setData(null);setMessage(e.message);}}
 useEffect(()=>{refresh();},[]);
 async function save(payload){setBusy(true);setMessage("");try{await api("/api/admin",payload);setMessage("Cambios guardados.");setRevision(n=>n+1);await refresh();}catch(e){setMessage(e.message);}finally{setBusy(false);}}
 return <main className="portal"><a className="text-link" href="/cuenta">← Mi cuenta</a><h1>Panel administrativo</h1>{message&&<div role="status" className="feedback">{message}</div>}{!data?<a href="/cuenta" className="button secondary">Iniciar sesión</a>:<><div className="portal-actions">{["Solicitudes","Servicios","Clientes","Pagos","Historial","Anteriores"].map(t=><button type="button" className={"secondary "+(tab===t?"tab-active":"")} key={t} onClick={()=>setTab(t)}>{t}</button>)}<button className="secondary" onClick={refresh}>Actualizar</button></div>
 {tab==="Servicios"&&<><ServiceEditor key={"new"+revision} save={save} busy={busy}/>{data.services.map(s=><ServiceEditor key={s.id+revision} service={s} save={save} busy={busy}/>)}</>}
 {tab==="Solicitudes"&&(data.requests.length?data.requests.map(r=><RequestCard key={r.id+revision} r={r} services={data.services} save={save} busy={busy} paymentsEnabled={data.paymentsEnabled}/>):<p>No hay solicitudes nuevas.</p>)}
 {tab==="Clientes"&&data.customers.map(a=><div className="portal-card" key={a.email}>{a.email} · {a.requests} solicitudes</div>)}
 {tab==="Pagos"&&<><p className="muted">Entorno de prueba. No representa ingresos reales.</p>{data.requests.filter(r=>r.payment_state).map(r=><div key={r.id} className="portal-card">{r.name} · {formatPrice(r.total_ars)} · {statusLabel(r.payment_state)}</div>)}</>}
 {tab==="Historial"&&data.audit.map((l,i)=><div className="portal-card" key={i}>{new Date(l.created_at).toLocaleString("es-AR")} · {l.email} · {l.action} · {l.target_id}</div>)}
 {tab==="Anteriores"&&<><p className="muted">Solicitudes del sistema anterior, conservadas sin modificación.</p>{data.legacy.map(l=><div className="portal-card" key={l.request_code}>{l.name} · {l.email} · {l.plan_id} · {formatPrice(l.price_ars)} · {l.status}</div>)}</>}
 </>}</main>;
}
