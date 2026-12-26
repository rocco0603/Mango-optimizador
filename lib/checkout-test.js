import {buildOrderSnapshot} from "./order-contract.js";
const SITE="https://mango-optimizador.vercel.app";
export function buildTestCheckout(moduleIds,orderId,email){
 const order=buildOrderSnapshot(moduleIds,orderId);
 if(typeof email!=="string"||!/^[^\s@]+@testuser\.com$/i.test(email)||email.length>128)throw Error("Se necesita un comprador de prueba de Mercado Pago.");
 const amount=(order.totalCents/100).toFixed(2);
 return {order,payload:{type:"online",processing_mode:"manual",capture_mode:"automatic_async",total_amount:amount,external_reference:order.id,payer:{email},items:[{title:order.complete?"Mango completo (prueba)":"Mango: "+order.modules.map(m=>m.name).join(", "),quantity:1,unit_price:amount}],config:{online:{success_url:SITE+"/pago",failure_url:SITE+"/pago",pending_url:SITE+"/pago"},payment_method:{max_installments:1}}}};
}
export function verifiedTestUrl(data,order){
 if(!data||typeof data.id!=="string"||!/^ORDTST[A-Z0-9]+$/.test(data.id)||data.external_reference!==order.id||data.currency!=="ARS"||Number(data.total_amount)*100!==order.totalCents)return null;
 try{const u=new URL(data.checkout_url);if(u.protocol!=="https:"||u.hostname!=="www.mercadopago.com.ar"||u.port||u.username||u.password||u.pathname!=="/checkout/v1/redirect"||u.searchParams.get("order_id")!==data.id)return null;return u.href;}catch{return null;}
}
