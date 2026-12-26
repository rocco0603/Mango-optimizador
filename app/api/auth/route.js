import { z } from "zod";
import argon2 from "argon2";
import { db,rateLimit } from "../../../lib/db.js";
import { emailSchema,passwordSchema,tokenSchema } from "../../../lib/validate.js";
import { issueToken,tokenHash,adminAllowed } from "../../../lib/domain.js";
import { emailLink,mailReady } from "../../../lib/mail.js";
import { session,createSession,logout } from "../../../lib/auth.js";
import { startAdminMfa,finishAdminMfa,cancelAdminMfa } from "../../../lib/admin-mfa.js";
import { passwordOnlyAdmin,isUsername,normalizeLogin } from "../../../lib/admin-mode.js";
import { input,reply,failure,HttpError } from "../../../lib/http.js";
export const runtime="nodejs";
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("link"),email:emailSchema,admin:z.boolean().default(false)}).strict(),
 z.object({action:z.literal("activate"),token:tokenSchema,password:passwordSchema}).strict(),
 z.object({action:z.literal("login"),email:z.string().max(254).transform(normalizeLogin).refine(v=>isUsername(v)||emailSchema.safeParse(v).success),password:z.string().min(1).max(128)}).strict(),
 z.object({action:z.literal("mfa"),code:z.string().trim().min(6).max(35).regex(/^(?:\d{6}|[0-9A-Fa-f-]{32,35})$/)}).strict(),
 z.object({action:z.literal("cancelMfa")}).strict(),
 z.object({action:z.literal("logout")}).strict()
]);
export async function GET(request){try{return reply({account:await session(db(),request)});}catch(e){return failure(e);}}
export async function POST(request){
 try{
  const d=await input(request,schema),sql=db();
  if(d.action==="logout")return reply({ok:true},200,{"Set-Cookie":await logout(sql,request)});
  if(!await rateLimit(sql,"auth:global",120,60))throw new HttpError(429,"Demasiados intentos.");
  if(d.action==="cancelMfa")return reply({ok:true},200,{"Set-Cookie":await cancelAdminMfa(sql,request)});
  if(d.action==="mfa"){const verified=await finishAdminMfa(sql,request,d.code);return reply(verified.body,200,{"Set-Cookie":verified.cookie});}
  if(d.action==="link"){
   if(!mailReady()||!process.env.ADMIN_EMAILS)throw new HttpError(503,"El acceso por correo todavía no está configurado.");
   if(!await rateLimit(sql,"auth-link:"+d.email,3,900))throw new HttpError(429,"Esperá antes de solicitar otro enlace.");
   const allowed=adminAllowed(d.email,process.env.ADMIN_EMAILS),role=allowed?"admin":"customer";
   // Dirección reservada: jamás permitir su alta como cliente ni registro público de admins.
   if(!d.admin||allowed){
    const [a]=await sql`INSERT INTO mango_accounts(email,role) VALUES (${d.email},${role}) ON CONFLICT(email) DO UPDATE SET email=EXCLUDED.email WHERE mango_accounts.role=EXCLUDED.role RETURNING id,role`;
    if(a&&(!allowed||d.admin)){
     const token=issueToken();
     await sql`INSERT INTO mango_account_tokens(token_hash,account_id,expires_at) VALUES (${tokenHash(token)},${a.id},now()+interval '30 minutes')`;
     try{await emailLink(d.email,"Configurá tu contraseña de Mango","/cuenta",token);}catch{console.error("Mango: no se pudo entregar enlace de cuenta");}
    }
   }
   return reply({ok:true,message:"Si corresponde, recibirás un enlace seguro por correo."});
  }
  if(d.action==="activate"){
   const hash=tokenHash(d.token);
   if(!await rateLimit(sql,"activate:"+hash,5,900))throw new HttpError(429,"Demasiados intentos.");
   const [a]=await sql`SELECT a.id,a.email,a.role FROM mango_account_tokens t JOIN mango_accounts a ON a.id=t.account_id WHERE t.token_hash=${hash} AND t.used_at IS NULL AND t.expires_at>now()`;
   if(!a||(a.role==="admin"&&!adminAllowed(a.email,process.env.ADMIN_EMAILS)))throw new HttpError(400,"Enlace inválido o vencido.");
   const passwordHash=await argon2.hash(d.password,{type:argon2.argon2id,memoryCost:19456,timeCost:2,parallelism:1});
   const [,rows]=await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtextextended(${a.id}::text,0))`,
    sql`WITH consumed AS (UPDATE mango_account_tokens SET used_at=now() WHERE token_hash=${hash} AND used_at IS NULL AND expires_at>now() RETURNING account_id),
    updated AS (UPDATE mango_accounts SET password_hash=${passwordHash},verified_at=now() WHERE id IN(SELECT account_id FROM consumed) RETURNING id),
    other_tokens AS (UPDATE mango_account_tokens SET used_at=now() WHERE account_id IN(SELECT id FROM updated) AND token_hash<>${hash} AND used_at IS NULL),
    removed_challenges AS (DELETE FROM mango_admin_mfa_challenges WHERE account_id IN(SELECT id FROM updated)),
    removed AS (DELETE FROM mango_sessions WHERE account_id IN(SELECT id FROM updated)) SELECT id FROM updated`
   ]);
   if(!rows.length)throw new HttpError(400,"Enlace inválido o vencido.");
   return reply({ok:true});
  }
  if(!await rateLimit(sql,"login:"+d.email,5,300))throw new HttpError(429,"Demasiados intentos.");
  const [a]=await sql`SELECT id,email,role,password_hash FROM mango_accounts WHERE verified_at IS NOT NULL AND ((role='customer' AND email=${d.email}) OR (role='admin' AND (username=${d.email} OR (username IS NULL AND email=${d.email}))))`;
  const valid=a?.password_hash?await argon2.verify(a.password_hash,d.password):(await argon2.hash(d.password,{type:argon2.argon2id,memoryCost:19456,timeCost:2,parallelism:1}),false);
  if(!valid||(a.role==="admin"&&!adminAllowed(a.email,process.env.ADMIN_EMAILS)))throw new HttpError(401,"Credenciales incorrectas.");
  if(a.role==="admin"&&!passwordOnlyAdmin()){const challenge=await startAdminMfa(sql,a);return reply(challenge.body,200,{"Set-Cookie":challenge.cookie});}
  return reply({ok:true,role:a.role},200,{"Set-Cookie":await createSession(sql,a)});
 }catch(e){return failure(e);}
}
