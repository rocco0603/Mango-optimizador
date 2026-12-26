import SiteHeader from "../../components/SiteHeader.jsx";
import FpsCalculator from "../../components/FpsCalculator.jsx";
export const metadata={title:"Calculadora de FPS | Mango Optimizador",description:"Estimá el rendimiento potencial de tu PC a 1080p con gráficos mínimos."};
export default function FPS(){return <><SiteHeader page="fps"/><main className="container mango-main"><section className="fps-page-intro"><h1>¿Cuántos FPS debería dar tu PC?</h1><p className="muted">Estimá el potencial de tu equipo bien configurado a 1080p y con gráficos mínimos. Es una herramienta gratuita e independiente de los planes; no garantiza una mejora.</p></section><FpsCalculator/></main></>}
