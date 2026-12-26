"use client";
import {useState} from "react";
import {CHECK_COMMAND,parseMangoCheck} from "../lib/mango-check.js";
const statuses={
 match:["Ya coincide","Los valores comprobados coinciden con este módulo."],
 different:["Hay diferencias","Al menos uno de los valores comprobados es distinto. Esto no prueba que cambiarlo mejore el rendimiento."],
 unknown:["No comprobado","No se pudo confirmar el estado con este diagnóstico."],
 notApplicable:["No aplicable","No se confirmó compatibilidad con este módulo."],
 compatible:["Unidad compatible","No indica que necesite mantenimiento."],
 none:["Sin candidatos","No se detectaron archivos temporales que cumplan los criterios del módulo."]
};
function Result({item}){
 const status=item.status==="candidates"?["Archivos detectados",(item.fileCount===500?"Al menos 500":item.fileCount)+" archivos antiguos en el análisis (aprox. "+(item.bytes/1024/1024).toLocaleString("es-AR",{maximumFractionDigits:1})+" MB). No equivale a espacio liberado."]:statuses[item.status];
 return <article className="check-result"><div><h3>{item.name}</h3><p>{status[1]}</p></div><span className={"check-status "+item.status}>{status[0]}</span></article>;
}
export default function MangoCheck(){
 const [raw,setRaw]=useState(""),[report,setReport]=useState(null),[message,setMessage]=useState(""),[copied,setCopied]=useState(false);
 async function copy(){try{await navigator.clipboard.writeText(CHECK_COMMAND);setCopied(true);setMessage("");}catch{setCopied(false);setMessage("No pudimos copiar. Abrí el comando y copialo manualmente.");}}
 function importReport(e){e.preventDefault();try{setReport(parseMangoCheck(raw));setRaw("");setMessage("");}catch(err){setReport(null);setMessage(err.message);}}
 const windowsLabel={windows11:"Windows 11",windows10:"Windows 10",unsupported:"Sistema no compatible",unknown:"Sistema no confirmado"};
 return <div className="check-layout">
 <section className="benchmark-side check-input"><h2>Leé el estado de tu PC</h2><p>Sin instalar una aplicación, sin permisos de administrador y sin modificar la configuración.</p>
 <ol><li>Copiá el comando y abrí Windows PowerShell (no hace falta abrirlo como administrador).</li><li>Pegalo, presioná Enter y esperá a que el resultado se copie.</li><li>Pegá el resultado aquí y revisá los módulos.</li></ol>
 <button type="button" className="primary" onClick={copy}>{copied?"Comando copiado ✓":"Copiar comando de diagnóstico"}</button>
 <details className="hardware-guide local-inventory"><summary>Ver comando de solo lectura</summary><textarea readOnly value={CHECK_COMMAND} rows={8} aria-label="Comando de diagnóstico" className="inventory-command"/></details>
 <form className="local-inventory check-import" onSubmit={importReport}><label htmlFor="check-json">Resultado del diagnóstico</label><textarea id="check-json" rows={4} maxLength={12000} value={raw} onChange={e=>setRaw(e.target.value)} placeholder="Pegá el resultado aquí"/><button type="submit" className="primary" disabled={!raw.trim()}>Ver mi diagnóstico</button></form>
 {message&&<p role="status" className="feedback error">{message}</p>}
 <p className="muted check-note">Solo se exportan estados y cantidades. No se incluyen nombres de archivos, rutas, número de serie ni datos de usuario. El navegador procesa el resultado localmente.</p>
 </section>
 <section className="benchmark-side check-output" aria-live="polite"><h2>Estado de los módulos</h2>{report?<><div className="check-report-head"><strong>{windowsLabel[report.windows]}</strong><button type="button" className="subtle-button" onClick={()=>{setReport(null);setRaw("");setMessage("");}}>Borrar informe</button></div>{report.windows==="windows10"&&<p className="check-note muted">El soporte general de Windows 10 terminó en octubre de 2025; la compatibilidad técnica del módulo no implica soporte de seguridad.</p>}<div className="check-results">{report.results.map(item=><Result key={item.id} item={item}/>)}</div><p className="check-note muted">No es una puntuación de rendimiento ni una recomendación de compra. Un ajuste diferente puede ser intencional. Los valores ausentes no se interpretan como problemas.</p><a href="/#optimizar" className="secondary button">Ver módulos y precios →</a></>:<div className="fps-wait"><p>Cuando pegues tu diagnóstico, vas a ver acá qué coincide, qué es distinto y qué no pudo comprobarse.</p></div>}</section>
 </div>;
}
