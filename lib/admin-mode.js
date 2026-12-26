// Solo Preview/local de pruebas: produccion siempre exige MFA.
export function passwordOnlyAdmin(env=process.env){
 return env.ADMIN_AUTH_MODE==="password_preview"&&(env.VERCEL_ENV==="preview"||(!env.VERCEL_ENV&&env.NODE_ENV!=="production"));
}
export function normalizeLogin(value){return typeof value==="string"?value.trim().toLowerCase():"";}
export const isUsername=value=>/^[a-z0-9_]{3,32}$/.test(value);
