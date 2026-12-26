import { issueToken,tokenHash,adminAllowed } from "./domain.js";
import { HttpError } from "./http.js";
import { passwordOnlyAdmin } from "./admin-mode.js";
const name="mango_session";
const readCookie=request=>request.headers.get("cookie")?.split(";").map(v=>v.trim()).find(v=>v.startsWith(name+"="))?.slice(name.length+1);
export function sessionCookie(token,maxAge){return name+"="+token+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+maxAge+(process.env.NODE_ENV==="production"?"; Secure":"");}
export async function session(sql,request){
 const token=readCookie(request);if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
 const [account]=await sql`SELECT a.id,a.email,a.role,a.username FROM mango_sessions s JOIN mango_accounts a ON a.id=s.account_id WHERE s.token_hash=${tokenHash(token)} AND s.expires_at>now() AND a.verified_at IS NOT NULL AND (a.role<>'admin' OR s.mfa_verified_at IS NOT NULL OR ${passwordOnlyAdmin()})`;
 if(account?.role==="admin"&&!adminAllowed(account.email,process.env.ADMIN_EMAILS))return null;
 return account||null;
}
export async function admin(sql,request){const a=await session(sql,request);if(a?.role!=="admin")throw new HttpError(403,"Acceso no autorizado.");return a;}
export async function createSession(sql,a){if(a.role!=="customer"&&(a.role!=="admin"||!passwordOnlyAdmin()||!adminAllowed(a.email,process.env.ADMIN_EMAILS)))throw new HttpError(403,"Se requiere verificación en dos pasos.");const token=issueToken(),seconds=a.role==="admin"?1800:86400;const rows=await sql`INSERT INTO mango_sessions(token_hash,account_id,expires_at) SELECT ${tokenHash(token)},id,now()+${seconds}*interval '1 second' FROM mango_accounts WHERE id=${a.id} AND role=${a.role} AND password_hash=${a.password_hash} RETURNING token_hash`;if(!rows.length)throw new HttpError(401,"Credenciales incorrectas.");return sessionCookie(token,seconds);}
export async function logout(sql,request){const token=readCookie(request);if(token)await sql`DELETE FROM mango_sessions WHERE token_hash=${tokenHash(token)}`;return sessionCookie("",0);}
