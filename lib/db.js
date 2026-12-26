import { neon } from "@neondatabase/serverless";
import { tokenHash } from "./domain.js";
export function db(){if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL not configured");return neon(process.env.DATABASE_URL);}
export async function rateLimit(sql,key,max,seconds){
 const bucket=tokenHash(key),window=Math.floor(Date.now()/1000/seconds);
 const [row]=await sql`INSERT INTO mango_rate_limits(bucket,window_start) VALUES (${bucket},${window}) ON CONFLICT(bucket,window_start) DO UPDATE SET hits=mango_rate_limits.hits+1 RETURNING hits`;
 return row.hits<=max;
}
