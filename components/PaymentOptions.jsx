"use client";
import {useState} from "react";
import {formatPrice} from "../lib/optimizer-catalog.js";
export default function PaymentOptions({services,selected,quote,contact}){
 const [method,setMethod]=useState("card"),[busy,setBusy]=useState(false),[result,setResult]=useState(null),[copied,setCopied]=useState(false);
 const total=formatPrice(quote.total),key=services.slice().sort().join(","),current=result?.key===key?result:null;
 const message="Hola Mango, estoy probando un pedido. Módulos: "+selected.map(x=>x.name).join(", ")+". Total: "+total+" ARS. Quiero consultar por transferencia.";
 const whatsapp=contact.phone?"https://wa.me/"+contact.phone+"?text="+encodeURIComponent(message):"/soporte";
 async function card(){
  if(!services.length||busy)return;setBusy(true);setResult(null);
  try{const response=await fetch("/api/checkout/test",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({modules:services})});const data=await response.json();if(!response.ok)throw Error(data.error||"No se pudo iniciar la prueba.");if(data.mode==="sandbox"){window.location.assign(data.url);return;}if(data.mode!=="demo")throw Error("Respuesta inesperada.");setResult({key,type:"demo",reference:data.reference,totalCents:data.totalCents});}
  catch(e){setResult({key,type:"error",message:e.message});}finally{setBusy(false);}
 }
 async function copy(){try{await navigator.clipboard.writeText(contact.alias);setCopied(true);}catch{setCopied(false);}}
 return <section className="payment-options" aria-label="Medios de pago">
  <div className="payment-heading"><h3>Forma de pago</h3><span>Modo prueba</span></div>
  <div className="payment-methods"><button type="button" className={method==="card"?"active":""} aria-pressed={method==="card"} onClick={()=>{setMethod("card");setResult(null);}}>Tarjeta <small>Crédito / débito</small></button><button type="button" className={method==="transfer"?"active":""} aria-pressed={method==="transfer"} onClick={()=>{setMethod("transfer");setResult(null);}}>Transferencia <small>Alias bancario</small></button></div>
  {method==="card"?<><p className="payment-note">Checkout de Mercado Pago. No ingreses datos de una tarjeta real durante la prueba.</p><button type="button" className="primary generate-button" disabled={!selected.length||busy} onClick={card}>{busy?"Preparando…":"Probar pago con tarjeta"}</button>
  {current?.type==="demo"&&<div className="payment-feedback" role="status"><strong>Pedido de prueba generado</strong><p>Importe verificado: {formatPrice(current.totalCents/100)} ARS. Falta conectar la cuenta de prueba de Mercado Pago. No se efectuó ningún cargo.</p><small>Referencia: {current.reference}</small></div>}
  {current?.type==="error"&&<p className="feedback error" role="alert">{current.message}</p>}</>:<div className="transfer-details"><p className="payment-note">Datos de transferencia para revisar el proceso. No envíes dinero durante esta prueba.</p>{contact.alias?<div className="alias-box"><div><small>Alias</small><strong>{contact.alias}</strong></div><button type="button" className="subtle-button" onClick={copy}>{copied?"Copiado ✓":"Copiar"}</button></div>:<p className="payment-note">Alias pendiente de configuración.</p>}<p className="payment-note">Importe: <strong>{total} ARS</strong>. La acreditación siempre se revisará antes de entregar el archivo.</p>{selected.length?<a className="primary button generate-button" href={whatsapp} target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>:<button type="button" className="primary generate-button" disabled>Consultar por WhatsApp</button>}</div>}
 </section>;
}
