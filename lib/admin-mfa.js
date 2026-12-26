import { issueToken,tokenHash,adminAllowed } from "./domain.js";
import { rateLimit } from "./db.js";
import { HttpError } from "./http.js";
import { sessionCookie } from "./auth.js";
import { newSecret,encryptionKey,encryptSecret,decryptSecret,matchingStep,recoveryCodes,normalizeRecovery } from "./totp.js";
const challengeName="mango_mfa_challenge";
const cookie=(token,maxAge)=>challengeName+"="+token+"; Path=/api/auth; HttpOnly; SameSite=Strict; Max-Age="+maxAge+(process.env.NODE_ENV==="production"?"; Secure":"");
const read=request=>request.headers.get("cookie")?.split(";").map(v=>v.trim()).find(v=>v.startsWith(challengeName+"="))?.slice(challengeName.length+1);
const invalid=()=>new HttpError(401,"Código o sesión de verificación inválidos. Si venció, ingresá nuevamente.");
export async function startAdminMfa(sql,a){
 const key=encryptionKey(),token=issueToken(),cipher=encryptSecret(newSecret(),key,a.id);
 const [,rows]=await sql.transaction([
  sql`SELECT pg_advisory_xact_lock(hashtextextended(${a.id}::text,0))`,
  sql`INSERT INTO mango_admin_mfa_challenges(token_hash,account_id,verified_at_snapshot,setup_cipher,expires_at)
   SELECT ${tokenHash(token)},a.id,a.verified_at,CASE WHEN f.account_id IS NULL THEN ${cipher} ELSE NULL END,now()+interval '5 minutes'
   FROM mango_accounts a LEFT JOIN mango_admin_mfa f ON f.account_id=a.id
   WHERE a.id=${a.id} AND a.role='admin' AND a.password_hash=${a.password_hash} AND a.verified_at IS NOT NULL
   ON CONFLICT(account_id) DO UPDATE SET token_hash=EXCLUDED.token_hash,verified_at_snapshot=EXCLUDED.verified_at_snapshot,setup_cipher=EXCLUDED.setup_cipher,expires_at=EXCLUDED.expires_at RETURNING setup_cipher`
 ]);
 if(!rows.length)throw invalid();
 const setup=rows[0].setup_cipher?decryptSecret(rows[0].setup_cipher,key,a.id):null;
 return {body:{ok:true,mfaRequired:true,enrollment:!!setup,...(setup?{setupKey:setup}:{})},cookie:cookie(token,300)};
}
export async function cancelAdminMfa(sql,request){
 const token=read(request);if(token&&/^[A-Za-z0-9_-]{43}$/.test(token))await sql`DELETE FROM mango_admin_mfa_challenges WHERE token_hash=${tokenHash(token)}`;
 return cookie("",0);
}
export async function finishAdminMfa(sql,request,code){
 const key=encryptionKey(),token=read(request);if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))throw invalid();
 const hash=tokenHash(token);
 const [a]=await sql`SELECT a.id,a.email,c.setup_cipher,f.secret_cipher,f.last_step
  FROM mango_admin_mfa_challenges c JOIN mango_accounts a ON a.id=c.account_id
  LEFT JOIN mango_admin_mfa f ON f.account_id=a.id
  WHERE c.token_hash=${hash} AND c.expires_at>now() AND a.verified_at=c.verified_at_snapshot AND a.role='admin'`;
 if(!a||!adminAllowed(a.email,process.env.ADMIN_EMAILS))throw invalid();
 if(!await rateLimit(sql,"admin-mfa:"+a.id,5,300))throw new HttpError(429,"Demasiados intentos de verificación. Esperá unos minutos.");
 const enrollment=!!a.setup_cipher;
 if(enrollment===!!a.secret_cipher)throw invalid();
 const recovery=normalizeRecovery(code);
 const step=recovery?null:matchingStep(decryptSecret(a.setup_cipher||a.secret_cipher,key,a.id),code);
 if(enrollment&&recovery||!recovery&&(step===null||(!enrollment&&step<=Number(a.last_step))))throw invalid();
 const fresh=issueToken(),sessionHash=tokenHash(fresh);
 // Serializa la prueba de posesión con cambios de contraseña y otros inicios de sesión.
 const lock=sql`SELECT pg_advisory_xact_lock(hashtextextended(${a.id}::text,0))`;
 let query,codes=[];
 if(enrollment){
  codes=recoveryCodes();
  query=sql`WITH claimed AS (
   DELETE FROM mango_admin_mfa_challenges c USING mango_accounts a
   WHERE c.token_hash=${hash} AND c.account_id=${a.id} AND c.expires_at>now() AND c.setup_cipher=${a.setup_cipher}
   AND a.id=c.account_id AND a.role='admin' AND a.verified_at=c.verified_at_snapshot RETURNING c.account_id,c.setup_cipher
  ), enrolled AS (
   INSERT INTO mango_admin_mfa(account_id,secret_cipher,last_step) SELECT account_id,setup_cipher,${step} FROM claimed
   ON CONFLICT(account_id) DO NOTHING RETURNING account_id
  ), saved_codes AS (
   INSERT INTO mango_admin_mfa_recovery(account_id,code_hash)
   SELECT e.account_id,j.value FROM enrolled e CROSS JOIN jsonb_array_elements_text(${JSON.stringify(codes.map(c=>tokenHash(normalizeRecovery(c))))}::jsonb) j(value)
  ), logged AS (
   INSERT INTO mango_audit(admin_id,action,target_id) SELECT account_id,'mfa_enrolled',account_id FROM enrolled
  ) INSERT INTO mango_sessions(token_hash,account_id,expires_at,mfa_verified_at)
   SELECT ${sessionHash},account_id,now()+interval '30 minutes',now() FROM enrolled RETURNING token_hash`;
 }else if(recovery){
  query=sql`WITH claimed AS (
   DELETE FROM mango_admin_mfa_challenges c USING mango_accounts a
   WHERE c.token_hash=${hash} AND c.account_id=${a.id} AND c.expires_at>now() AND c.setup_cipher IS NULL
   AND a.id=c.account_id AND a.role='admin' AND a.verified_at=c.verified_at_snapshot
   AND EXISTS(SELECT 1 FROM mango_admin_mfa_recovery r WHERE r.account_id=c.account_id AND r.code_hash=${tokenHash(recovery)})
   RETURNING c.account_id
  ), used AS (
   DELETE FROM mango_admin_mfa_recovery r USING claimed c WHERE r.account_id=c.account_id AND r.code_hash=${tokenHash(recovery)} RETURNING r.account_id
  ), logged AS (
   INSERT INTO mango_audit(admin_id,action,target_id) SELECT account_id,'mfa_recovery_used',account_id FROM used
  ) INSERT INTO mango_sessions(token_hash,account_id,expires_at,mfa_verified_at)
   SELECT ${sessionHash},account_id,now()+interval '30 minutes',now() FROM used RETURNING token_hash`;
 }else{
  query=sql`WITH claimed AS (
   DELETE FROM mango_admin_mfa_challenges c USING mango_accounts a
   WHERE c.token_hash=${hash} AND c.account_id=${a.id} AND c.expires_at>now() AND c.setup_cipher IS NULL
   AND a.id=c.account_id AND a.role='admin' AND a.verified_at=c.verified_at_snapshot RETURNING c.account_id
  ), accepted AS (
   UPDATE mango_admin_mfa f SET last_step=${step} FROM claimed c
   WHERE f.account_id=c.account_id AND f.secret_cipher=${a.secret_cipher} AND f.last_step<${step} RETURNING f.account_id
  ) INSERT INTO mango_sessions(token_hash,account_id,expires_at,mfa_verified_at)
   SELECT ${sessionHash},account_id,now()+interval '30 minutes',now() FROM accepted RETURNING token_hash`;
 }
 const [,rows]=await sql.transaction([lock,query]);if(!rows.length)throw invalid();
 return {body:{ok:true,role:"admin",...(enrollment?{recoveryCodes:codes}:{})},cookie:sessionCookie(fresh,1800)};
}
