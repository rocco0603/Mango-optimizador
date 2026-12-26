import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {AUTOMATED_SERVICES,selectedModules,buildOptimizationScript} from "./automated-services.js";
test("only actual modules and no arbitrary script input",()=>{
 assert.equal(AUTOMATED_SERVICES.length,4);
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
