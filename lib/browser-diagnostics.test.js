import test from "node:test";
import assert from "node:assert/strict";
import { gpuFromRenderer,browserSignals,browserCadence,missingHardware,fpsDiagnosis,detectionFields,mergeDetectedHardware,hardwareKeys } from "./browser-diagnostics.js";
test("GPU ANGLE recognized, software and unknown renderer rejected",()=>{
 assert.deepEqual(gpuFromRenderer("ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Direct3D11 vs_5_0 ps_5_0, D3D11)"),{gpuBrand:"NVIDIA",gpuModel:"NVIDIA GeForce RTX 4060"});
 assert.equal(gpuFromRenderer("ANGLE (Google, SwiftShader Device)"),null);
 assert.equal(gpuFromRenderer("WebGL Renderer"),null);
});
test("browser signals never represent coarse memory as installed RAM or threads as CPU model",()=>{
 const data=browserSignals({hardwareConcurrency:12,deviceMemory:8,platform:"Win32",connection:{type:"wifi"}},{width:1920,height:1080},"ANGLE (AMD, AMD Radeon RX 6600 Direct3D11, D3D11)");
 assert.equal(data.threads,12);assert.equal(data.memoryHint,8);assert.equal(data.os,"Windows (versión por confirmar)");assert.equal(data.connection,"Wi-Fi");assert.equal(data.screen,"1920 × 1080");assert.equal(data.ramSize,undefined);assert.equal(data.cpuModel,undefined);
});
test("cadence measured from actual frame intervals, not estimated game FPS",()=>{assert.equal(browserCadence(Array.from({length:30},(_,i)=>i*1000/60)),60);assert.equal(browserCadence([1,2]),null);});
test("FPS report requires CPU GPU RAM",()=>{assert.deepEqual(missingHardware({cpuModel:"No sé",gpuModel:"RTX 4060"}),["Procesador","Memoria RAM"]);assert.equal(fpsDiagnosis({cpuModel:"Ryzen 5 5600",gpuModel:"RTX 4060"}).ready,false);});
test("FPS guidance prioritizes verified hardware and selected games without invented FPS",()=>{const result=fpsDiagnosis({cpuModel:"Ryzen 5 5600",gpuModel:"Intel UHD 630",ramSize:"8 GB"},["fortnite","other"],"Mi juego");assert.equal(result.ready,true);assert.match(result.priorities[0].detail,/integrada/);assert.match(result.priorities[2].detail,/8 GB/);assert.match(result.games[0].detail,/rendimiento/);assert.equal(result.games[1].name,"Mi juego");assert.equal(result.fps,undefined);});
test("unsupported system diagnosis warns instead of giving Windows changes",()=>{assert.equal(fpsDiagnosis({cpuModel:"Ryzen",gpuModel:"RTX 4060",ramSize:"16 GB",os:"Linux"},["fortnite"]).unsupported,true);});

test("individual detection populates only its target; hints require manual completion",()=>{
 const data={gpuBrand:"NVIDIA",gpuModel:"RTX 4060",threads:12,memoryHint:8,cadence:144,os:"Windows (versión por confirmar)",connection:"Wi-Fi"};
 assert.deepEqual(detectionFields(data,"gpuModel").values,{gpuModel:"RTX 4060"});
 const all=detectionFields(data);assert.deepEqual(all.values,{gpuModel:"RTX 4060",os:"Windows"});
 assert.equal(all.statuses.ramSize.kind,"manual");assert.equal(all.statuses.monitor,undefined);
 assert.equal(detectionFields({os:"Windows 11"},"os").values.os,"Windows");
});
test("autofill preserves manual hardware values and does not mix incompatible GPU brands",()=>{
 assert.deepEqual(mergeDetectedHardware({gpuBrand:"AMD",gpuModel:"",ramSize:"32 GB"},{gpuBrand:"NVIDIA",gpuModel:"RTX 4060",os:"Windows 11"}),{gpuBrand:"AMD",gpuModel:"",ramSize:"32 GB",os:"Windows 11"});
 assert.equal(mergeDetectedHardware({gpuModel:"RX 6600"},{gpuBrand:"NVIDIA",gpuModel:"RTX 4060"}).gpuModel,"RX 6600");
});

test("only five fields are exposed to the hardware detection workflow",()=>{assert.deepEqual(hardwareKeys,["cpuModel","gpuModel","ramSize","device","os"]);assert.deepEqual(Object.keys(detectionFields({},"all").statuses),hardwareKeys);assert.deepEqual(detectionFields({cadence:240},"monitor"),{values:{},statuses:{}});});

import {hardwareModelIdentity,hardwareModelFamilies,filteredHardwareModels} from "./hardware-options.js";
test("CPU brand and family restrict the model menu independently",()=>{
 const intel=filteredHardwareModels("cpuModel","Intel");assert.deepEqual(Object.keys(intel),["Intel"]);
 const i5=filteredHardwareModels("cpuModel","Intel","Core i5").Intel;
 assert.ok(i5.includes("Core i5-12400F"));assert.ok(i5.every(model=>model.startsWith("Core i5")));assert.ok(i5.length<intel.Intel.length);
 assert.ok(hardwareModelFamilies("cpuModel","AMD").includes("Ryzen 7"));
 assert.deepEqual(hardwareModelIdentity("cpuModel","AMD Ryzen 7 7800X3D"),{brand:"AMD",family:"Ryzen 7"});
});
test("GPU filtering matches series and detected model without constraining CPU choices",()=>{
 const rtx=filteredHardwareModels("gpuModel","NVIDIA","RTX 40").NVIDIA;
 assert.ok(rtx.includes("RTX 4060"));assert.ok(!rtx.includes("RTX 3060"));
 const amd=filteredHardwareModels("gpuModel","AMD","RX 6000").AMD;
 assert.ok(amd.includes("RX 6600"));assert.ok(!amd.includes("RX 7600"));
 assert.deepEqual(hardwareModelIdentity("gpuModel","NVIDIA GeForce RTX 4060"),{brand:"NVIDIA",family:"RTX 40"});
 assert.deepEqual(Object.keys(filteredHardwareModels("cpuModel")),["Intel","AMD"]);
});
