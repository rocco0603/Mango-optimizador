import test from "node:test";
import assert from "node:assert/strict";
import {parseCapture,compareCaptures,benchmarkConclusion,benchmarkReport} from "./frame-benchmark.js";
const csv=(ms=5,count=12000,app="game.exe",header="MsBetweenPresents")=>"Application,ProcessID,SwapChainAddress,"+header+"\n"+Array.from({length:count},()=>'"'+app+'",123,0xAAA,'+ms).join("\n");
const sample=(ms=5,count=12000,app="game.exe",header="MsBetweenPresents")=>parseCapture(csv(ms,count,app,header)).streams[0];
test("constant 5ms equals 200 FPS and 60 seconds",()=>{const r=sample();assert.equal(r.average,200);assert.equal(r.low,200);assert.equal(r.seconds,60);});
test("uses inverse mean duration, not arithmetic average of instantaneous FPS",()=>{const s=parseCapture("Application,ProcessID,SwapChainAddress,FrameTime\n"+Array.from({length:100},(_,i)=>"game.exe,1,0x1,"+(i%2?10:5)).join("\n")).streams[0];assert.equal(s.average,1000/7.5);assert.equal(s.low,100);assert.equal(s.metric,"cpu");});
test("keeps genuine slow frames and counts invalid values",()=>{const r=parseCapture(csv(5,100)+"\ngame.exe,123,0xAAA,2000\ngame.exe,123,0xAAA,NA").streams[0];assert.equal(r.invalid,1);assert.ok(r.low<2);});
test("multiple process and swapchain groups remain separate, including quoted commas",()=>{const r=parseCapture(csv(5,100,"game,one.exe")+"\n"+Array.from({length:100},()=>"other.exe,2,0xBBB,20").join("\n"));assert.equal(r.streams.length,2);assert.equal(r.streams[0].application,"game,one.exe");});
test("unknown headers, malformed rows, and time timestamps are rejected",()=>{assert.throws(()=>parseCapture("Application,ProcessID,SwapChainAddress,TimeInMs\ngame,1,x,100"));assert.throws(()=>parseCapture(csv()+"\nbad,row"));assert.throws(()=>parseCapture(csv()+"\n\"unterminated"));});
test("compares medians of three runs and flags overlapping ranges",()=>{const a=[sample(5),sample(5),sample(5)],b=[sample(4.5,13333),sample(4.5,13333),sample(4.5,13333)];const c=compareCaptures(a,b,true);assert.ok(Math.abs(c.deltaAverage-11.1111)<.001);assert.equal(c.overlap,false);assert.equal(compareCaptures(a,a,true).overlap,true);});
test("unmatched setup, insufficient repetitions, different applications and duration rejected",()=>{const a=[sample(),sample(),sample()];assert.ok(compareCaptures(a,a,false).error);assert.ok(compareCaptures(a.slice(0,2),a,true).error);assert.ok(compareCaptures(a,[...a.slice(0,2),sample(5,12000,"other.exe")],true).error);assert.ok(compareCaptures(a,[...a.slice(0,2),sample(5,20000)],true).error);assert.ok(compareCaptures(a,[...a.slice(0,2),sample(5,12000,"game.exe","FrameTime")],true).error);});

test("duplicate file fingerprints across before and after are rejected",()=>{const r=sample(),a=[{...r,fingerprint:"a"},{...r,fingerprint:"b"},{...r,fingerprint:"c"}],b=[{...r,fingerprint:"d"},{...r,fingerprint:"e"},{...r,fingerprint:"a"}];assert.match(compareCaptures(a,b,true).error,/duplicadas/);});

test("report includes both outcomes, ranges and caveats and excludes private paths",()=>{
 const a=[sample(5,12000,"C:/Users/PrivateName/game.exe"),sample(5,12000,"C:/Users/PrivateName/game.exe"),sample(5,12000,"C:/Users/PrivateName/game.exe")];
 const b=[sample(6,10000,"C:/Users/PrivateName/game.exe"),sample(6,10000,"C:/Users/PrivateName/game.exe"),sample(6,10000,"C:/Users/PrivateName/game.exe")];
 const r=compareCaptures(a,b,true),report=benchmarkReport(r);
 assert.match(benchmarkConclusion(r),/debajo/);
 assert.match(report,/Rango FPS medios antes/);
 assert.match(report,/no verifica el origen/);
 assert.match(report,/game\.exe/);
 assert.doesNotMatch(report,/PrivateName|C:\//);
 assert.match(benchmarkConclusion(compareCaptures(b,a,true)),/superaron/);
 assert.match(benchmarkConclusion(compareCaptures(a,a,true)),/solapan/);
 assert.throws(()=>benchmarkReport({error:"incompleto"}));
});
