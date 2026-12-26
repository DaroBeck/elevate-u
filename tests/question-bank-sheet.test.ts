import assert from "node:assert/strict";
import { test } from "node:test";
import { findTierTwins, getIndexedQuestionRefs } from "../src/lib/questionBankIndexed";
import { bankQuestionStyles, filterBankQuestionRefs } from "../src/lib/questionBankIndex";
import { boxesForChoices, objectiveBoxMode, paperChoices } from "../src/components/topical/paperAnswers";

const aqa = getIndexedQuestionRefs("gcse", "chemistry", "aqa");
const filters = {
  topicIds: new Set<string>(), tier: "all", paper: "all", sitting: "all", era: "current", formats: [], skills: [],
  skillMode: "include", bands: [], search: "", sort: "newest",
};

test("questions on both tiers' papers are paired one to one, in the same sitting", () => {
  const twins = aqa.filter(q => q.twin);
  assert.ok(twins.length > 0, `only ${twins.length} paired`);
  const byId = new Map(aqa.map(q => [q.id, q]));
  for (const q of twins) {
    const other = byId.get(q.twin!.id)!;
    assert.equal(other.twin?.id, q.id);
    assert.equal(q.twin?.questionPdf, other.questionPdf);
    assert.equal(other.paperLabel, q.paperLabel);
    assert.equal(other.sitting, q.sitting);
    assert.notEqual(other.tier, q.tier);
    assert.equal(other.marks, q.marks);
  }
});

test("hiding repeats lists each shared question once, and only with both tiers shown", () => {
  const all = filterBankQuestionRefs(aqa, undefined, filters);
  const once = filterBankQuestionRefs(aqa, undefined, { ...filters, hideRepeats: true });
  assert.equal(all.length - once.length, aqa.filter(q => q.twin && q.tier === "foundation").length);
  const foundation = filterBankQuestionRefs(aqa, undefined, { ...filters, tier: "foundation", hideRepeats: true });
  assert.equal(foundation.length, aqa.filter(q => q.tier === "foundation").length);
});

test("long written answers count as the extended writing style", () => {
  assert.deepEqual(bankQuestionStyles({ skills: ["practical"], format: "extended-response" }), ["practical", "extended"]);
  const only = filterBankQuestionRefs(aqa, undefined, { ...filters, skillRules: { extended: "only" } });
  assert.ok(only.length > 0 && only.every(q => q.format === "extended-response"));
});

test("printed answer boxes are placed inside their crop", () => {
  const boxed = aqa.filter(q => q.boxes?.length);
  assert.ok(boxed.length > 100);
  for (const q of boxed) for (const b of q.boxes!) {
    assert.ok(q.images!.question.some(img => img[0] === b.image));
    assert.ok(b.left >= 0 && b.top >= 0 && b.left + b.width <= 1.001 && b.top + b.height <= 1.001);
  }
});

test("a multiple-choice key lines up with option boxes or a single answer box", () => {
  const key = { optionCount: 4, answers: [3], letters: true };
  const box = { image: "x", left: .1, top: .1, width: .05, height: .05 };
  const options = { objective: key, boxes: [box, box, box, box] };
  assert.equal(objectiveBoxMode(options), "options");
  assert.deepEqual(paperChoices(options, { boxes: { "2": "✓" } }), [3]);
  assert.deepEqual(boxesForChoices(options, [2]), { "1": "✓" });
  const letter = { objective: key, boxes: [box] };
  assert.equal(objectiveBoxMode(letter), "letter");
  assert.deepEqual(paperChoices(letter, { boxes: { "0": "c" } }), [3]);
  assert.equal(objectiveBoxMode({ objective: key, boxes: [box, box] }), undefined);
  assert.equal(objectiveBoxMode({ boxes: [box, box, box] }), undefined);
  // Most auto-checked multiple-choice questions can be answered on the paper.
  const edexcel = getIndexedQuestionRefs("gcse", "chemistry", "edexcel").filter(q => q.objective);
  assert.ok(edexcel.filter(q => objectiveBoxMode(q)).length / edexcel.length > .8);
});

