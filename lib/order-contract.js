// Server-side order domain (not a payment endpoint). No network calls, credentials or real charges.
// Checkout Pro Orders API: the provider response must come from an authenticated GET, never a browser or webhook body.
import {AUTOMATED_SERVICES,quoteModules,selectedModules} from "./automated-services.js";
const canonical=new Set(AUTOMATED_SERVICES.map(s=>s.id));
export function buildOrderSnapshot(moduleIds,orderId){
 if(!Array.isArray(moduleIds)||!moduleIds.length||moduleIds.length>canonical.size||moduleIds.some(x=>typeof x!=="string"||!canonical.has(x))||new Set(moduleIds).size!==moduleIds.length)throw Error("Selección inválida.");
 if(typeof orderId!=="string"||!/^[a-zA-Z0-9_-]{16,64}$/.test(orderId))throw Error("Identificador inválido.");
 const modules=selectedModules(moduleIds),quote=quoteModules(moduleIds);
 return {id:orderId,currency:"ARS",modules:modules.map(s=>({id:s.id,name:s.name,priceCents:s.price*100})),subtotalCents:quote.subtotal*100,discountCents:quote.discount*100,totalCents:quote.total*100,complete:quote.complete};
}
function cents(value){
 if(typeof value!=="string"||!/^\d{1,15}(?:\.\d{1,2})?$/.test(value))return null;
 const [whole,fraction=""]=value.split(".");
 const amount=BigInt(whole)*100n+BigInt(fraction.padEnd(2,"0"));
 return amount<=BigInt(Number.MAX_SAFE_INTEGER)?Number(amount):null;
}
export function evaluateProviderOrder(snapshot,provider,expected){
 // This check only classifies the server-retrieved provider resource. Callers still
 // need verified webhook origin, provider environment, DB locking, idempotency and authorization.
 if(!snapshot||!provider||!expected||typeof expected.providerOrderId!=="string"||!expected.providerOrderId||typeof expected.sellerId!=="string"||!expected.sellerId||snapshot.currency!=="ARS"||!Number.isSafeInteger(snapshot.totalCents)||snapshot.totalCents<=0)return {deliver:false,state:"invalid"};
 if(provider.id!==expected.providerOrderId||provider.external_reference!==snapshot.id||String(provider.user_id)!==expected.sellerId||provider.currency!==snapshot.currency||provider.type!=="online"||cents(provider.total_amount)!==snapshot.totalCents)return {deliver:false,state:"mismatch"};
 if(provider.status==="refunded"||provider.status==="charged_back"||provider.status_detail==="partially_refunded")return {deliver:false,state:"revoked"};
 if(provider.status==="failed"||provider.status==="canceled")return {deliver:false,state:"failed"};
 if(provider.status!=="processed"||provider.status_detail!=="accredited")return {deliver:false,state:"pending"};
 if(cents(provider.total_paid_amount)!==snapshot.totalCents)return {deliver:false,state:"mismatch"};
 return {deliver:true,state:"verified"};
}
