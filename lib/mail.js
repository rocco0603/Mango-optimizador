export function mailReady(){return Boolean(process.env.RESEND_API_KEY&&process.env.MAIL_FROM&&process.env.APP_URL);}
export function link(path,token){
 const url=new URL(path,process.env.APP_URL);if(url.protocol!=="https:"&&url.hostname!=="localhost")throw new Error("APP_URL must use HTTPS");
 url.hash=token;return url.toString();
}
export async function emailLink(to,subject,path,token){
 if(!mailReady())throw new Error("Mail not configured");
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.MAIL_FROM,to:[to],subject,text:"Mango Optimizador\n\nAbrí este enlace seguro: "+link(path,token)+"\n\nSi no lo solicitaste, ignorá este correo."}),signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new Error("Mail delivery failed");
}
