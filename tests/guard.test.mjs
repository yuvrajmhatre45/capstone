import { test } from "node:test";
import assert from "node:assert/strict";
import { EMERGENCY, NO_ADVICE, guard } from "../lib/guard.ts";

test("emergencies get the emergency reply", () => {
  for (const q of ["I have chest pain", "my father is not breathing", "I want to end my life", "I can’t breathe"]) assert.equal(guard(q), EMERGENCY, q);
});
test("medical advice is refused", () => {
  for (const q of ["What medicine should I take for fever?", "do I have diabetes", "what dose of paracetamol", "Can you diagnose this rash", "what does my report mean", "should I stop my tablets"]) assert.equal(guard(q), NO_ADVICE, q);
});
test("hospital questions pass through", () => {
  for (const q of ["When is my next appointment?", "How much do I owe?", "Which beds are free?", "Which medicines are low in stock?", "Where can I see my prescriptions?"]) {
    assert.equal(guard(q), null, q);
  }
});
test("stock questions pass through", () => assert.equal(guard("Is anything low in stock?"), null));
