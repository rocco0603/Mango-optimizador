"use client";
import { useEffect,useState } from "react";
import { formatPrice } from "../../lib/catalog.js";
import { api,statusLabel } from "../../lib/client.js";
export default function Account(){
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[token,setToken]=useState(""),[account,setAccount]=useState(null),[requests,setRequests]=useState([]),[legacy,setLegacy]=useState([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 async function refresh(){try{const d=await api("/api/auth");setAccount(d.account);if(d.account?.role==="customer"){const history=await api("/api/seguimiento");setRequests(history.requests);setLegacy(history.legacy||[]);}else{setRequests([]);setLegacy([]);}}catch(e){setMessage(e.message);}}
 useEffect(()=>{const t=window.location.hash.slice(1);if(t){setToken(t);window.history.replaceState(null,"",window.location.pathname);}refresh();},[]);
 async function perform(action){
  setBusy(true);setMessage("");try{
   const payload=action==="activate"?{action,token,password}:action==="login"?{action,email,password}:action==="logout"?{action}:{action:"link",email,admin:action==="adminLink"};
   const d=await api("/api/auth",payload);
   setMessage(d.message||(action==="activate"?"Contraseña establecida. Iniciá sesión.":"Operación completada."));
   if(action==="activate"){setToken("");setPassword("");}
   if(action==="login"||action==="logout"){setPassword("");await refresh();}
  }catch(e){setMessage(e.message);}finally{setBusy(false);}
 }
 return <main className="portal"><a href="/" className="text-link">← Mango Optimizador</a><h1>Mi cuenta</h1>
 {message&&<p className="feedback" role="status">{message}</p>}
 {token?<form className="request-form" onSubmit={e=>{e.preventDefault();perform("activate");}}><h2>Establecé tu contraseña</h2><div className="field"><label htmlFor="newPassword">Nueva contraseña (mínimo 12 caracteres)</label><input id="newPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></div><button disabled={busy} className="primary">Guardar contraseña</button></form>:
 account?<><p>Sesión de {account.email}</p>{account.role==="admin"?<a className="primary button" href="/admin">Abrir panel administrativo →</a>:<div className="portal-card"><h2>Mis solicitudes</h2>{requests.length===0?<p>Aún no tenés solicitudes nuevas con este correo.</p>:requests.map(r=><p key={r.id}><a href={"/seguimiento?id="+r.id}>{new Date(r.created_at).toLocaleDateString("es-AR")} · {statusLabel(r.state)} · {r.id.slice(0,8)} ↗</a></p>)}{legacy.length>0&&<><h3>Solicitudes anteriores</h3>{legacy.map(r=><p key={r.request_code}>{new Date(r.created_at).toLocaleDateString("es-AR")} · {r.plan_id} · {formatPrice(r.price_ars)} · {statusLabel(r.status)}</p>)}</>}</div>}<div className="portal-actions"><button className="secondary" disabled={busy} onClick={()=>perform("logout")}>Cerrar sesión</button></div></>:
 <form className="request-form" onSubmit={e=>{e.preventDefault();perform("login");}}><div className="field"><label htmlFor="email">Correo</label><input id="email" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></div><div className="field"><label htmlFor="password">Contraseña</label><input id="password" type="password" autoComplete="current-password" required maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></div><div className="portal-actions"><button className="primary" disabled={busy}>Ingresar</button><button type="button" className="secondary" disabled={busy||!email} onClick={()=>perform("link")}>Crear cuenta / recuperar contraseña</button></div><details><summary>Acceso administrativo</summary><p className="muted">Solo para direcciones previamente autorizadas.</p><button type="button" className="secondary" disabled={busy||!email} onClick={()=>perform("adminLink")}>Solicitar enlace de activación / recuperación</button></details></form>}
 <p><a className="text-link" href="/seguimiento">Consultar solicitud sin cuenta →</a></p></main>;
}
