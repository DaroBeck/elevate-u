import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_LENGTH, paperAnswerBackup, retryPaperAnswerSave, writePaperAnswer } from "../src/components/topical/paperAnswers";

test("storage limits and write errors preserve old answers and keep unsaved answers exportable", () => {
  const key = "elevateu:qbank-answers:v1";
  const old = Object.fromEntries(Array.from({length: 26}, (_, i) => [`existing-${i}`, {text: "a".repeat(5700), at: i}]));
  let raw = JSON.stringify(old);
  let denyWrite = false;
  const originals = ["window", "localStorage"].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
  Object.defineProperty(globalThis, "window", {configurable: true, value: new EventTarget()});
  Object.defineProperty(globalThis, "localStorage", {configurable: true, value: {
    getItem(k: string) { assert.equal(k, key); return raw; },
    setItem(k: string, value: string) { assert.equal(k, key); if (denyWrite) throw new Error("quota"); raw = value; },
  }});
  try {
    assert.ok(raw.length < MAX_LENGTH);
    assert.equal(writePaperAnswer("new-attempt", {text: "b".repeat(6000)}), false);
    assert.deepEqual(JSON.parse(raw), old);
    assert.equal(JSON.parse(paperAnswerBackup()).answers["new-attempt"].text.length, 6000);
    denyWrite = true;
    assert.equal(writePaperAnswer("existing-0", null), false);
    assert.equal(JSON.parse(raw)["existing-0"].text.length, 5700);
    denyWrite = false;
    assert.equal(retryPaperAnswerSave(), true);
    assert.equal(JSON.parse(raw)["new-attempt"].text.length, 6000);
    assert.equal(JSON.parse(raw)["existing-1"].text.length, 5700);
  } finally {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});
