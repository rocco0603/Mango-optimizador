"use client";

import { useState } from "react";
import { GAMES, PLANS, DEVICES, GOALS, formatPrice } from "../../lib/catalog.js";

const initialForm = { name: "", email: "", otherGame: "", device: "", goal: "", specs: "", notes: "", website: "", consent: false };

function Brand() {
  return <a className="brand" href="/" aria-label="Mango Optimizador, inicio"><span className="brand-icon"><span></span><span></span><span></span></span><span>MANGO<span className="accent">.</span><small>OPTIMIZADOR</small></span></a>;
}

function Signal() {
  return <div className="signal" aria-hidden="true">{[28, 42, 35, 60, 47, 72, 55, 82, 68, 92, 77, 97, 85, 100, 92, 100, 87, 97, 95, 100].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>;
}

function PerformancePanel() {
  return <div className="performance" aria-label="Visualización ilustrativa de rendimiento">
    <div className="panel-top"><div className="panel-dots"><span></span><span></span><span></span></div><span>MANGO / SYSTEM</span><span className="panel-online"><i></i> READY</span></div>
    <div className="panel-main">
      <div className="panel-header"><div><p className="mono-text">SISTEMA DE OPTIMIZACIÓN</p><h2>Tu PC.<br />En su mejor versión.</h2></div><div className="target"><span></span><b>+</b></div></div>
      <div className="graph"><div className="graph-title"><span>FLUIDEZ DEL JUEGO</span><span>OBJETIVO</span></div><Signal /><div className="graph-caption"><span>Configuración base</span><span>Optimización</span></div></div>
      <div className="metric-row"><div><p>01 / FPS</p><strong>Fluidez <span>↗</span></strong></div><div><p>02 / INPUT</p><strong>Respuesta <span>↗</span></strong></div><div><p>03 / SYSTEM</p><strong>Estabilidad <span>↗</span></strong></div></div>
      <p className="illustrative">Visualización ilustrativa. Los resultados dependen de cada equipo.</p>
    </div>
  </div>;
}

function Heading({ label, title, description }) {
  return <div className="section-heading"><div><p className="eyebrow"><span></span>{label}</p><h2>{title}</h2></div>{description && <p>{description}</p>}</div>;
}

function PlanCard({ plan, selected, onSelect }) {
  return <article className={`plan-card ${plan.featured ? "featured" : ""} ${selected ? "selected" : ""}`}>
    <div className="plan-top"><span className="plan-label">{plan.name}</span>{plan.featured && <span className="popular">RECOMENDADO</span>}</div>
    <p className="price">{formatPrice(plan.price)} <span>ARS</span></p>
    <p className="plan-tagline">{plan.tagline}</p>
    <hr />
    <ul>{plan.features.map((feature) => <li key={feature}><span aria-hidden="true">✓</span>{feature}</li>)}</ul>
    <button type="button" className={`plan-button ${plan.featured || selected ? "primary" : "secondary"}`} onClick={() => onSelect(plan.id)} aria-pressed={selected}>{selected ? "Plan seleccionado ✓" : `Elegir ${plan.name}`}<span aria-hidden="true">{selected ? "" : "→"}</span></button>
  </article>;
}

export default function Home() {
  const [gameId, setGameId] = useState("");
  const [planId, setPlanId] = useState("");
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const game = GAMES.find((g) => g.id === gameId);
  const plan = PLANS.find((p) => p.id === planId);
  const update = (name, value) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    if (feedback?.type === "error") setFeedback(null);
  };
  const chooseGame = (id) => { setGameId(id); setFeedback(null); };
  const choosePlan = (id) => {
    setPlanId(id);
    setFeedback(null);
    document.getElementById("solicitud")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    if (!game || !plan) {
      setFeedback({ type: "error", message: "Primero elegí un juego y un plan de optimización." });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/solicitudes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, game: gameId, plan: planId })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No pudimos enviar la solicitud.");
      setFeedback({ type: "success", message: "¡Solicitud enviada! Nos pondremos en contacto por email.", code: result.code });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Hubo un problema de conexión. Intentá nuevamente." });
    } finally {
      setSubmitting(false);
    }
  }

  return <>
    <header className="site-header"><div className="container nav"><Brand /><nav aria-label="Navegación principal"><a href="/">Optimizador</a><a href="#juegos">Juegos</a><a href="#planes">Planes</a><a href="#como-funciona">Cómo funciona</a></nav><a className="nav-cta" href="#juegos">Empezar <span aria-hidden="true">↗</span></a></div></header>

    <main id="inicio">
      <section className="hero">
        <div className="hero-grid"></div>
        <div className="container hero-layout">
          <div className="hero-copy">
            <p className="eyebrow"><span></span> OPTIMIZACIÓN GAMING · WINDOWS PC</p>
            <h1>Más FPS.<br /><span className="accent">Menos lag.</span><br />Mejor juego.</h1>
            <p className="hero-description">Sacale el máximo partido a tu PC. Configuraciones personalizadas para jugar con mayor fluidez, estabilidad y mejor respuesta, sin cambiar tu hardware.</p>
            <div className="hero-actions"><a className="primary button" href="#juegos">Elegir mi juego <span aria-hidden="true">→</span></a><a className="text-link" href="#planes">Ver planes y precios <span aria-hidden="true">↗</span></a></div>
            <div className="hero-note"><span>✓</span> Ajustes personalizados <span>✓</span> Sin promesas irreales de FPS</div>
          </div>
          <PerformancePanel />
        </div>
      </section>

      <div className="benefit-strip"><div className="container benefit-inner"><div><span className="benefit-symbol">↗</span><span><b>Mayor fluidez</b><small>Configuración de FPS</small></span></div><div><span className="benefit-symbol">⌁</span><span><b>Menos tirones</b><small>Estabilidad del sistema</small></span></div><div><span className="benefit-symbol">◴</span><span><b>Mejor respuesta</b><small>Ajustes de latencia</small></span></div><div><span className="benefit-symbol">⌘</span><span><b>Tu propio hardware</b><small>Configuración a medida</small></span></div></div></div>

      <section className="section container" id="juegos">
        <Heading label="PASO 01" title="¿A qué jugás?" description="Seleccioná tu juego principal. Cada juego tiene necesidades de rendimiento distintas." />
        <div className="games" role="group" aria-label="Elegir juego">{GAMES.map((item) => (
          <button key={item.id} type="button" className={`game-card ${gameId === item.id ? "active" : ""}`} aria-pressed={gameId === item.id} onClick={() => chooseGame(item.id)}>
            <div className={`game-icon ${item.color}`}>{item.short}</div><span className="game-label"><b>{item.name}</b><small>{item.category}</small></span><span className="check-circle" aria-hidden="true">{gameId === item.id ? "✓" : "↗"}</span>
          </button>
        ))}</div>
        {gameId === "other" && <div className="other-game"><label htmlFor="otherGame">¿Qué juego querés optimizar?</label><input id="otherGame" maxLength={80} value={form.otherGame} onChange={(e) => update("otherGame", e.target.value)} placeholder="Escribí el nombre del juego" /></div>}
        {game && <div className="selection-message"><span><b>Juego elegido:</b> {game.id === "other" ? form.otherGame || "Otro juego" : game.name}</span><a href="#planes">Continuar a planes →</a></div>}
      </section>

      <section className="section pricing-section" id="planes"><div className="container">
        <Heading label="PASO 02" title="Elegí tu nivel de optimización." description="Tres planes con precios en pesos argentinos. Un único pago por servicio." />
        <div className="plans">{PLANS.map((p) => <PlanCard key={p.id} plan={p} selected={planId === p.id} onSelect={choosePlan} />)}</div>
        <p className="pricing-note">Los cambios se adaptan a tu equipo. El precio corresponde al servicio descrito; no incluye hardware ni licencias de terceros. Coordinamos alcance y condiciones antes de cualquier pago.</p>
      </div></section>

      <section className="section container" id="solicitud">
        <Heading label="PASO 03" title="Solicitá tu optimización." description="Contanos qué necesitás y coordinamos por email. No hace falta pagar ni compartir claves ahora." />
        <div className="request-layout">
          <form className="request-form" onSubmit={submit}>
            <div className="form-row"><div className="field"><label htmlFor="name">Nombre *</label><input id="name" autoComplete="name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Tu nombre" /></div><div className="field"><label htmlFor="email">Email *</label><input id="email" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="nombre@ejemplo.com" /></div></div>
            <div className="form-row"><div className="field"><label htmlFor="device">¿En qué jugás? *</label><select id="device" required value={form.device} onChange={(e) => update("device", e.target.value)}><option value="">Elegí tu equipo</option>{DEVICES.map((d) => <option value={d.id} key={d.id}>{d.name}</option>)}</select></div><div className="field"><label htmlFor="goal">Tu objetivo principal *</label><select id="goal" required value={form.goal} onChange={(e) => update("goal", e.target.value)}><option value="">Elegí tu objetivo</option>{GOALS.map((g) => <option value={g.id} key={g.id}>{g.name}</option>)}</select></div></div>
            <div className="field"><label htmlFor="specs">Componentes de tu PC <span>Opcional</span></label><textarea id="specs" rows={3} maxLength={500} value={form.specs} onChange={(e) => update("specs", e.target.value)} placeholder="CPU, tarjeta gráfica, RAM, monitor... Si no los sabés, dejalo vacío." /></div>
            <div className="field"><label htmlFor="notes">¿Qué problema estás teniendo? <span>Opcional</span></label><textarea id="notes" rows={3} maxLength={500} value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Por ejemplo: caídas de FPS, congelamientos, input lag..." /></div>
            <div className="honeypot" aria-hidden="true"><label htmlFor="website">Dejar vacío</label><input id="website" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => update("website", e.target.value)} /></div>
            <label className="consent"><input type="checkbox" required checked={form.consent} onChange={(e) => update("consent", e.target.checked)} /><span>Autorizo a Mango Optimizador a utilizar estos datos para evaluar y contactarme sobre esta solicitud. No incluyas contraseñas ni datos de pago.</span></label>
            {feedback && <div className={`feedback ${feedback.type}`} role={feedback.type === "error" ? "alert" : "status"}><strong>{feedback.message}</strong>{feedback.code && <small>Referencia: {feedback.code}</small>}</div>}
            <button className="primary submit-button" type="submit" disabled={submitting || feedback?.type === "success"}>{submitting ? "Enviando solicitud…" : feedback?.type === "success" ? "Solicitud recibida" : "Enviar solicitud"} <span aria-hidden="true">→</span></button>
          </form>
          <aside className="summary-card">
            <p className="eyebrow"><span></span> TU OPTIMIZACIÓN</p>
            <h3>Resumen del pedido</h3>
            <div className="summary-item"><span>Juego principal</span><b>{game ? game.id === "other" ? form.otherGame || "Otro juego" : game.name : "Sin elegir"} <a href="#juegos" aria-label="Cambiar juego">↗</a></b></div>
            <div className="summary-item"><span>Plan</span><b>{plan ? plan.name : "Sin elegir"} <a href="#planes" aria-label="Cambiar plan">↗</a></b></div>
            <div className="summary-item"><span>Equipo</span><b>{DEVICES.find((d) => d.id === form.device)?.name || "Sin elegir"}</b></div>
            <div className="total"><span>Precio del servicio</span><strong>{plan ? formatPrice(plan.price) : "—"} <small>{plan ? "ARS" : ""}</small></strong></div>
            <p className="summary-note">La solicitud no genera ningún cobro. Primero coordinaremos los detalles contigo.</p>
          </aside>
        </div>
      </section>

      <section className="section process-section" id="como-funciona"><div className="container">
        <Heading label="EL PROCESO" title="De tu solicitud al juego." description="Trabajamos sobre tu configuración actual y revisamos los cambios contigo." />
        <div className="process-grid"><article><span>01</span><h3>Diagnóstico</h3><p>Revisamos tus componentes, tu juego y los problemas de rendimiento que nos contás.</p></article><article><span>02</span><h3>Configuración</h3><p>Coordinamos los ajustes apropiados de acuerdo con tu hardware y el alcance del plan.</p></article><article><span>03</span><h3>Comprobación</h3><p>Verificamos la configuración y te explicamos qué se cambió para que puedas mantenerla.</p></article></div>
      </div></section>

      <section className="section container faq-section" id="preguntas"><Heading label="PREGUNTAS FRECUENTES" title="Antes de empezar." /><div className="faq">
        <details><summary>¿Me garantizan una cantidad de FPS?</summary><p>No. Los FPS dependen del hardware, la temperatura, el juego y sus actualizaciones. Buscamos mejorar la configuración sin prometer cifras que no podemos garantizar.</p></details>
        <details><summary>¿Necesito una PC nueva?</summary><p>No necesariamente. El servicio se centra en la configuración de tu PC actual; si encontramos una limitación de hardware, te la explicaremos.</p></details>
        <details><summary>¿Usan cheats, macros o herramientas prohibidas?</summary><p>No. El trabajo se enfoca en ajustes legítimos de rendimiento y no contempla cheats, modificaciones que vulneren reglas del juego ni desactivar protecciones de seguridad.</p></details>
        <details><summary>¿Cuándo tengo que pagar?</summary><p>Enviar una solicitud no tiene costo. Antes de pagar, acordamos con vos el servicio, el precio y las condiciones.</p></details>
      </div></section>
    </main>
    <footer><div className="container footer-inner"><Brand /><p>Optimización personalizada para PC gamer.</p><span>© Mango Optimizador</span></div></footer>
  </>;
}
