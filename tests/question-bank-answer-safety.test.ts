import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_LENGTH, paperAnswerBackup, retryPaperAnswerSave, startNewAttempt, writePaperAnswer } from "../src/components/topical/paperAnswers";

test("storage limits and write errors preserve old answers and keep unsaved answers exportable", () => {
  const key = "elevateu:qbank-answers:v2:gcse-chemistry-aqa";
  const old = Object.fromEntries(Array.from({length: 26}, (_, i) => [`gcse-chemistry-aqa-2024-existing-${i}`, {text: "a".repeat(5650), at: i}]));
  let raw = JSON.stringify(old);
  let denyWrite = false;
  const originals = ["window", "localStorage"].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
  Object.defineProperty(globalThis, "window", {configurable: true, value: new EventTarget()});
  Object.defineProperty(globalThis, "localStorage", {configurable: true, value: {
    getItem(k: string) { return k === key ? raw : null; },
    setItem(k: string, value: string) { assert.equal(k, key); if (denyWrite) throw new Error("quota"); raw = value; },
  }});
  try {
    assert.ok(raw.length < MAX_LENGTH);
    assert.equal(writePaperAnswer("try-abcd:gcse-chemistry-aqa-2024-new-attempt", {text: "b".repeat(6000)}), false);
    assert.deepEqual(JSON.parse(raw), old);
    assert.equal(JSON.parse(paperAnswerBackup()).answers["try-abcd:gcse-chemistry-aqa-2024-new-attempt"].text.length, 6000);
    denyWrite = true;
    assert.equal(writePaperAnswer("gcse-chemistry-aqa-2024-existing-0", null), false);
    assert.equal(JSON.parse(raw)["gcse-chemistry-aqa-2024-existing-0"].text.length, 5650);
    denyWrite = false;
    assert.equal(retryPaperAnswerSave(), true);
    assert.equal(JSON.parse(raw)["try-abcd:gcse-chemistry-aqa-2024-new-attempt"].text.length, 6000);
    assert.equal(JSON.parse(raw)["gcse-chemistry-aqa-2024-existing-1"].text.length, 5650);
    const history = "gcse-chemistry-aqa-2024-history";
    for (let n = 1; n <= 7; n++) {
      assert.equal(writePaperAnswer(history, {text: String(n)}), true);
      assert.equal(startNewAttempt(history, {awarded: 1, max: 2}, n), true);
    }
    assert.equal(JSON.parse(raw)[history].attempts.length, 7);
    assert.equal(JSON.parse(raw)[history].attempts.at(-1).text, "1");
  } finally {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});
