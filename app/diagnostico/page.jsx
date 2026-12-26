import SiteHeader from "../../components/SiteHeader.jsx";
import MangoCheck from "../../components/MangoCheck.jsx";
export const metadata={title:"Diagnóstico gratuito | Mango Optimizador",description:"Revisá los ajustes que Mango puede comprobar sin modificar Windows."};
export default function Diagnostics(){return <><SiteHeader page="diagnostico"/><main className="container mango-main"><section className="fps-page-intro"><h1>Conocé tu PC <span className="accent">antes de optimizar.</span></h1><p>Diagnóstico gratuito de los ajustes que Mango puede comprobar. No cambia nada, no mide FPS y no necesitás contratar ningún módulo.</p></section><MangoCheck/></main></>;}
