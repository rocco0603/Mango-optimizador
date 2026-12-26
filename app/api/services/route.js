import { db } from "../../../lib/db.js";
import { reply,failure } from "../../../lib/http.js";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(){try{const sql=db();return reply({services:await sql`SELECT id,name,description,price_ars FROM mango_services WHERE active ORDER BY name LIMIT 100`});}catch(e){return failure(e);}}
