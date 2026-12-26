// Production contact is configured by deployment, not committed to Git history.
export function getContact(){
 const phone=process.env.MANGO_WHATSAPP?.trim();
 const alias=process.env.MANGO_TRANSFER_ALIAS?.trim();
 return {phone:/^\d{11,15}$/.test(phone||"")?phone:"",alias:/^[a-zA-Z0-9.\-]{6,20}$/.test(alias||"")?alias:""};
}
