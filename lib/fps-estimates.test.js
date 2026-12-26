import test from "node:test";
import assert from "node:assert/strict";
import {estimateMaximumFPS,fpsEstimates,FPS_REFERENCES} from "./fps-estimates.js";
const base={cpuModel:"Ryzen 5 7600",gpuModel:"RTX 4060",ramSize:"16 GB",device:"PC de escritorio",os:"Windows"};
test("reference configuration at 1080p low yields one rounded estimate per selected game",()=>{
 assert.equal(estimateMaximumFPS(base,"fortnite"),245);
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
 assert.equal(estimateMaximumFPS({...base,gpuModel:"NVIDIA GeForce RTX 4060"},"fortnite"),245);
 const laptop=estimateMaximumFPS({...base,device:"Notebook",gpuModel:"NVIDIA GeForce RTX 4060 Laptop GPU"},"fortnite");
 assert.ok(laptop>0&&laptop<245);
 assert.equal(estimateMaximumFPS({...base,device:"Notebook",gpuModel:"RX 6600"},"fortnite"),null);
});

test("creative performance mode sets an optimistic target between reported stable and peak FPS",()=>{
 const calibrated={cpuModel:"Ryzen 5 5600",gpuModel:"RTX 3070",ramSize:"16 GB",device:"PC de escritorio",os:"Windows"};
 assert.equal(estimateMaximumFPS(calibrated,"fortnite"),280);
 assert.equal(fpsEstimates(calibrated,["fortnite"])[0].scenario,"Creativo · modo Rendimiento");
 assert.ok(estimateMaximumFPS({...calibrated,gpuModel:"RTX 4090",cpuModel:"Ryzen 7 9800X3D"},"fortnite")>280);
 assert.ok(estimateMaximumFPS({...calibrated,gpuModel:"GTX 1050 Ti"},"fortnite")<280);
});

test("all ten supported games use the optimistic model without a general stability discount",()=>{
 const expected={fortnite:245,valorant:550,cs2:390,warzone:160,minecraft:300,"rocket-league":365,"gta-v":135,apex:185,league:430,fc:135};
 for(const [id,fps] of Object.entries(expected))assert.equal(estimateMaximumFPS(base,id),fps,id);
});
