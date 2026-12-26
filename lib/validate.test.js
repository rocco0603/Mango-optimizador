import test from "node:test";
import assert from "node:assert/strict";
import { validateRequest } from "./validate.js";

const valid = {
  name: "  Rocco Test  ", email: " TEST@example.com ", game: "fortnite",
  plan: "competitive", device: "desktop", goal: "fps", consent: true
};

test("valid request, normalized email and server-side fixed price", () => {
  const result = validateRequest({ ...valid, price: 1 });
  assert.equal(result.ok, true);
  assert.equal(result.data.name, "Rocco Test");
  assert.equal(result.data.email, "test@example.com");
  assert.equal(result.data.price, 50000);
});
test("all plans use catalog pricing", () => {
  for (const [plan, expected] of [["essential", 30000], ["competitive", 50000], ["elite", 80000]]) {
    assert.equal(validateRequest({ ...valid, plan }).data.price, expected);
  }
});
test("rejects unsupported game, plan, device and goal", () => {
  for (const field of ["game", "plan", "device", "goal"]) assert.equal(validateRequest({ ...valid, [field]: "invalid" }).ok, false);
});
test("other game requires a name", () => {
  assert.equal(validateRequest({ ...valid, game: "other" }).ok, false);
  assert.equal(validateRequest({ ...valid, game: "other", otherGame: "Overwatch" }).ok, true);
});
test("rejects invalid email, consent and excessive text", () => {
  assert.equal(validateRequest({ ...valid, email: "not-email" }).ok, false);
  assert.equal(validateRequest({ ...valid, consent: false }).ok, false);
  assert.equal(validateRequest({ ...valid, notes: "a".repeat(501) }).ok, false);
  assert.equal(validateRequest(null).ok, false);
});
