// Public demo: fixed catalog, no arbitrary PowerShell from browser inputs.
export const AUTOMATED_SERVICES = Object.freeze([
 {id:"cleanup",name:"Limpieza de temporales",detail:"Retira archivos temporales antiguos del usuario, con recuperación en la Papelera.",price:4500},
 {id:"gaming",name:"Optimización gaming",detail:"Activa Modo Juego y desactiva la captura de juegos en segundo plano.",price:6000},
 {id:"visual",name:"Windows más ligero",detail:"Desactiva animaciones y transparencia de Windows.",price:4500},
 {id:"energy",name:"Rendimiento energético",detail:"Activa Alto rendimiento si es compatible y es una PC de escritorio.",price:4000}
]);
export function selectedModules(ids=[]){return AUTOMATED_SERVICES.filter(s=>Array.isArray(ids)&&ids.includes(s.id));}
export function buildOptimizationScript(template,ids){
 const list=selectedModules(ids).map(s=>s.id);
 if(!list.length)throw Error("Elegí al menos una optimización.");
 if(typeof template!=="string"||template.split("# MANGO_PROFILE").length!==2)throw Error("La herramienta no es válida.");
 return template.replace("# MANGO_PROFILE","$MangoServices = @("+list.map(id=>"'"+id+"'").join(",")+")");
}
