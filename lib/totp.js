import { randomBytes,createHmac,createCipheriv,createDecipheriv,timingSafeEqual } from "node:crypto";
const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32(bytes){
 let v=0,bits=0,out="";
 for(const b of bytes){v=(v<<8)|b;bits+=8;while(bits>=5){bits-=5;out+=alphabet[(v>>bits)&31];}v&=(1<<bits)-1;}
 if(bits)out+=alphabet[(v<<(5-bits))&31];return out;
}
export function decodeBase32(value){
 if(!/^[A-Z2-7]+$/.test(value))throw new Error("Invalid TOTP secret");
 let v=0,bits=0,out=[];for(const c of value){v=(v<<5)|alphabet.indexOf(c);bits+=5;if(bits>=8){bits-=8;out.push((v>>bits)&255);v&=(1<<bits)-1;}}
 if(bits&&v!==0)throw new Error("Invalid TOTP secret");
 return Buffer.from(out);
}
export const newSecret=()=>base32(randomBytes(20));
export function totpAt(secret,step,digits=6){
 if(!Number.isSafeInteger(step)||step<0)throw new Error("Invalid time step");
 const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));
 const hmac=createHmac("sha1",decodeBase32(secret)).update(counter).digest(),offset=hmac[19]&15;
 return String((hmac.readUInt32BE(offset)&0x7fffffff)%10**digits).padStart(digits,"0");
}
export function matchingStep(secret,code,now=Date.now()){
 if(!/^\d{6}$/.test(code))return null;const step=Math.floor(now/30000);
 for(const candidate of [step,step-1,step+1])if(candidate>=0&&timingSafeEqual(Buffer.from(totpAt(secret,candidate)),Buffer.from(code)))return candidate;
 return null;
}
export function encryptionKey(value=process.env.MFA_ENCRYPTION_KEY){
 if(typeof value!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(value))throw new Error("MFA_ENCRYPTION_KEY not configured");
 const key=Buffer.from(value,"base64url");if(key.length!==32||key.toString("base64url")!==value)throw new Error("Invalid MFA_ENCRYPTION_KEY");return key;
}
const aad=id=>Buffer.from("mango-admin-totp:v1:"+id);
export function encryptSecret(secret,key,id){
 const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key,iv);cipher.setAAD(aad(id));
 const data=Buffer.concat([cipher.update(secret,"utf8"),cipher.final()]);
 return [iv,cipher.getAuthTag(),data].map(b=>b.toString("base64url")).join(".");
}
export function decryptSecret(value,key,id){
 const parts=value.split(".");if(parts.length!==3)throw new Error("Invalid ciphertext");
 const [iv,tag,data]=parts.map(s=>Buffer.from(s,"base64url"));if(iv.length!==12||tag.length!==16)throw new Error("Invalid ciphertext");
 const cipher=createDecipheriv("aes-256-gcm",key,iv);cipher.setAAD(aad(id));cipher.setAuthTag(tag);
 const secret=Buffer.concat([cipher.update(data),cipher.final()]).toString("utf8");if(!/^[A-Z2-7]{32}$/.test(secret))throw new Error("Invalid ciphertext");return secret;
}
export const recoveryCodes=()=>Array.from({length:8},()=>randomBytes(16).toString("hex").toUpperCase().match(/.{8}/g).join("-"));
export function normalizeRecovery(code){const normalized=code.replaceAll("-","").toUpperCase();return /^[0-9A-F]{32}$/.test(normalized)?normalized:null;}
