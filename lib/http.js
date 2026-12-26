export class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
export const reply=(body,status=200,headers={})=>Response.json(body,{status,headers:{"Cache-Control":"no-store",...headers}});
export function failure(error){
 if(error instanceof HttpError)return reply({error:error.message},error.status);
 console.error("Mango backend:",error?.code||error?.name||"unknown");
 return reply({error:"No pudimos completar la operación. Intentá más tarde."},503);
}
export async function input(request,schema){
 const origin=request.headers.get("origin");
 if(!origin||origin!==new URL(request.url).origin)throw new HttpError(403,"Origen no autorizado.");
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))throw new HttpError(415,"Formato no válido.");
 const reader=request.body?.getReader();if(!reader)throw new HttpError(400,"Faltan datos.");
 let size=0,chunks=[];
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>24000){await reader.cancel();throw new HttpError(413,"Solicitud demasiado grande.");}chunks.push(value);}
 let raw;try{raw=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{throw new HttpError(400,"JSON inválido.");}
 const valid=schema.safeParse(raw);if(!valid.success)throw new HttpError(400,"Revisá los datos ingresados.");return valid.data;
}
