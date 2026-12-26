import test from "node:test";
import assert from "node:assert/strict";
import {preliminaryAssessment} from "./diagnostic.js";
test("compara medición proporcionada con frecuencia sin estimar FPS",()=>{
 assert.deepEqual(preliminaryAssessment({currentFps:"90",monitor:"144 Hz"},"fps").comparison,{fps:90,hz:144,difference:-54});
 assert.equal(preliminaryAssessment({monitor:"144 Hz"},"fps").comparison,null);
 assert.equal(preliminaryAssessment({currentFps:"0",monitor:"144 Hz"},"fps").comparison,null);
});
test("diagnóstico general y orientaciones dependen de datos reales",()=>{
 const {comparison,tips}=preliminaryAssessment({ramModules:"1",storage:"HDD",internet:"Wi-Fi"},"latency",false);
 assert.equal(comparison,null);assert.equal(tips.length,4);
 assert.equal(tips.some(t=>t.includes("Wi-Fi")),true);
 assert.equal(preliminaryAssessment({},"windows",false).tips.length,1);
});
