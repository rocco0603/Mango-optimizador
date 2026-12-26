import { z } from "zod";
import { GAMES, GOALS } from "./catalog.js";
export const emailSchema=z.string().trim().toLowerCase().email().max(254);
export const uuidSchema=z.string().uuid();
export const tokenSchema=z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const passwordSchema=z.string().min(12).max(128);
const text=n=>z.string().trim().max(n);
const optional=n=>text(n).optional().default("");
export const componentKeys=["cpuBrand","cpuModel","gpuBrand","gpuModel","ramSize","ramType","ramSpeed","motherboard","storage","os","monitor","internet","device"];
const components=z.object(Object.fromEntries(componentKeys.map(k=>[k,text(100).optional()]))).strict();
export const requestSchema=z.object({
 name:text(80).min(2),email:emailSchema,contact:optional(120),components:components.default({}),
 serviceIds:z.array(uuidSchema).max(30).refine(a=>new Set(a).size===a.length),
 games:z.array(z.enum(GAMES.map(g=>g.id))).min(1).max(GAMES.length).refine(a=>new Set(a).size===a.length),
 otherGame:optional(80),goal:z.enum(GOALS.map(g=>g.id)),notes:optional(1000),
 consent:z.literal(true),website:z.literal("").optional()
}).strict().refine(d=>d.games.includes("other")?d.otherGame.length>=2:!d.otherGame);
export const serviceSchema=z.object({id:uuidSchema.optional(),name:text(100).min(2),description:text(1000),price_ars:z.number().int().min(0).max(100000000),active:z.boolean()}).strict();
export const quoteSchema=z.object({
 requestId:uuidSchema,items:z.array(z.object({id:uuidSchema,price_ars:z.number().int().min(0).max(100000000)}).strict()).min(1).max(30).refine(a=>new Set(a.map(i=>i.id)).size===a.length),notes:optional(1000)
}).strict();
