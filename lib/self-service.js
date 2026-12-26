import { GAMES,GOALS } from "./catalog.js";
const clean=(v,max=100)=>typeof v==="string"?v.trim().slice(0,max):"";
export function importDiagnostic(data){
 if(!data||typeof data!=="object"||Array.isArray(data)||data.schema!==1)throw new Error("El archivo no es un diagnóstico Mango válido.");
 return {cpu:clean(data.cpu),gpu:clean(data.gpu),ram:typeof data.ramGB==="number"&&Number.isFinite(data.ramGB)&&data.ramGB>0&&data.ramGB<=4096?String(Math.round(data.ramGB)):"",os:clean(data.os),device:["desktop","laptop"].includes(data.device)?data.device:"",storage:clean(data.storage)};
}
const make=(id,title,detail,time,kind="manual",uri=null)=>({id,title,detail,time,kind,uri});
export function buildPlan(input={}){
 const game=GAMES.find(g=>g.id===input.game),goal=GOALS.find(g=>g.id===input.goal);
 if(!game||!goal)return [];
 const windows=!/linux|macos/i.test(input.os||"");
 const gaming=game.id!=="pc-general",focus=goal.id,plan=[];
 plan.push(make("baseline","Medí el rendimiento actual",gaming?"Jugá una misma escena o partida y anotá FPS promedio y tirones. Repetí la prueba después de cada cambio.":"Repetí una tarea que se sienta lenta y registrá CPU, memoria y disco en el Administrador de tareas.","3–5 min"));
 if(!windows){plan.push(make("nonwindows","Usá ajustes específicos de tu sistema","No apliques herramientas de Windows en este equipo. Revisá el monitor de recursos y los ajustes del juego compatibles.","5 min"));return plan;}
 if(gaming)plan.push(make("game-mode","Revisá el Modo Juego de Windows","En Configuración → Juegos → Modo Juego, comprobá que esté activo. Probá el rendimiento y revertí si empeora.","1 min","settings","ms-settings:gaming-gamemode"));
 if(gaming&&["fps","complete","stability"].includes(focus))plan.push(make("graphics","Ajustá gráficos y resolución",game.id==="fortnite"?"Compará el modo de renderizado compatible con tu GPU y la configuración competitiva; bajá sombras y efectos por separado y repetí tu prueba.":"Reducí primero sombras y efectos exigentes. Compará la misma escena con la resolución y el límite de FPS actuales.","5–10 min"));
 if(input.device==="desktop"&&["fps","complete","stability"].includes(focus))plan.push(make("power","Probá un plan de energía de alto rendimiento","Prueba opcional automatizable. Mango conserva el plan anterior y permite restaurarlo. Puede aumentar consumo y temperatura; no garantiza más FPS.","2 min","automatic"));
 if(["latency","complete"].includes(focus))plan.push(make("network","Comprobá la conexión",/wi.fi/i.test(input.internet||"")?"Compará Ethernet con Wi-Fi. Medí latencia y pérdida antes y después, sin modificar DNS ni el registro.":"Medí latencia y pérdida de paquetes durante una partida; evitá descargas simultáneas.","5 min"));
 if(Number(input.ram)>0&&Number(input.ram)<=8)plan.push(make("memory","Revisá presión de memoria","Cerrá solo aplicaciones que reconozcas y no necesites. No cierres procesos del sistema.","3 min"));
 if(/hdd/i.test(input.storage||""))plan.push(make("disk","Revisá actividad del disco","Si el disco llega al 100% durante los tirones, comprobá qué aplicación lo ocupa y el espacio libre.","3 min"));
 plan.push(make("startup","Revisá aplicaciones de inicio","Desactivá únicamente aplicaciones que reconozcas y no necesites al arrancar, dejando seguridad y controladores activos.","3–5 min","settings","ms-settings:startupapps"));
 if(gaming)plan.push(make("refresh","Comprobá frecuencia de pantalla","Elegí la frecuencia compatible con tu monitor y comprobá que Windows y el juego la utilicen.","2 min","settings","ms-settings:display-advanced"));
 plan.push(make("retest","Comprobá el resultado y revertí si empeora","Repetí la medición inicial con los mismos ajustes gráficos y escenario. No conserves un cambio si empeora la estabilidad.","5 min"));
 return plan;
}
export function measuredChange(before,after){
 const valid=v=>typeof v==="string"&&/^\d{1,4}$/.test(v)&&Number(v)>0&&Number(v)<=2000;
 if(!valid(before)||!valid(after))return null;return {difference:Number(after)-Number(before),percent:Math.round((Number(after)-Number(before))/Number(before)*1000)/10};
}
