import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {AUTOMATED_SERVICES,selectedModules,buildOptimizationScript,quoteModules,COMPLETE_QUOTE} from "./automated-services.js";
test("only actual modules and no arbitrary script input",()=>{
 assert.equal(AUTOMATED_SERVICES.length,5);
 assert.deepEqual(selectedModules(["gaming","gaming","evil"]).map(s=>s.id),["gaming"]);
 assert.equal(buildOptimizationScript("# MANGO_PROFILE",["cleanup",";bad"]),"$MangoServices = @('cleanup')");
 assert.throws(()=>buildOptimizationScript("# MANGO_PROFILE",["bad"]));
 assert.throws(()=>buildOptimizationScript("invalid",["gaming"]));
});
test("real script requires a verified restore point before running modules",()=>{
 const source=readFileSync(new URL("../public/tools/mango-windows.ps1",import.meta.url),"utf8");
 for(const {id} of AUTOMATED_SERVICES) assert.ok(source.includes("'"+id+"'")||source.includes(id+"=@("));
 assert.ok(source.indexOf("    New-MangoCheckpoint\n")<source.indexOf("    $backup=@()"));
 assert.ok(source.includes("Get-ComputerRestorePoint"));
 assert.ok(source.includes("SendToRecycleBin"));
 assert.ok(!source.includes("Set-ExecutionPolicy"));
 assert.ok(buildOptimizationScript(source,["visual"]).includes("$MangoServices = @('visual')"));
});

test("complete pack has exactly 10% discount, no partial selection costs more, duplicates ignored",()=>{
 const ids=AUTOMATED_SERVICES.map(s=>s.id);
 assert.deepEqual(COMPLETE_QUOTE,{subtotal:50000,discount:5000,total:45000,complete:true});
 for(let mask=0;mask<(1<<ids.length)-1;mask++){
  const quote=quoteModules(ids.filter((_,i)=>mask&(1<<i)));
  assert.equal(quote.discount,0);assert.ok(quote.total<COMPLETE_QUOTE.total);
 }
 assert.deepEqual(quoteModules([ids[0],ids[0],"bad"]),quoteModules([ids[0]]));
});
test("storage uses native media-aware optimization only when selected",()=>{
 const source=readFileSync(new URL("../public/tools/mango-windows.ps1",import.meta.url),"utf8");
 assert.ok(source.includes("defrag.exe"));
 assert.ok(source.includes("/O /U"));
 assert.ok(source.includes("DriveType -ne 3"));
 assert.ok(buildOptimizationScript(source,["storage"]).includes("$MangoServices = @('storage')"));
});
