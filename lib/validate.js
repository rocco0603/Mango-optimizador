import { GAMES, PLANS, DEVICES, GOALS } from "./catalog.js";

const string = (v) => typeof v === "string" ? v.trim() : "";
const includes = (items, id) => items.some((item) => item.id === id);
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export function validateRequest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false, error: "Solicitud inválida." };
  const name = string(input.name);
  const email = string(input.email).toLowerCase();
  const game = string(input.game);
  const otherGame = game === "other" ? string(input.otherGame) : "";
  const plan = PLANS.find((item) => item.id === input.plan);
  const device = string(input.device);
  const goal = string(input.goal);
  const specs = string(input.specs);
  const notes = string(input.notes);
  if (name.length < 2 || name.length > 80) return { ok: false, error: "Ingresá un nombre de entre 2 y 80 caracteres." };
  if (email.length > 254 || !validEmail(email)) return { ok: false, error: "Ingresá un email válido." };
  if (!includes(GAMES, game) || (game === "other" && (otherGame.length < 2 || otherGame.length > 80))) return { ok: false, error: "Elegí o ingresá un juego válido." };
  if (!plan) return { ok: false, error: "Elegí un plan." };
  if (!includes(DEVICES, device) || !includes(GOALS, goal)) return { ok: false, error: "Elegí tu equipo y objetivo." };
  if (specs.length > 500 || notes.length > 500) return { ok: false, error: "Las especificaciones y comentarios admiten hasta 500 caracteres cada uno." };
  if (input.consent !== true) return { ok: false, error: "Necesitamos tu autorización para contactarte sobre la solicitud." };
  return { ok: true, data: { name, email, game, otherGame, plan: plan.id, price: plan.price, device, goal, specs, notes } };
}
