import test from "node:test";
import assert from "node:assert/strict";
import {parseWindowsInventory,WINDOWS_INVENTORY_COMMAND} from "./local-hardware.js";
import {filteredHardwareModels} from "./hardware-options.js";
import {estimateMaximumFPS} from "./fps-estimates.js";
const sample={mango:1,os:"Windows",cpu:["AMD Ryzen 5 5600 6-Core Processor"],gpu:["NVIDIA GeForce RTX 3070"],ramBytes:16*1024**3,deviceType:1};
test("Windows inventory fills real fields and preserves model identity",()=>{
 const {values,gpus}=parseWindowsInventory(JSON.stringify(sample));
 assert.equal(values.ramSize,"16 GB");assert.equal(values.device,"PC de escritorio");assert.equal(values.gpuModel,sample.gpu[0]);assert.equal(gpus.length,1);
 assert.equal(estimateMaximumFPS(values,"fortnite"),estimateMaximumFPS({...values,cpuModel:"Ryzen 5 5600",gpuModel:"RTX 3070"},"fortnite"));
});
test("multi GPU never guesses and excludes basic software rendering",()=>{
 const {values,gpus}=parseWindowsInventory(JSON.stringify({...sample,gpu:["Microsoft Basic Display Adapter","Intel Iris Xe","NVIDIA GeForce RTX 3070","Intel Iris Xe"],deviceType:2}));
 assert.equal(values.gpuModel,undefined);assert.deepEqual(gpus,["Intel Iris Xe","NVIDIA GeForce RTX 3070"]);assert.equal(values.device,"Notebook");
});
test("missing/invalid information is not invented or imported",()=>{
 const {values}=parseWindowsInventory(JSON.stringify({...sample,cpu:[],ramBytes:"17179869184",deviceType:0,computerName:"private"}));
 assert.deepEqual(values,{os:"Windows",gpuModel:sample.gpu[0]});
 for(const raw of ["", "[]","{}",JSON.stringify({...sample,mango:2}),"x".repeat(12001)])assert.throws(()=>parseWindowsInventory(raw));
});
test("model menu contains exact models, including laptops and VRAM variants",()=>{
 assert.ok(!filteredHardwareModels("cpuModel","AMD","Ryzen 5").AMD.includes("Ryzen 5"));
 assert.ok(filteredHardwareModels("cpuModel","Intel","Core i7").Intel.includes("Core i7-13700H"));
 assert.ok(filteredHardwareModels("gpuModel","NVIDIA","RTX 40").NVIDIA.includes("RTX 4060 Ti 16GB"));
 assert.ok(!filteredHardwareModels("gpuModel","NVIDIA","RTX 40").NVIDIA.includes("GeForce RTX 40"));
});
test("the diagnostic command does not require admin, download code, or change settings",()=>{
 assert.match(WINDOWS_INVENTORY_COMMAND,/Get-CimInstance Win32_Processor/);
 assert.match(WINDOWS_INVENTORY_COMMAND,/Set-Clipboard$/);
 assert.doesNotMatch(WINDOWS_INVENTORY_COMMAND,/Invoke-WebRequest|Set-ItemProperty|Start-Process|ExecutionPolicy|SerialNumber|UserName/);
});

test("optional module count imports without requiring it or inventing values",()=>{
 assert.equal(parseWindowsInventory(JSON.stringify({...sample,ramModules:1})).values.ramModules,"1 módulo");
 assert.equal(parseWindowsInventory(JSON.stringify({...sample,ramModules:2})).values.ramModules,"2 módulos");
 assert.equal(parseWindowsInventory(JSON.stringify({...sample,ramModules:4})).values.ramModules,"3 o más módulos");
 assert.equal(parseWindowsInventory(JSON.stringify({...sample,ramModules:0})).values.ramModules,undefined);
 assert.equal(parseWindowsInventory(JSON.stringify(sample)).values.ramModules,undefined);
 assert.match(WINDOWS_INVENTORY_COMMAND,/ramModules=/);
});
