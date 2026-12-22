import assert from "node:assert/strict";
import { test } from "node:test";
import { getPaperAnswer, hasPaperWorking, paperAnswerBackup, paperAnswerStorageKey, retryPaperAnswerSave, startNewAttempt, writePaperAnswer } from "../src/components/topical/paperAnswers";

test("storage quota errors preserve old answers and keep unsaved answers exportable only to their profile", () => {
  const owner = "user_quota";
  const other = "user_shared";
  const id = "gcse-chemistry-aqa-2024-existing";
  const next = "try-abcd:gcse-chemistry-aqa-2024-new-attempt";
  const oldKey = paperAnswerStorageKey(owner, id);
  const data = new Map<string, string>([[oldKey, JSON.stringify({text: "a".repeat(5650), at: 1})]]);
  let denyWrite = false;
  const originals = ["window", "localStorage"].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
  Object.defineProperty(globalThis, "window", {configurable: true, value: new EventTarget()});
  Object.defineProperty(globalThis, "localStorage", {configurable: true, value: {
    get length() { return data.size; },
    key(i: number) { return [...data.keys()][i] ?? null; },
    getItem(k: string) { return data.get(k) ?? null; },
    setItem(k: string, value: string) { if (denyWrite) throw new DOMException("quota", "QuotaExceededError"); data.set(k, value); },
    removeItem(k: string) { if (denyWrite) throw new DOMException("quota", "QuotaExceededError"); data.delete(k); },
  }});
  try {
    denyWrite = true;
    assert.equal(writePaperAnswer(next, {text: "b".repeat(6000), choices:[2]}, owner), false);
    assert.equal(JSON.parse(data.get(oldKey)!).text.length, 5650);
    assert.equal(getPaperAnswer(next, owner)?.text?.length, 6000);
    assert.equal(getPaperAnswer(next, other), undefined);
    assert.equal(JSON.parse(paperAnswerBackup(owner)).answers[next].text.length, 6000);
    assert.deepEqual(JSON.parse(paperAnswerBackup(other)).answers, {});
    assert.equal(writePaperAnswer(id, null, owner), false);
    assert.equal(JSON.parse(data.get(oldKey)!).text.length, 5650);
    denyWrite = false;
    assert.equal(retryPaperAnswerSave(other), true);
    assert.ok(data.has(oldKey));
    assert.equal(retryPaperAnswerSave(owner), true);
    assert.equal(data.has(oldKey), false);
    assert.deepEqual(JSON.parse(data.get(paperAnswerStorageKey(owner, next))!).choices, [2]);
    const history = "gcse-chemistry-aqa-2024-history";
    for (let n = 1; n <= 30; n++) {
      assert.equal(writePaperAnswer(history, {text: "x".repeat(6000), choices: [1]}, owner), true);
      assert.equal(startNewAttempt(history, {awarded: 1, max: 2}, n, owner), true);
    }
    assert.equal(JSON.parse(data.get(paperAnswerStorageKey(owner, history))!).attempts.length, 30);
    assert.equal(JSON.parse(data.get(paperAnswerStorageKey(owner, history))!).attempts.at(-1).text.length, 6000);
    assert.equal(getPaperAnswer(history, null), undefined);
    const working = "gcse-chemistry-aqa-2024-working";
    const stroke = {id:"stroke",kind:"line" as const,color:"#18264b",width:4,opacity:1,points:[{x:0,y:20,p:.5},{x:10,y:30,p:.5}]};
    assert.ok(writePaperAnswer(working,{workingText:"method",workingMarks:[stroke],workingGrid:true},owner));
    assert.ok(hasPaperWorking(getPaperAnswer(working,owner)));
    assert.equal(getPaperAnswer(working,other),undefined);
    assert.deepEqual(JSON.parse(paperAnswerBackup(owner)).answers[working].workingMarks,[stroke]);
    assert.ok(startNewAttempt(working,undefined,100,owner));
    assert.equal(hasPaperWorking(getPaperAnswer(working,owner)),false);
    assert.deepEqual(getPaperAnswer(working,owner)?.attempts?.[0].workingMarks,[stroke]);
    assert.equal(getPaperAnswer(working,owner)?.attempts?.[0].workingText,"method");
  } finally {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});

test("a stale tab cannot change a submitted attempt, and an unproved legacy record is not exposed", () => {
  const owner = "user_exam";
  const id = "try-submitted:gcse-chemistry-aqa-2024-q1";
  const data = new Map<string,string>([
    ["elevateu:qbank-answers:v1", JSON.stringify({ "gcse-chemistry-aqa-2024-q1": { text: "unowned", at: 1 } })],
  ]);
  const originals = ["window", "localStorage"].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
  Object.defineProperty(globalThis, "window", {configurable: true, value: new EventTarget()});
  Object.defineProperty(globalThis, "localStorage", {configurable: true, value: {
    get length() { return data.size; }, key(i: number) { return [...data.keys()][i] ?? null; },
    getItem(k: string) { return data.get(k) ?? null; }, setItem(k: string, value: string) { data.set(k, value); },
    removeItem(k: string) { data.delete(k); },
  }});
  try {
    assert.equal(getPaperAnswer("gcse-chemistry-aqa-2024-q1", owner), undefined);
    assert.ok(writePaperAnswer(id, {text: "submitted answer", choices:[1], workingText:"original method"}, owner));
    data.set("elevateu:qbank-local:v3:user_exam:practice-session:/gcse/chemistry/aqa:try-submitted", JSON.stringify({submittedAt: 100}));
    assert.equal(writePaperAnswer(id, {text: "late change", choices:[2], workingText:"late method"}, owner), false);
    assert.equal(getPaperAnswer(id, owner)?.text, "submitted answer");
    assert.equal(getPaperAnswer(id,owner)?.workingText,"original method");
    assert.deepEqual(getPaperAnswer(id, owner)?.choices, [1]);
    assert.equal(getPaperAnswer(id, "user_else"), undefined);
    assert.equal(JSON.stringify(paperAnswerBackup("user_else")).includes("submitted answer"), false);
    assert.equal(JSON.stringify(paperAnswerBackup(owner)).includes("unowned"), false);
  } finally {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});
