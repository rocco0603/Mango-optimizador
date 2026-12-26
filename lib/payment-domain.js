import { createHmac } from "node:crypto";
import { equalHex } from "./domain.js";
export const testOrderId=id=>typeof id==="string"&&/^ORDTST[A-Z0-9]{10,60}$/i.test(id);
export function verifySignature({signature,requestId,id,secret}){
 if(!secret||!signature||!requestId||!testOrderId(id))return false;
 const parts=signature.split(",").map(s=>s.trim().split("="));
 const ts=parts.filter(p=>p[0]==="ts"),v=parts.filter(p=>p[0]==="v1");
 if(ts.length!==1||v.length!==1||!/^\d{10,13}$/.test(ts[0][1]||""))return false;
 const manifest="id:"+id.toLowerCase()+";request-id:"+requestId+";ts:"+ts[0][1]+";";
 return equalHex(createHmac("sha256",secret).update(manifest).digest("hex"),v[0][1]);
}
const match=(value,expected)=>typeof value==="string"&&/^\d+(\.\d{1,2})?$/.test(value)&&Number(value)===expected;
export function verifiedOrder(order,payment,seller){
 if(!testOrderId(order?.id)||String(order.user_id)!==seller||order.type!=="online"||order.currency!=="ARS"||order.country_code!=="ARG"||order.external_reference!==payment.id||!match(order.total_amount,payment.amount_ars)||payment.provider_order_id&&payment.provider_order_id!==order.id)return false;
 return Number.isFinite(Date.parse(order.last_updated_date));
}
export function paymentState(order,expected){
 if(order.status==="processed"&&order.status_detail==="accredited")return match(order.total_paid_amount,expected)?"approved":"review";
 if(order.status==="refunded")return "refunded";
 if(order.status==="failed")return "rejected";
 if(["canceled","cancelled","expired"].includes(order.status))return "cancelled";
 if(["created","processing","action_required"].includes(order.status))return "pending";
 return "review";
}
export function safeCheckout(url){
 try{const u=new URL(url);return u.protocol==="https:"&&u.hostname==="www.mercadopago.com.ar"&&!u.username&&!u.password?u.toString():null;}catch{return null;}
}
