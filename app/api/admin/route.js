import { z } from "zod";
import { refundTest,paymentEnabled } from "../../../lib/mercadopago.js";
import { randomUUID } from "node:crypto";
import { db } from "../../../lib/db.js";
import { admin } from "../../../lib/auth.js";
import { emailLink,mailReady } from "../../../lib/mail.js";
import { amountTotal,issueToken,tokenHash } from "../../../lib/domain.js";
import { serviceSchema,quoteSchema,uuidSchema } from "../../../lib/validate.js";
import { input,reply,failure,HttpError } from "../../../lib/http.js";
export const runtime="nodejs";
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("service"),data:serviceSchema}).strict(),
 z.object({action:z.literal("quote"),data:quoteSchema}).strict(),
 z.object({action:z.literal("refund"),id:uuidSchema}).strict(),
 z.object({action:z.literal("reject"),id:uuidSchema}).strict(),
 z.object({action:z.literal("revoke"),id:uuidSchema}).strict(),
 z.object({action:z.literal("optimization"),id:uuidSchema,state:z.enum(["scheduled","in_progress","completed","cancelled"]),coordination:z.string().trim().max(500)}).strict()
]);
export async function GET(request){
 try{const sql=db();await admin(sql,request);
 const [services,requests,legacy,audit,customers]=await Promise.all([
  sql`SELECT * FROM mango_services ORDER BY name LIMIT 200`,
  sql`SELECT r.*,q.id AS quote_id,q.items AS quote_items,q.total_ars,q.notes AS quote_notes,p.state AS payment_state,o.state AS optimization_state,o.coordination FROM mango_requests r LEFT JOIN mango_quotes q ON q.request_id=r.id AND q.superseded_at IS NULL LEFT JOIN mango_payments p ON p.quote_id=q.id LEFT JOIN mango_optimizations o ON o.request_id=r.id ORDER BY r.created_at DESC LIMIT 200`,
  sql`SELECT request_code,name,email,created_at,plan_id,price_ars,status FROM optimization_requests ORDER BY created_at DESC LIMIT 100`,
  sql`SELECT l.action,l.target_id,l.detail,l.created_at,a.email FROM mango_audit l JOIN mango_accounts a ON a.id=l.admin_id ORDER BY l.created_at DESC LIMIT 200`,
  sql`SELECT email,count(*)::int AS requests,max(created_at) AS last_request FROM mango_requests GROUP BY email ORDER BY last_request DESC LIMIT 200`
 ]);return reply({services,requests,legacy,audit,customers,paymentsEnabled:paymentEnabled()});
 }catch(e){return failure(e);}
}
export async function POST(request){
 try{
  const d=await input(request,schema),sql=db(),a=await admin(sql,request);
  if(d.action==="refund"){await refundTest(sql,d.id,a.id);}
  else if(d.action==="service"){
   const v=d.data,id=v.id||randomUUID();
   const rows=v.id?await sql`WITH changed AS (
    UPDATE mango_services SET name=${v.name},description=${v.description},price_ars=${v.price_ars},active=${v.active},updated_at=now() WHERE id=${id} RETURNING id
   ), logged AS (INSERT INTO mango_audit(admin_id,action,target_id,detail) SELECT ${a.id},'service_updated',id,${JSON.stringify(v)}::jsonb FROM changed) SELECT id FROM changed`:
   await sql`WITH changed AS (INSERT INTO mango_services(id,name,description,price_ars,active) VALUES(${id},${v.name},${v.description},${v.price_ars},${v.active}) RETURNING id),
   logged AS (INSERT INTO mango_audit(admin_id,action,target_id,detail) SELECT ${a.id},'service_created',id,${JSON.stringify(v)}::jsonb FROM changed) SELECT id FROM changed`;
   if(!rows.length)throw new HttpError(404,"Servicio no encontrado.");
  }else if(d.action==="quote"){
   const v=d.data,total=amountTotal(v.items),id=randomUUID(),ids=v.items.map(i=>i.id),prices=JSON.stringify(v.items);
   if(total<=0)throw new HttpError(400,"El presupuesto debe tener un importe válido.");
   const [,,,rows]=await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtextextended(${v.requestId}::text,0))`,
    sql`SELECT id FROM mango_services WHERE id=ANY(${ids}::uuid[]) ORDER BY id FOR SHARE`,
    sql`UPDATE mango_quotes SET superseded_at=now() WHERE request_id=${v.requestId} AND superseded_at IS NULL
     AND EXISTS(SELECT 1 FROM mango_requests WHERE id=${v.requestId} AND state IN ('pending','quoted'))
     AND (SELECT count(*) FROM mango_services WHERE active AND id=ANY(${ids}::uuid[]))=${ids.length}`,
    sql`WITH selected AS (
     SELECT s.id,s.name,s.description,i.price_ars FROM jsonb_to_recordset(${prices}::jsonb) AS i(id uuid,price_ars int) JOIN mango_services s ON s.id=i.id WHERE s.active
    ), q AS (
     INSERT INTO mango_quotes(id,request_id,items,total_ars,notes,author_id)
     SELECT ${id},r.id,(SELECT jsonb_agg(to_jsonb(selected) ORDER BY name) FROM selected),${total},${v.notes},${a.id}
     FROM mango_requests r WHERE r.id=${v.requestId} AND r.state IN ('pending','quoted') AND (SELECT count(*) FROM selected)=${ids.length}
     RETURNING id,request_id
    ), changed AS (UPDATE mango_requests SET state='quoted' WHERE id IN(SELECT request_id FROM q)),
    logged AS (INSERT INTO mango_audit(admin_id,action,target_id,detail) SELECT ${a.id},'quote_created',request_id,jsonb_build_object('quote_id',id,'total_ars',${total}::int) FROM q)
    SELECT id FROM q`
   ]);
   if(!rows.length)throw new HttpError(409,"La solicitud no admite cambios o los servicios ya no están disponibles.");
  }else if(d.action==="reject"){
   const [,rows]=await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtextextended(${d.id}::text,0))`,
    sql`WITH changed AS (UPDATE mango_requests SET state='rejected' WHERE id=${d.id} AND state IN ('pending','quoted') RETURNING id),
    logged AS (INSERT INTO mango_audit(admin_id,action,target_id) SELECT ${a.id},'request_rejected',id FROM changed) SELECT id FROM changed`
   ]);if(!rows.length)throw new HttpError(409,"No se puede rechazar esta solicitud.");
  }else if(d.action==="revoke"){
   await sql`WITH changed AS (UPDATE mango_request_tokens SET revoked_at=now() WHERE request_id=${d.id} AND revoked_at IS NULL RETURNING request_id),
   logged AS (INSERT INTO mango_audit(admin_id,action,target_id) SELECT ${a.id},'tracking_revoked',request_id FROM changed GROUP BY request_id) SELECT count(*) FROM changed`;
  }else{
   const rows=await sql`WITH changed AS (
    UPDATE mango_optimizations o SET state=${d.state},coordination=${d.coordination},updated_at=now()
    WHERE request_id=${d.id} AND EXISTS(SELECT 1 FROM mango_quotes q JOIN mango_payments p ON p.quote_id=q.id WHERE q.request_id=o.request_id AND q.superseded_at IS NULL AND p.state='approved')
    AND ((o.state='ready' AND ${d.state}::text IN ('scheduled','cancelled')) OR (o.state='scheduled' AND ${d.state}::text IN ('in_progress','cancelled')) OR (o.state='in_progress' AND ${d.state}::text IN ('completed','cancelled'))) RETURNING request_id
   ), logged AS (INSERT INTO mango_audit(admin_id,action,target_id,detail) SELECT ${a.id},'optimization_updated',request_id,jsonb_build_object('state',${d.state}::text) FROM changed) SELECT request_id FROM changed`;
   if(!rows.length)throw new HttpError(409,"Transición no permitida o pago pendiente.");
  }
  if(["quote","reject"].includes(d.action)&&mailReady()){
   const id=d.action==="quote"?d.data.requestId:d.id;
   try{const [r]=await sql`SELECT email FROM mango_requests WHERE id=${id}`;if(r){const token=issueToken();await sql`INSERT INTO mango_request_tokens(token_hash,request_id,expires_at) VALUES (${tokenHash(token)},${id},now()+interval '7 days')`;await emailLink(r.email,"Actualización de tu solicitud Mango","/seguimiento",token);}}catch{console.error("Mango: no se pudo enviar actualización");}
  }
  return reply({ok:true});
 }catch(e){return failure(e);}
}
