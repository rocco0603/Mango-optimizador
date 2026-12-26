import test from "node:test";
import assert from "node:assert/strict";
import {CHECK_COMMAND,parseMangoCheck} from "./mango-check.js";
const sample={mangoCheck:1,windows:"windows11",checks:{gaming:["match","match","match"],visual:["different","unknown"],energy:"notApplicable",cleanup:{status:"checked",files:23,bytes:10485760},storage:"compatible"}};
test("report displays real differences and compatible checks without claiming performance gain",()=>{
 const {windows,results}=parseMangoCheck(JSON.stringify(sample));
 assert.equal(windows,"windows11");
 const by=Object.fromEntries(results.map(x=>[x.id,x]));
 assert.equal(by.gaming.status,"match");
 assert.equal(by.visual.status,"different");
 assert.equal(by.energy.status,"notApplicable");
 assert.equal(by.cleanup.fileCount,23);assert.equal(by.cleanup.bytes,10485760);
 assert.equal(by.storage.status,"compatible");
});
test("unavailable or malformed fields are never marketed as needing optimization",()=>{
 const {results}=parseMangoCheck(JSON.stringify({mangoCheck:1,windows:"unknown",checks:{gaming:["match","match"],visual:["match","unknown"],cleanup:{status:"checked",files:999,bytes:2},energy:"bad",storage:"bad"}}));
 assert.ok(results.every(x=>x.status==="unknown"));
 for(const raw of ["", "{}", "[]",JSON.stringify({...sample,mangoCheck:2}),"x".repeat(12001)])assert.throws(()=>parseMangoCheck(raw));
});
test("unsupported operating system is not presented as eligible",()=>{
 assert.ok(parseMangoCheck(JSON.stringify({...sample,windows:"unsupported"})).results.every(x=>x.status==="notApplicable"));
});
test("no personal identifiers or file paths are returned by the parsed report",()=>{
 const result=parseMangoCheck(JSON.stringify({...sample,userName:"secret",checks:{...sample.checks,cleanup:{...sample.checks.cleanup,path:"secret"}}}));
 assert.doesNotMatch(JSON.stringify(result),/secret/);
});
test("command has no setting or file modifications, downloads or elevation",()=>{
 assert.doesNotMatch(CHECK_COMMAND,/Set-ItemProperty|New-Item|Remove-Item|Move-Item|Checkpoint-Computer|Invoke-WebRequest|Start-Process|ExecutionPolicy|\/setactive|defrag\.exe|SerialNumber|UserName/i);
 assert.match(CHECK_COMMAND,/ConvertTo-Json -Depth 5 -Compress \| Set-Clipboard/);
});