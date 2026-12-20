import assert from "node:assert/strict";
import { test } from "node:test";
import { getIndexedQuestionRefs } from "../src/lib/questionBankIndexed";
import { bankQuestionStyles, filterBankQuestionRefs } from "../src/lib/questionBankIndex";
import { boxesForChoices, objectiveBoxMode, paperChoices } from "../src/components/topical/paperAnswers";

const aqa = getIndexedQuestionRefs("gcse", "chemistry", "aqa");
const filters = {
  topicIds: new Set<string>(), tier: "all", paper: "all", sitting: "all", era: "current", formats: [], skills: [],
  skillMode: "include", bands: [], search: "", sort: "newest",
};

test("questions on both tiers' papers are paired one to one, in the same sitting", () => {
  const twins = aqa.filter(q => q.twin);
  assert.ok(twins.length > 100, `only ${twins.length} paired`);
  const byId = new Map(aqa.map(q => [q.id, q]));
  for (const q of twins) {
    const other = byId.get(q.twin!.id)!;
    assert.equal(other.twin?.id, q.id);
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
  assert.deepEqual(paperChoices(options, { boxes: { "2": "✓" }, at: 0 }), [3]);
  assert.deepEqual(boxesForChoices(options, [2]), { "1": "✓" });
  const letter = { objective: key, boxes: [box] };
  assert.equal(objectiveBoxMode(letter), "letter");
  assert.deepEqual(paperChoices(letter, { boxes: { "0": "c" }, at: 0 }), [3]);
  assert.equal(objectiveBoxMode({ objective: key, boxes: [box, box] }), undefined);
  assert.equal(objectiveBoxMode({ boxes: [box, box, box] }), undefined);
  // Most auto-checked multiple-choice questions can be answered on the paper.
  const edexcel = getIndexedQuestionRefs("gcse", "chemistry", "edexcel").filter(q => q.objective);
  assert.ok(edexcel.filter(q => objectiveBoxMode(q)).length / edexcel.length > .8);
});
