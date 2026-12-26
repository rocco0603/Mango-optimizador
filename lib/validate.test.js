import test from "node:test";
import assert from "node:assert/strict";
import { requestSchema,quoteSchema,serviceSchema } from "./validate.js";
const id="11111111-1111-4111-8111-111111111111";
const valid={name:"  Mango Test  ",email:" TEST@example.com ",games:["fortnite","minecraft"],serviceIds:[id],goal:"fps",consent:true};
test("solicitud válida sin componentes y correo normalizado",()=>{const d=requestSchema.parse(valid);assert.deepEqual(d.components,{});assert.equal(d.email,"test@example.com");});
test("rechaza datos de precio manipulados, duplicados y campos inesperados",()=>{for(const v of [{price:1},{serviceIds:[id,id]},{games:["fortnite","fortnite"]},{components:{bad:"x"}},{consent:false},{website:"robot"},{games:["invalid"]}])assert.equal(requestSchema.safeParse({...valid,...v}).success,false);});
test("otro juego requiere nombre",()=>{assert.equal(requestSchema.safeParse({...valid,games:["other"]}).success,false);assert.equal(requestSchema.safeParse({...valid,games:["other"],otherGame:"Overwatch"}).success,true);});
test("precio entero y cantidad de servicios limitados",()=>{assert.equal(serviceSchema.safeParse({name:"Test",description:"",price_ars:-1,active:true}).success,false);assert.equal(quoteSchema.safeParse({requestId:id,items:[{id,price_ars:1.25}]}).success,false);});
