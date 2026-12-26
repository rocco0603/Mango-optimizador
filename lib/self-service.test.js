import test from "node:test";
import assert from "node:assert/strict";
import { buildPlan, importDiagnostic, measuredChange,customizeScript,selectedServices,automationServices } from "./self-service.js";
test("limpieza sin objetivo, medicion ni componentes",()=>{const p=buildPlan({services:["cleanup"]});assert.ok(p.some(x=>x.id==="temp"));assert.ok(!p.some(x=>x.id==="graphics"));assert.equal(p.at(-1).id,"retest");});
test("varios servicios y escritorio confirmado",()=>{const p=buildPlan({services:["gaming","stability","network"],games:["fortnite","valorant"],components:{device:"PC de escritorio",ramSize:"8 GB",storage:"HDD"}});for(const id of ["graphics","power","memory","disk","network"])assert.ok(p.some(x=>x.id===id));assert.equal(new Set(p.map(x=>x.id)).size,p.length);});
test("sin energia automatica en notebook, desconocido o Linux",()=>{for(const components of [{device:"Notebook"},{device:"PC de escritorio",os:"Linux"},{}])assert.ok(!buildPlan({services:["gaming"],components}).some(x=>x.id==="power"));});
test("solo servicios elegidos, objetivo opcional, entradas invalidas ignoradas",()=>{assert.deepEqual(buildPlan({}),[]);assert.deepEqual(selectedServices(["cleanup","cleanup","bogus"]),["cleanup"]);assert.ok(!buildPlan({services:["network"]}).some(x=>x.id==="startup"));});
test("importacion de hardware solo campos permitidos",()=>{assert.deepEqual(importDiagnostic({schema:1,cpu:" Ryzen ",gpu:"GPU",ramGB:16,device:"desktop",secret:"ignored"}),{cpuModel:"Ryzen",gpuModel:"GPU",ramSize:"16 GB",os:"",device:"PC de escritorio",storage:""});assert.throws(()=>importDiagnostic({schema:2}));});
test("archivo personalizado usa solo ids conocidos y no interpola entradas arbitrarias",()=>{assert.equal(customizeScript("# MANGO_PROFILE\nWrite-Host test",["cleanup",";bad"]),"$MangoServices = @('cleanup')\nWrite-Host test");assert.throws(()=>customizeScript("no marker",["cleanup"]));});
test("comparacion solo mediciones validas",()=>{assert.deepEqual(measuredChange("100","125"),{difference:25,percent:25});assert.equal(measuredChange("0","99"),null);});

import { INDIVIDUAL_SERVICES,estimateServices } from "./individual-services.js";
test("cada ajuste individual genera una acción, sin incluir las acciones de su categoría",()=>{
 for(const item of INDIVIDUAL_SERVICES){
  const plan=buildPlan({services:[item.id],components:{device:"PC de escritorio",os:"Windows 11"}});
  assert.equal(plan.length,3,item.id);assert.equal(plan[0].id,"baseline");assert.equal(plan[1].id,item.step||item.id);assert.equal(plan[2].id,"retest");
 }
});
test("precio provisional suma selecciones únicas e ignora desconocidas",()=>{assert.equal(estimateServices(["temp","temp","game-graphics","bogus"]),10500);assert.equal(estimateServices([]),0);});
test("automatización granular no incluye acciones no seleccionadas",()=>{
 assert.deepEqual(automationServices(["game-graphics","storage","gpu-driver"]),[]);
 assert.deepEqual(automationServices(["temp","energy","network-test"]),["cleanup","gaming"]);
 assert.equal(customizeScript("# MANGO_PROFILE",["temp"]),"$MangoServices = @('cleanup')");
 assert.throws(()=>customizeScript("# MANGO_PROFILE",["gpu-driver"]));
});
test("energía granular no ofrece automatización sin escritorio confirmado o en Linux",()=>{
 for(const components of [{device:"Notebook"},{}, {device:"PC de escritorio",os:"Linux"}])assert.ok(!buildPlan({services:["energy"],components}).some(x=>x.kind==="automatic"));
});
test("ajustes individuales combinados no duplican pasos y conservan los límites",()=>{
 const p=buildPlan({services:["temp","energy","network-test","game-graphics"],components:{device:"PC de escritorio"},goal:"latency"});
 assert.deepEqual(p.map(x=>x.id),["baseline","network","temp","graphics","power","retest"].sort((a,b)=>p.findIndex(x=>x.id===a)-p.findIndex(x=>x.id===b)));assert.equal(p[1].id,"network");
});