test("starting again keeps the last answer, with its mark, as a previous attempt", async () => {
  const store = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: { get length() { return store.size; }, key: (i: number) => [...store.keys()][i] ?? null, getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
    window: { dispatchEvent: () => true, addEventListener: () => {}, removeEventListener: () => {} },
  });
  const { answerShard, paperAnswerStorageKey, removeAttempt, startNewAttempt, writePaperAnswer } = await import("../src/components/topical/paperAnswers");
  const { fingerprint } = await import("../src/lib/accountSync");
  const id = "gcse-chemistry-aqa-2025-june-2025-8462-1f-01-1";
  const owner = "user_sheet_test";
  assert.equal(answerShard(id), "gcse-chemistry-aqa");
  // Verified unchanged legacy values can migrate into their owner's private key.
  const legacy = JSON.stringify({ [id]: { text: "zinc bromide", at: 1 } });
  store.set("elevateu:qbank-answers:v1", legacy);
  store.set("elevateu-account-sync", JSON.stringify({ account: owner, synced: { "elevateu:qbank-answers:v1": { h: fingerprint(legacy), t: 1 } } }));
  assert.ok(writePaperAnswer(id, { boxes: { "0": "✓" } }, owner));
  assert.equal(store.get("elevateu:qbank-answers:v1"), legacy); // retained, never overwritten
  assert.ok(startNewAttempt(id, { awarded: 1, max: 1 }, 1000, owner));
  const key = paperAnswerStorageKey(owner, id);
  let saved = JSON.parse(store.get(key)!);
  assert.equal(saved.text, undefined);
  assert.deepEqual(saved.attempts, [{ at: 1000, text: "zinc bromide", boxes: { "0": "✓" }, score: { awarded: 1, max: 1 } }]);
  writePaperAnswer(id, { text: "zinc chloride" }, owner);
  startNewAttempt(id, { awarded: 0, max: 1 }, 2000, owner);
  saved = JSON.parse(store.get(key)!);
  assert.deepEqual(saved.attempts.map((a: { at: number }) => a.at), [2000, 1000]);
  removeAttempt(id, 1000, owner);
  saved = JSON.parse(store.get(key)!);
  assert.deepEqual(saved.attempts.map((a: { at: number }) => a.at), [2000]);
});

test("tier repeats keep context and ambiguous matches visible", () => {
  const paper = { year: 2025, sitting: "June 2025", label: "Paper 1", code: "1F", qp: "f.pdf", ms: "f-ms.pdf", title: "Paper 1" };
  const papers = [{ ...paper, tier: "foundation" }, { ...paper, tier: "higher", code: "1H" }];
  const left: Parameters<typeof findTierTwins>[1][number] = {
    p: 0, ref: "1", m: 1, f: "structured", d: "easy", c: [],
    t: "Explain how the oxide coating protects aluminium from corrosion.",
    q: [["f", 987, 127]], ms: [["scheme-f", 1096, 229]],
  };
  const right = { ...left, p: 1, ref: "5" };
  assert.deepEqual(findTierTwins(papers, [left, right]), [[0, 1]]);
  for (const patch of [
    { t: "Compare the two elements shown in Figure 1 and explain the difference." },
    { st: [["large-stem", 987, 360]] as typeof left.q },
    { q: [["large-graph", 987, 430]] as typeof left.q },
  ]) assert.deepEqual(findTierTwins(papers, [{ ...left, ...patch }, { ...right, ...patch }]), []);
  assert.deepEqual(findTierTwins(papers, [left, right, { ...left, ref: "9" }]), []);
  assert.deepEqual(findTierTwins([papers[0], { ...papers[1], label: "Paper 2" }], [left, right]), []);
});

test("a Foundation question stays visible if its Higher copy does not match a filter", () => {
  const foundation = aqa.find(q => q.tier === "foundation" && q.twin)!;
  const higher = aqa.find(q => q.id === foundation.twin!.id)!;
  const rows = [{ ...foundation, skills: ["calculation"] }, { ...higher, skills: [] }];
  assert.deepEqual(filterBankQuestionRefs(rows, undefined, {
    ...filters, hideRepeats: true, skills: ["calculation"],
  }).map(q => q.id), [foundation.id]);
});
