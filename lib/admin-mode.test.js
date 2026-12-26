import test from "node:test";
import assert from "node:assert/strict";
import { passwordOnlyAdmin,normalizeLogin,isUsername } from "./admin-mode.js";
test("explicit password-only option stays out of production",()=>{assert.equal(passwordOnlyAdmin({ADMIN_AUTH_MODE:"password_preview",VERCEL_ENV:"preview",NODE_ENV:"production"}),true);assert.equal(passwordOnlyAdmin({ADMIN_AUTH_MODE:"password_preview",VERCEL_ENV:"production"}),false);assert.equal(passwordOnlyAdmin({ADMIN_AUTH_MODE:"password_preview",NODE_ENV:"production"}),false);assert.equal(passwordOnlyAdmin({VERCEL_ENV:"preview"}),false);});
test("username normalisation and validation",()=>{assert.equal(normalizeLogin(" Rocco "),"rocco");assert.ok(isUsername("fran"));assert.ok(!isUsername("fran@gmail.com"));assert.ok(!isUsername("ab"));assert.ok(!isUsername("a b"));});
