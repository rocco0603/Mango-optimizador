import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
export function issueToken(){return randomBytes(32).toString("base64url");}
export function tokenHash(token){return createHash("sha256").update(token).digest("hex");}
export function equalHex(a,b){
 if(typeof a!=="string"||typeof b!=="string"||!/^[a-f0-9]{64}$/i.test(a)||!/^[a-f0-9]{64}$/i.test(b))return false;
 return timingSafeEqual(Buffer.from(a,"hex"),Buffer.from(b,"hex"));
}
export function adminAllowed(email,allowed){return (allowed||"").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean).includes(email);}
export function amountTotal(items){
 if(!Array.isArray(items)||items.length>30)throw new Error("Invalid items");
 const total=items.reduce((sum,item)=>{
  if(!Number.isSafeInteger(item.price_ars)||item.price_ars<0||item.price_ars>100000000)throw new Error("Invalid price");
  return sum+item.price_ars;
 },0);
 if(!Number.isSafeInteger(total)||total>100000000)throw new Error("Invalid total");
 return total;
}
export function canTransitionOptimization(from,to,payment){
 const transitions={ready:["scheduled","cancelled"],scheduled:["in_progress","cancelled"],in_progress:["completed","cancelled"]};
 return payment==="approved"&&Boolean(transitions[from]?.includes(to));
}
