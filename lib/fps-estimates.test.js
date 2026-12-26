import test from "node:test";
import assert from "node:assert/strict";
import {estimateMaximumFPS,fpsEstimates,FPS_REFERENCES,getFpsEstimate} from "./fps-estimates.js";
const base={cpuModel:"Ryzen 5 7600",gpuModel:"RTX 4060",ramSize:"16 GB",device:"PC de escritorio",os:"Windows"};
test("reference configuration at 1080p low yields one rounded estimate per selected game",()=>{
 assert.ok(estimateMaximumFPS(base,"fortnite")>0);
 assert.equal(estimateMaximumFPS(base,"valorant"),550);
 assert.equal(fpsEstimates(base,["fortnite","valorant","fortnite"]).length,2);
 assert.equal(Object.keys(FPS_REFERENCES).length,10);
});
test("CPU, GPU and memory change maximum FPS model monotonically",()=>{
 const fast=estimateMaximumFPS({...base,cpuModel:"Ryzen 7 9800X3D",gpuModel:"RTX 4090"},"cs2");
 assert.ok(fast>estimateMaximumFPS(base,"cs2"));
 assert.ok(estimateMaximumFPS({...base,gpuModel:"GTX 1050 Ti"},"fortnite")<estimateMaximumFPS(base,"fortnite"));
 assert.ok(estimateMaximumFPS({...base,ramSize:"8 GB"},"fortnite")<estimateMaximumFPS(base,"fortnite"));
 assert.ok(estimateMaximumFPS({...base,cpuModel:"Core i3-10100F"},"valorant")<estimateMaximumFPS(base,"valorant"));
});
test("unsupported combinations never receive invented FPS and game-specific caps apply",()=>{
 assert.equal(estimateMaximumFPS({...base,cpuModel:"Core i5"},"fortnite"),null);
 assert.equal(estimateMaximumFPS({...base,gpuModel:"RTX 9999"},"fortnite"),null);
 assert.equal(estimateMaximumFPS({...base,gpuModel:"RTX 4060 SUPER"},"fortnite"),null);
 assert.equal(estimateMaximumFPS(base,"other"),null);
 assert.equal(estimateMaximumFPS({...base,ramSize:"4 GB"},"fortnite"),null);
 assert.equal(estimateMaximumFPS({...base,os:"Linux"},"fortnite"),null);
 assert.ok(estimateMaximumFPS({...base,cpuModel:"Ryzen 7 9800X3D",gpuModel:"RTX 4090"},"apex")<=300);
});
test("GPU renderer aliases and mobile variants are recognized without using desktop scores on notebooks",()=>{
 assert.equal(estimateMaximumFPS({...base,gpuModel:"NVIDIA GeForce RTX 4060"},"fortnite"),estimateMaximumFPS(base,"fortnite"));
 const laptop=estimateMaximumFPS({...base,device:"Notebook",gpuModel:"NVIDIA GeForce RTX 3050 Laptop GPU"},"fortnite");
 assert.ok(laptop>0&&laptop<estimateMaximumFPS({...base,gpuModel:"RTX 3050"},"fortnite"));
 assert.equal(estimateMaximumFPS({...base,device:"Notebook",gpuModel:"RX 6600"},"fortnite"),null);
});

test("performance mode target follows independent comparable benchmarks",()=>{
 // Test the published reference configuration, not a customer's approximate anecdote.
 const calibrated={cpuModel:"Ryzen 5 5600",gpuModel:"RTX 5060",ramSize:"16 GB",device:"PC de escritorio",os:"Windows"};
 assert.equal(estimateMaximumFPS(calibrated,"fortnite"),Math.floor(FPS_REFERENCES.fortnite.cpu/5)*5);
 assert.equal(fpsEstimates(calibrated,["fortnite"])[0].scenario,"Modo Rendimiento · escena favorable");
 assert.ok(estimateMaximumFPS({...calibrated,gpuModel:"RTX 4090",cpuModel:"Ryzen 7 9800X3D"},"fortnite")>estimateMaximumFPS(calibrated,"fortnite"));
 assert.ok(estimateMaximumFPS({...calibrated,gpuModel:"GTX 1050 Ti"},"fortnite")<estimateMaximumFPS(calibrated,"fortnite"));
});

test("all ten supported games use the optimistic model without a general stability discount",()=>{
 for(const id of Object.keys(FPS_REFERENCES)){
  const profile=FPS_REFERENCES[id],fps=estimateMaximumFPS({...base,cpuModel:profile.cpuReference,gpuModel:profile.gpuReference||"RTX 4060"},id);
  const expected=Math.floor(Math.min(profile.gpu,profile.cpu,profile.cap??Infinity)/5)*5;
  assert.equal(fps,expected,id);
 }
});

