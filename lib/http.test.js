import { test } from "node:test";
import assert from "node:assert/strict";
import { input } from "./http.js";
const schema={safeParse:data=>({success:typeof data.name==="string",data})};
const request=(body,origin="https://mango.example",type="application/json")=>new Request("https://mango.example/api/test",{method:"POST",headers:{...(origin?{origin}:{}),"content-type":type},body});
test("same-origin JSON mutation accepted",async()=>{assert.deepEqual(await input(request('{"name":"Test"}'),schema),{name:"Test"});});
test("CSRF cross-origin or missing origin rejected",async()=>{for(const origin of ["https://evil.example",""])await assert.rejects(input(request("{}",origin),schema),{status:403});});
test("invalid type, malformed JSON, schema failures, oversized bodies",async()=>{await assert.rejects(input(request("{}",undefined,"text/plain"),schema),{status:415});await assert.rejects(input(request("{"),schema),{status:400});await assert.rejects(input(request("{}"),schema),{status:400});await assert.rejects(input(request(JSON.stringify({name:"x".repeat(25000)})),schema),{status:413});});
