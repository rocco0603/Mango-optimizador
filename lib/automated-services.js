// One source of truth for the demo catalog and bundle pricing.
export const AUTOMATED_SERVICES = Object.freeze([
 {id:"cleanup",name:"Limpieza de Windows",detail:"Mantenimiento de archivos temporales sin tocar tus documentos.",features:["Detecta archivos temporales del usuario con más de 7 días.","Muestra cantidad, tamaño y lista antes de retirarlos.","Envía los compatibles a la Papelera para poder recuperarlos."],price:10000},
 {id:"gaming",name:"Rendimiento Gaming",detail:"Ajustes del sistema orientados al juego competitivo.",features:["Activa el Modo Juego de Windows.","Desactiva la captura de juegos en segundo plano.","Desactiva la grabación automática mediante Game DVR. Los ajustes compatibles se pueden deshacer."],price:14000},
 {id:"visual",name:"Windows más ligero",detail:"Reduce efectos visuales que no son necesarios para jugar.",features:["Desactiva la transparencia de Windows.","Reduce las animaciones de la barra de tareas.","Registra los valores anteriores y permite deshacer los cambios compatibles."],price:9000},
 {id:"energy",name:"Optimización de energía",detail:"Perfil de alto rendimiento para PCs de escritorio compatibles.",features:["Comprueba que el equipo sea de escritorio.","Activa el plan Alto rendimiento si está disponible.","Verifica y conserva el plan anterior para restaurarlo si sigue disponible; puede aumentar consumo y temperatura."],price:9000},
 {id:"storage",name:"Optimización de almacenamiento",detail:"Mantenimiento de la unidad de Windows con la herramienta nativa.",features:["Comprueba que la unidad del sistema sea fija y compatible.","Usa la optimización apropiada al tipo de unidad SSD o HDD.","Muestra el progreso y verifica el resultado de Windows. El mantenimiento no tiene reversión automática."],price:8000}
]);
export const BUNDLE_DISCOUNT=0.10;
export function selectedModules(ids=[]){return AUTOMATED_SERVICES.filter(s=>Array.isArray(ids)&&ids.includes(s.id));}
export function quoteModules(ids=[]){
 const modules=selectedModules(ids);
 const subtotal=modules.reduce((sum,s)=>sum+s.price,0);
 const complete=modules.length===AUTOMATED_SERVICES.length;
 const discount=complete?Math.round(subtotal*BUNDLE_DISCOUNT):0;
 return {subtotal,discount,total:subtotal-discount,complete};
}
export const COMPLETE_QUOTE=Object.freeze(quoteModules(AUTOMATED_SERVICES.map(s=>s.id)));
export function buildOptimizationScript(template,ids){
 const list=selectedModules(ids).map(s=>s.id);
 if(!list.length)throw Error("Elegí al menos una optimización.");
 if(typeof template!=="string"||template.split("# MANGO_PROFILE").length!==2)throw Error("La herramienta no es válida.");
 return template.replace("# MANGO_PROFILE","$MangoServices = @("+list.map(id=>"'"+id+"'").join(",")+")");
}
