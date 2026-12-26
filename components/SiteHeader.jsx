"use client";
import {useRef} from "react";
export function Brand(){return <a className="brand" href="/" aria-label="Mango Optimizador, inicio"><span className="brand-icon" aria-hidden="true"><span></span><span></span><span></span></span><span>MANGO<span className="accent">.</span><small>OPTIMIZADOR</small></span></a>;}
export default function SiteHeader({page="home"}){
 const menu=useRef(null),summary=useRef(null);
 const home=page==="home",plans=home?"#optimizar":"/#optimizar",tools=home?"#herramientas":"/#herramientas",faq=home?"#preguntas":"/#preguntas";
 const close=()=>{if(menu.current)menu.current.open=false;};
 return <header className="site-header"><div className="container nav mango-shared-nav"><Brand/><nav className="desktop-nav" aria-label="Navegación principal"><a href={plans}>Planes y precios</a><a href="/fps" aria-current={page==="fps"?"page":undefined}>Calculadora FPS</a><a href={tools}>Herramientas gratis</a></nav><a className="nav-cta" href={plans}>{home?"Elegir optimización":"Ver planes"}</a><details className="mobile-menu" ref={menu} onKeyDown={e=>{if(e.key==="Escape"){close();summary.current?.focus();}}}><summary ref={summary}>Menú <span aria-hidden="true">☰</span></summary><nav aria-label="Navegación móvil"><a href={plans} onClick={close}>Planes y precios</a><a href="/fps" aria-current={page==="fps"?"page":undefined} onClick={close}>Calculadora FPS</a><a href="/diagnostico" aria-current={page==="diagnostico"?"page":undefined} onClick={close}>Diagnóstico de ajustes</a><a href="/benchmark" aria-current={page==="benchmark"?"page":undefined} onClick={close}>Comparar FPS reales</a><a href={faq} onClick={close}>Preguntas frecuentes</a></nav></details></div></header>;
}
