export async function api(path,data){
 const response=await fetch(path,data===undefined?{cache:"no-store"}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 const result=await response.json();
 if(!response.ok)throw new Error(result.error||"No pudimos completar la operación.");
 return result;
}
export const statusLabel=s=>({pending:"Pendiente",quoted:"Presupuesto disponible",confirmed:"Confirmada",rejected:"Rechazada",not_created:"Sin iniciar",approved:"Aprobado",cancelled:"Cancelado",refunded:"Reembolsado",review:"En revisión",awaiting_payment:"Esperando pago",ready:"Lista para coordinar",scheduled:"Coordinada",in_progress:"En curso",completed:"Finalizada"})[s]||s||"—";
