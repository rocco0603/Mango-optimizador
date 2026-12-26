import { db,rateLimit } from "../../../lib/db.js";
import { requestSchema } from "../../../lib/validate.js";
import { reply,input,failure,HttpError } from "../../../lib/http.js";
import { issueToken,tokenHash } from "../../../lib/domain.js";
import { emailLink } from "../../../lib/mail.js";
export const runtime="nodejs";
export async function POST(request){
 try{
  const d=await input(request,requestSchema),sql=db();
  if(!await rateLimit(sql,"requests:global",120,60)||!await rateLimit(sql,"request:"+d.email,1,120))throw new HttpError(429,"Esperá antes de enviar otra solicitud.");
  const token=issueToken();
  const rows=await sql`WITH chosen AS (
    SELECT id,name,description,price_ars FROM mango_services WHERE active AND id=ANY(${d.serviceIds}::uuid[])
   ), totals AS (
    SELECT count(*) n,COALESCE(sum(price_ars),0) amount,COALESCE(jsonb_agg(to_jsonb(chosen) ORDER BY name),'[]'::jsonb) items FROM chosen
   ), inserted AS (
    INSERT INTO mango_requests(name,email,contact,components,games,other_game,goal,notes,selected_services,estimated_ars)
    SELECT ${d.name},${d.email},${d.contact},${JSON.stringify(d.components)}::jsonb,${JSON.stringify(d.games)}::jsonb,${d.otherGame},${d.goal},${d.notes},items,amount::int
    FROM totals WHERE n=${d.serviceIds.length} AND amount<=100000000 AND (n>0 OR NOT EXISTS(SELECT 1 FROM mango_services WHERE active))
    RETURNING id
   ), tokens AS (
    INSERT INTO mango_request_tokens(token_hash,request_id,expires_at) SELECT ${tokenHash(token)},id,now()+interval '7 days' FROM inserted RETURNING request_id
   ) SELECT request_id AS id FROM tokens`;
  if(!rows.length)throw new HttpError(409,"El catálogo cambió. Actualizá los servicios y volvé a intentar.");
  let emailSent=false;
  try{await emailLink(d.email,"Tu solicitud de Mango","/seguimiento",token);emailSent=true;}catch{console.error("Mango: no se pudo entregar enlace de solicitud");}
  return reply({ok:true,code:rows[0].id,emailSent},201);
 }catch(e){return failure(e);}
}
