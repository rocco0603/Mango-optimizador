import { db } from "../../../../lib/db.js";
import { reply,failure,HttpError } from "../../../../lib/http.js";
import { verifySignature } from "../../../../lib/payment-domain.js";
import { syncOrder,paymentEnabled } from "../../../../lib/mercadopago.js";
export const runtime="nodejs";
export async function POST(request){
 try{
  if(!paymentEnabled())throw new HttpError(503,"Integración deshabilitada.");
  const id=new URL(request.url).searchParams.get("data.id");
  if(!verifySignature({signature:request.headers.get("x-signature"),requestId:request.headers.get("x-request-id"),id,secret:process.env.MP_WEBHOOK_SECRET}))throw new HttpError(401,"Firma inválida.");
  // No se confía en el cuerpo, ni en montos o estados del redirect.
  await syncOrder(db(),id);
  return reply({ok:true});
 }catch(e){return failure(e);}
}
