import test from "node:test";
import assert from "node:assert/strict";
import { buildPlan,importDiagnostic,measuredChange } from "./self-service.js";
test("plan adapts to game, goal and desktop",()=>{const p=buildPlan({game:"fortnite",goal:"fps",device:"desktop",ram:"8",storage:"HDD"});assert.ok(p.some(x=>x.id==="power"));assert.ok(p.some(x=>x.id==="memory"));assert.ok(p.some(x=>x.id==="disk"));assert.equal(p[0].id,"baseline");assert.equal(p.at(-1).id,"retest");});
test("no power optimization for laptops or non-Windows",()=>{for(const i of [{device:"laptop"},{device:"desktop",os:"Linux"},{device:""}])assert.ok(!buildPlan({game:"fortnite",goal:"fps",...i}).some(x=>x.kind==="automatic"));});
test("PC general and latency plans differ",()=>{assert.ok(!buildPlan({game:"pc-general",goal:"windows"}).some(x=>x.id==="graphics"));assert.ok(buildPlan({game:"valorant",goal:"latency",internet:"Wi-Fi"}).some(x=>x.id==="network"));});
test("diagnostic imports only allowed fields",()=>{assert.deepEqual(importDiagnostic({schema:1,cpu:" Ryzen ",gpu:"GPU",ramGB:16,device:"desktop",secret:"ignored"}),{cpu:"Ryzen",gpu:"GPU",ram:"16",os:"",device:"desktop",storage:""});assert.throws(()=>importDiagnostic({schema:2}));});
test("measured FPS improvement only from valid input",()=>{assert.deepEqual(measuredChange("100","125"),{difference:25,percent:25});assert.equal(measuredChange("0","99"),null);assert.equal(measuredChange("","100"),null);});
