import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { base32,decodeBase32,totpAt,matchingStep,newSecret,encryptionKey,encryptSecret,decryptSecret,recoveryCodes,normalizeRecovery } from "./totp.js";
test("RFC 6238 SHA1 reference vectors",()=>{
 const secret=base32(Buffer.from("12345678901234567890"));
 assert.equal(secret,"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
 for(const [seconds,expected] of [[59,"94287082"],[1111111109,"07081804"],[1111111111,"14050471"],[1234567890,"89005924"],[2000000000,"69279037"],[20000000000,"65353130"]])assert.equal(totpAt(secret,Math.floor(seconds/30),8),expected);
});
test("base32 roundtrip and six digit bounded time window",()=>{
 const bytes=randomBytes(20),secret=base32(bytes);assert.deepEqual(decodeBase32(secret),bytes);
 assert.equal(matchingStep(secret,totpAt(secret,100),3000000),100);
 assert.equal(matchingStep(secret,totpAt(secret,99),3000000),99);
 assert.equal(matchingStep(secret,"12345",3000000),null);
 assert.equal(matchingStep(secret,"nototp",3000000),null);
});
test("authenticated secret encryption binds data to the correct account",()=>{
 const key=encryptionKey(randomBytes(32).toString("base64url")),secret=newSecret();
 const a=encryptSecret(secret,key,"account-a"),b=encryptSecret(secret,key,"account-a");
 assert.notEqual(a,b);assert.equal(decryptSecret(a,key,"account-a"),secret);
 assert.throws(()=>decryptSecret(a,key,"account-b"));
 assert.throws(()=>decryptSecret(a,randomBytes(32),"account-a"));
 assert.throws(()=>encryptionKey("bad"));
});
test("recovery codes have 128 bits each and strict normalisation",()=>{
 const codes=recoveryCodes();assert.equal(codes.length,8);assert.equal(new Set(codes).size,8);
 for(const c of codes){assert.match(c,/^[0-9A-F]{8}(?:-[0-9A-F]{8}){3}$/);assert.equal(normalizeRecovery(c).length,32);}
 assert.equal(normalizeRecovery("123456"),null);
});
