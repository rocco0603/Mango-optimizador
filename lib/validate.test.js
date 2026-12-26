import test from "node:test";
import assert from "node:assert/strict";
import { requestSchema,quoteSchema,serviceSchema } from "./validate.js";
const id="11111111-1111-4111-8111-111111111111";
const valid={name:"  Mango Test  ",email:" TEST@example.com ",games:["fortnite","minecraft"],serviceIds:[id],goal:"fps",consent:true};
test("solicitud válida sin componentes y correo normalizado",()=>{const d=requestSchema.parse(valid);assert.deepEqual(d.components,{});assert.equal(d.email,"test@example.com");});
test("rechaza datos de precio manipulados, duplicados y campos inesperados",()=>{for(const v of [{price:1},{serviceIds:[id,id]},{games:["fortnite","fortnite"]},{components:{bad:"x"}},{consent:false},{website:"robot"},{games:["invalid"]}])assert.equal(requestSchema.safeParse({...valid,...v}).success,false);});
test("otro juego requiere nombre",()=>{assert.equal(requestSchema.safeParse({...valid,games:["other"]}).success,false);assert.equal(requestSchema.safeParse({...valid,games:["other"],otherGame:"Overwatch"}).success,true);});
test("precio entero y cantidad de servicios limitados",()=>{assert.equal(serviceSchema.safeParse({name:"Test",description:"",price_ars:-1,active:true}).success,false);assert.equal(quoteSchema.safeParse({requestId:id,items:[{id,price_ars:1.25}]}).success,false);});

test("optimización general de Windows sin elegir videojuego",()=>{assert.equal(requestSchema.safeParse({...valid,games:["pc-general"],goal:"windows"}).success,true);});
test("medición opcional vinculada a un juego seleccionado",()=>{
 const data={...valid,components:{ramModules:"2",benchmarkGame:"fortnite",currentFps:"144",resolution:"1920 × 1080",graphicsQuality:"Baja"}};
 assert.equal(requestSchema.safeParse(data).success,true);
 for(const components of [{currentFps:"144"},{benchmarkGame:"other",currentFps:"144"},{benchmarkGame:"fortnite",currentFps:"0"},{benchmarkGame:"fortnite",currentFps:"2001"},{benchmarkGame:"fortnite",currentFps:"2.5"}])assert.equal(requestSchema.safeParse({...valid,components}).success,false);
});

test("soporte admite objetivo y juegos omitidos",()=>{const data={...valid,games:[],goal:""};assert.equal(requestSchema.safeParse(data).success,true);assert.equal(requestSchema.safeParse({...data,goal:undefined}).success,true);});
