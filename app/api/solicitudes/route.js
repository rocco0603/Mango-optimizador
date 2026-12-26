import { neon } from "@neondatabase/serverless";
import { validateRequest } from "../../../lib/validate.js";

export const runtime = "nodejs";

const reply = (body, status) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.startsWith("application/json")) return reply({ error: "Formato no válido." }, 415);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return reply({ error: "Origen no autorizado." }, 403);
  let input;
  try {
    const raw = await request.text();
    if (raw.length > 12000) return reply({ error: "Solicitud demasiado grande." }, 413);
    input = JSON.parse(raw);
  } catch {
    return reply({ error: "No pudimos leer la solicitud." }, 400);
  }
  if (input && typeof input === "object" && input.website) return reply({ error: "Solicitud no válida." }, 400);
  const validated = validateRequest(input);
  if (!validated.ok) return reply({ error: validated.error }, 400);
  if (!process.env.DATABASE_URL) return reply({ error: "Todavía no estamos recibiendo solicitudes en este entorno. Intentá más tarde." }, 503);
  const d = validated.data;
  try {
    const sql = neon(process.env.DATABASE_URL);
    // Prevent rapid repeated submissions for the same email. Separate queries are executed
    // inside one transaction; a lock serializes attempts for the normalized email.
    const [, , rows] = await sql.transaction([
      sql`SET LOCAL statement_timeout = '5s'`,
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${d.email}, 0))`,
      sql`
        INSERT INTO optimization_requests (name, email, game_id, other_game, plan_id, price_ars, device, goal, specs, notes, consent_at)
        SELECT ${d.name}, ${d.email}, ${d.game}, ${d.otherGame || null}, ${d.plan}, ${d.price}, ${d.device}, ${d.goal}, ${d.specs || null}, ${d.notes || null}, now()
        WHERE NOT EXISTS (
          SELECT 1 FROM optimization_requests
          WHERE email = ${d.email} AND created_at >= now() - interval '2 minutes'
        )
        RETURNING request_code
      `
    ]);
    if (!rows.length) return reply({ error: "Ya enviaste una solicitud recientemente. Esperá dos minutos antes de volver a intentar." }, 429);
    return reply({ ok: true, code: rows[0].request_code }, 201);
  } catch (error) {
    console.error("Error al guardar solicitud:", error?.code || error?.name || "unknown");
    return reply({ error: "No pudimos guardar tu solicitud. Intentá nuevamente en unos minutos." }, 500);
  }
}
