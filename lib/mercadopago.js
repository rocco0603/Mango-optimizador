import { HttpError } from "./http.js";
import { verifiedOrder,paymentState,safeCheckout,testOrderId } from "./payment-domain.js";
export function paymentEnabled(){return process.env.MP_MODE==="test"&&process.env.MP_TEST_ACCESS_TOKEN?.startsWith("TEST-")&&Boolean(process.env.MP_TEST_SELLER_ID&&process.env.MP_WEBHOOK_SECRET);}
async function mp(path,method="GET",body,key){
 if(!paymentEnabled())throw new HttpError(503,"Los pagos de prueba todavía no están habilitados.");
 const r=await fetch("https://api.mercadopago.com"+path,{method,headers:{Authorization:"Bearer "+process.env.MP_TEST_ACCESS_TOKEN,"Content-Type":"application/json",...(key?{"X-Idempotency-Key":key}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000),cache:"no-store"});
 if(!r.ok)throw new HttpError(502,"Mercado Pago no confirmó la operación. Intentá más tarde.");
 return r.json();
}
export async function syncOrder(sql,id){
 if(!testOrderId(id))throw new HttpError(400,"Orden de prueba inválida.");
 const order=await mp("/v1/orders/"+encodeURIComponent(id));
 const [p]=await sql`SELECT * FROM mango_payments WHERE id::text=${order.external_reference}`;
 if(!p)return null;
 if(!verifiedOrder(order,p,process.env.MP_TEST_SELLER_ID))throw new HttpError(409,"La orden no coincide con el presupuesto.");
 const state=paymentState(order,p.amount_ars),checkout=safeCheckout(order.checkout_url);
 // Fecha del proveedor evita sobrescribir novedades con una notificación anterior.
 await sql`WITH changed AS (
  UPDATE mango_payments SET state=${state},provider_order_id=${order.id},checkout_url=COALESCE(${checkout},checkout_url),provider_updated_at=${order.last_updated_date}::timestamptz,updated_at=now()
  WHERE id=${p.id} AND (provider_order_id IS NULL OR provider_order_id=${order.id}) AND (provider_updated_at IS NULL OR provider_updated_at<${order.last_updated_date}::timestamptz)
  RETURNING quote_id,state
 ), changed_opt AS (
  UPDATE mango_optimizations o SET state=CASE WHEN c.state='approved' AND o.state='awaiting_payment' THEN 'ready' WHEN c.state IN ('refunded','review') AND o.state IN ('ready','scheduled') THEN 'cancelled' ELSE o.state END,updated_at=now()
  FROM changed c JOIN mango_quotes q ON q.id=c.quote_id WHERE o.request_id=q.request_id
 ) SELECT state FROM changed`;
 const [updated]=await sql`SELECT state,checkout_url FROM mango_payments WHERE id=${p.id}`;
 return updated;
}
export async function createCheckout(sql,requestId){
 const [p]=await sql`SELECT p.*,r.email FROM mango_payments p JOIN mango_quotes q ON q.id=p.quote_id JOIN mango_requests r ON r.id=q.request_id WHERE r.id=${requestId} AND r.state='confirmed' AND q.confirmed_at IS NOT NULL AND q.superseded_at IS NULL`;
 if(!p)throw new HttpError(409,"Confirmá primero el presupuesto.");
 if(!paymentEnabled())throw new HttpError(503,"Los pagos de prueba todavía no están habilitados.");
 if(!["not_created","pending"].includes(p.state))throw new HttpError(409,"El pago ya tiene un estado final.");
 const result=p.provider_order_id?await syncOrder(sql,p.provider_order_id):await (async()=>{
  const order=await mp("/v1/orders","POST",{type:"online",processing_mode:"manual",total_amount:p.amount_ars.toFixed(2),external_reference:p.id,payer:{email:p.email},items:[{title:"Optimización remota Mango",quantity:1,unit_price:p.amount_ars.toFixed(2)}]},p.id);
  if(!verifiedOrder(order,p,process.env.MP_TEST_SELLER_ID)||!safeCheckout(order.checkout_url))throw new HttpError(409,"Orden de prueba no válida.");
  return syncOrder(sql,order.id);
 })();
 if(result?.state!=="pending"||!safeCheckout(result.checkout_url))throw new HttpError(409,"No hay un checkout pendiente disponible.");
 return result.checkout_url;
}
export async function refundTest(sql,requestId,adminId){
 const [p]=await sql`SELECT p.* FROM mango_payments p JOIN mango_quotes q ON q.id=p.quote_id WHERE q.request_id=${requestId} AND q.superseded_at IS NULL AND p.state='approved'`;
 if(!p||!testOrderId(p.provider_order_id))throw new HttpError(409,"No hay un pago de prueba aprobado.");
 const current=await syncOrder(sql,p.provider_order_id);if(current?.state!=="approved")throw new HttpError(409,"El pago ya no está aprobado.");
 await sql`INSERT INTO mango_audit(admin_id,action,target_id,detail) VALUES(${adminId},'test_refund_requested',${requestId},jsonb_build_object('payment_id',${p.id}::text))`;
 await mp("/v1/orders/"+encodeURIComponent(p.provider_order_id)+"/refund","POST",{},p.refund_key);
 return syncOrder(sql,p.provider_order_id);
}
