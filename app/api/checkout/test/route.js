import {randomUUID} from "node:crypto";
import {buildOrderSnapshot} from "../../../../lib/order-contract.js";
import {buildTestCheckout,verifiedTestUrl} from "../../../../lib/checkout-test.js";
export const runtime="nodejs";
const response=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request){
 if(!request.headers.get("content-type")?.startsWith("application/json"))return response({error:"Solicitud inválida."},415);
 let order;
 try{
  const raw=await request.text();if(raw.length>2048)return response({error:"Solicitud demasiado grande."},413);
  const input=JSON.parse(raw);order=buildOrderSnapshot(input.modules,randomUUID());
 }catch{return response({error:"Seleccioná módulos válidos."},400);}
 const token=process.env.MP_TEST_ACCESS_TOKEN,email=process.env.MP_TEST_BUYER_EMAIL;
 if(!token||!email)return response({mode:"demo",reference:order.id,totalCents:order.totalCents});
 try{
  const {payload}=buildTestCheckout(order.modules.map(m=>m.id),order.id,email);
  const mp=await fetch("https://api.mercadopago.com/v1/orders",{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json","X-Idempotency-Key":order.id},body:JSON.stringify(payload),cache:"no-store",signal:AbortSignal.timeout(12000)});
  if(!mp.ok)return response({error:"Mercado Pago no pudo crear la orden de prueba. Revisá la configuración."},502);
  const data=await mp.json(),url=verifiedTestUrl(data,order);
  if(!url)return response({error:"La respuesta no corresponde a una orden de prueba válida. No se abrió el pago."},502);
  return response({mode:"sandbox",url});
 }catch{return response({error:"No se pudo conectar con el entorno de prueba."},502);}
}
