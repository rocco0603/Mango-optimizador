import { z } from "zod";
import { createCheckout,paymentEnabled } from "../../../lib/mercadopago.js";
import { db,rateLimit } from "../../../lib/db.js";
import { session } from "../../../lib/auth.js";
import { tokenHash,issueToken } from "../../../lib/domain.js";
import { emailSchema,uuidSchema,tokenSchema } from "../../../lib/validate.js";
import { emailLink,mailReady } from "../../../lib/mail.js";
import { input,reply,failure,HttpError } from "../../../lib/http.js";
export const runtime="nodejs";
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("resend"),id:uuidSchema,email:emailSchema}).strict(),
 z.object({action:z.literal("read"),token:tokenSchema.optional(),id:uuidSchema.optional()}).strict(),
 z.object({action:z.literal("pay"),token:tokenSchema.optional(),id:uuidSchema}).strict(),
 z.object({action:z.literal("confirm"),token:tokenSchema.optional(),id:uuidSchema,quoteId:uuidSchema}).strict()
]);
async function access(sql,request,d){
 if(d.token){
  const [r]=await sql`SELECT request_id AS id FROM mango_request_tokens WHERE token_hash=${tokenHash(d.token)} AND expires_at>now() AND revoked_at IS NULL`;
  if(!r||d.id&&d.id!==r.id)throw new HttpError(403,"Enlace inválido o vencido.");return r.id;
 }
 const a=await session(sql,request);
 if(a?.role!=="customer"||!d.id)throw new HttpError(403,"Acceso no autorizado.");
 const [r]=await sql`SELECT id FROM mango_requests WHERE id=${d.id} AND email=${a.email}`;
 if(!r)throw new HttpError(403,"Acceso no autorizado.");return r.id;
}
export async function GET(request){
 try{const sql=db(),a=await session(sql,request);if(a?.role!=="customer")throw new HttpError(403,"Acceso no autorizado.");
 const requests=await sql`SELECT r.id,r.created_at,r.state,r.estimated_ars,r.games,q.total_ars,p.state AS payment_state,o.state AS optimization_state FROM mango_requests r LEFT JOIN mango_quotes q ON q.request_id=r.id AND q.superseded_at IS NULL LEFT JOIN mango_payments p ON p.quote_id=q.id LEFT JOIN mango_optimizations o ON o.request_id=r.id WHERE r.email=${a.email} ORDER BY r.created_at DESC LIMIT 200`;
 const legacy=await sql`SELECT request_code,created_at,game_id,plan_id,price_ars,status FROM optimization_requests WHERE lower(email)=${a.email} ORDER BY created_at DESC LIMIT 200`;return reply({requests,legacy});}catch(e){return failure(e);}
}
export async function POST(request){
 try{
  const d=await input(request,schema),sql=db();
  if(!await rateLimit(sql,"tracking:global",240,60))throw new HttpError(429,"Demasiados intentos.");
  if(d.action==="resend"){
   if(!mailReady())throw new HttpError(503,"El envío de correos todavía no está configurado.");
   if(!await rateLimit(sql,"tracking-link:"+d.email,3,900))throw new HttpError(429,"Esperá antes de solicitar otro enlace.");
   const [r]=await sql`SELECT id FROM mango_requests WHERE id=${d.id} AND email=${d.email}`;
   if(r){const t=issueToken();await sql`INSERT INTO mango_request_tokens(token_hash,request_id,expires_at) VALUES (${tokenHash(t)},${r.id},now()+interval '7 days')`;try{await emailLink(d.email,"Acceso a tu solicitud Mango","/seguimiento",t);}catch{console.error("Mango: no se pudo entregar enlace de seguimiento");}}
   return reply({ok:true,message:"Si la referencia y el correo coinciden, recibirás un enlace."});
  }
  const id=await access(sql,request,d);
  if(d.action==="pay")return reply({url:await createCheckout(sql,id)});
  if(d.action==="confirm"){
   const [,rows]=await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtextextended(${id}::text,0))`,
    sql`WITH confirmed AS (
      UPDATE mango_requests SET state='confirmed' WHERE id=${id} AND state='quoted' AND EXISTS(SELECT 1 FROM mango_quotes WHERE id=${d.quoteId} AND request_id=${id} AND superseded_at IS NULL) RETURNING id
     ), q AS (UPDATE mango_quotes SET confirmed_at=now() WHERE id=${d.quoteId} AND request_id IN(SELECT id FROM confirmed) RETURNING id,request_id,total_ars),
     p AS (INSERT INTO mango_payments(quote_id,amount_ars) SELECT id,total_ars FROM q),
     o AS (INSERT INTO mango_optimizations(request_id) SELECT request_id FROM q)
     SELECT id FROM q`
   ]);
   if(!rows.length)throw new HttpError(409,"El presupuesto cambió o ya fue confirmado. Actualizá la solicitud.");
  }
  const [r]=await sql`SELECT r.id,r.name,r.state,r.estimated_ars,r.selected_services,r.games,r.other_game,r.goal,r.created_at,q.id AS quote_id,q.items AS quote_items,q.total_ars,q.notes AS quote_notes,q.confirmed_at,p.state AS payment_state,o.state AS optimization_state,o.coordination FROM mango_requests r LEFT JOIN mango_quotes q ON q.request_id=r.id AND q.superseded_at IS NULL LEFT JOIN mango_payments p ON p.quote_id=q.id LEFT JOIN mango_optimizations o ON o.request_id=r.id WHERE r.id=${id}`;
  if(!r)throw new HttpError(404,"Solicitud no encontrada.");return reply({request:r,paymentsEnabled:paymentEnabled()});
 }catch(e){return failure(e);}
}