test("unknown or contradictory hardware yields a specific reason, never a desktop fallback",()=>{
 const mobile={...base,device:"",cpuModel:"Core i7-13700H"};
 assert.equal(estimateMaximumFPS(mobile,"fortnite"),estimateMaximumFPS({...mobile,device:"Notebook"},"fortnite"));
 assert.ok(estimateMaximumFPS(mobile,"fortnite")<estimateMaximumFPS(base,"fortnite"));
 assert.equal(getFpsEstimate({...mobile,device:"PC de escritorio"},"fortnite").fps,null);
 assert.match(getFpsEstimate({...base,gpuModel:"RTX 4060 Laptop GPU"},"fortnite").reason,/notebook/);
 assert.match(getFpsEstimate({...base,ramSize:"16xyz"},"fortnite").reason,/válida/);
 assert.match(getFpsEstimate({...base,ramSize:"4 GB"},"fortnite").reason,/8 GB/);
 assert.match(getFpsEstimate({...base,os:"Linux"},"fortnite").reason,/Windows/);
 assert.match(getFpsEstimate({...base,cpuModel:"Ryzen 5 5600 G"},"fortnite").reason,/procesador/);
 assert.match(getFpsEstimate({...base,gpuModel:"RTX 4060 TI 12 GB"},"fortnite").reason,/gráfica/);
});

test("Fortnite match estimate is calibrated to the independent match reference, not a user target",()=>{
 const anchor={...base,cpuModel:"Ryzen 5 5600",gpuModel:"RTX 3060"};
 const result=getFpsEstimate(anchor,"fortnite");
 assert.equal(result.matchFps,FPS_REFERENCES.fortnite.matchReference.fps);
 assert.ok(result.matchFps<result.fps);
 const faster=getFpsEstimate({...anchor,gpuModel:"RTX 4090",cpuModel:"Ryzen 7 9800X3D"},"fortnite");
 assert.ok(faster.matchFps>result.matchFps&&faster.matchFps<=faster.fps);
 const weaker=getFpsEstimate({...anchor,ramSize:"8 GB"},"fortnite");
 assert.ok(weaker.matchFps<result.matchFps);
 assert.equal(getFpsEstimate(anchor,"valorant").matchFps,null);
 assert.equal(getFpsEstimate({...anchor,cpuModel:"Unknown"},"fortnite").matchFps,null);
 assert.equal(fpsEstimates(anchor,["fortnite"])[0].matchFps,result.matchFps);
});

test("optional memory information refines the estimate without requiring more fields",()=>{
 const pc={cpuModel:"Ryzen 5 5600",gpuModel:"RTX 4090",ramSize:"16 GB"};
 const normal=getFpsEstimate(pc,"fortnite");
 assert.ok(normal.fps>0);
 assert.equal(getFpsEstimate({...pc,ramModules:"2 módulos"},"fortnite").fps,normal.fps);
 assert.ok(getFpsEstimate({...pc,ramModules:"1 módulo"},"fortnite").fps<normal.fps);
 const laptop={...pc,cpuModel:"Core i7-13700H",device:"Notebook",gpuModel:"RTX 4060"};
 assert.equal(getFpsEstimate({...laptop,ramModules:"1 módulo"},"fortnite").fps,getFpsEstimate(laptop,"fortnite").fps);
 const gpu={...base,cpuModel:"Ryzen 7 9800X3D",gpuModel:"RTX 3050"};
 assert.equal(getFpsEstimate({...gpu,gpuMemory:"6 GB"},"fortnite").fps,null);
 const gtx={...gpu,gpuModel:"GTX 1060"};
 assert.ok(getFpsEstimate({...gtx,gpuMemory:"6 GB"},"fortnite").fps>getFpsEstimate({...gtx,gpuMemory:"3 GB"},"fortnite").fps);
 assert.equal(getFpsEstimate({...gpu,gpuMemory:"8 GB"},"fortnite").fps,getFpsEstimate({...gpu,gpuModel:"RTX 3050 8GB"},"fortnite").fps);
 assert.equal(getFpsEstimate({...gpu,gpuModel:"GTX 1650",gpuMemory:"8 GB"},"fortnite").fps,getFpsEstimate({...gpu,gpuModel:"GTX 1650"},"fortnite").fps);
});

import {CPU_RATINGS,GPU_RATINGS,MOBILE_GPU_RATINGS} from "./fpshq-ratings.js";
test("open ranking table is explicit about source variants and has finite ratings",()=>{
 assert.equal(CPU_RATINGS["Ryzen 5 5600"],5250);
 assert.equal(GPU_RATINGS["RTX 3070"],4300);
 assert.equal(MOBILE_GPU_RATINGS["RTX 3070"],3000);
 assert.equal(GPU_RATINGS["RTX 3050 6GB"],undefined);
 assert.equal(GPU_RATINGS["RX 9060 XT 8GB"],undefined);
 assert.ok(Object.values({...CPU_RATINGS,...GPU_RATINGS,...MOBILE_GPU_RATINGS}).every(x=>Number.isFinite(x)&&x>0));
 assert.equal(getFpsEstimate({...base,gpuModel:"RX 9060 XT",gpuMemory:"8 GB"},"fortnite").fps,null);
 assert.equal(getFpsEstimate({...base,gpuModel:"RTX 4060 Ti 8 GB"},"fortnite").fps,getFpsEstimate({...base,gpuModel:"RTX 4060 Ti 8GB"},"fortnite").fps);
});
