import assert from "node:assert/strict";
import test from "node:test";
import { buildSavedRevision, exactBankItem, exactMistakeKey } from "../src/lib/savedRevision";
import { getQuestionBankPilot } from "../src/lib/questionBankPilot";
import { getRolloutQuestionRefs } from "../src/lib/questionBankRollout";
import { getIndexedQuestionRefs } from "../src/lib/questionBankIndexed";
import type { Mistake } from "../src/lib/studyWorkspace";

const pilot = getQuestionBankPilot("gcse", "biology", "aqa")[3];
const route = "/gcse/biology/aqa/question-bank?item=" + encodeURIComponent(pilot.id);
const mistake: Mistake = { id: "legacy-mistake", title: "Cell biology question", subject: "AQA Biology", question: pilot.ref,
  notes: "Read the graph", href: route, createdAt: 1, dueAt: 2 };

test("one exact record combines bookmark, dropped marks and duplicate legacy mistake notes", () => {
  const marked = { [pilot.id]: { awarded: 1, max: 3 } };
  const [row, ...others] = buildSavedRevision([pilot.id], marked, [mistake, { ...mistake, id: "duplicate", notes: "Check units" }], 2);
  assert.equal(others.length, 0);
  assert.equal(row.href, route);
  assert.equal(row.state, "retry");
  assert.deepEqual(row.notes, ["Read the graph", "Check units"]);
  assert.equal(row.bookmark, pilot.id);
  assert.equal(row.score?.awarded, 1);
});

test("reviewed rows are retried until their next due date", () => {
  assert.equal(buildSavedRevision([], {}, [{ ...mistake, dueAt: 9, reviewedAt: 2 }], 8)[0].state, "retried");
  assert.equal(buildSavedRevision([], {}, [{ ...mistake, dueAt: 9, reviewedAt: 2 }], 9)[0].state, "retry");
  assert.equal(buildSavedRevision([pilot.id], {}, [], 1)[0].state, "saved");
});

test("open exact routes for pilot, indexed and basic rollout bookmarks", () => {
  for (const [level, subject, board, qs] of [
    ["gcse","biology","aqa",[pilot]],
    ["a-level","biology","ocr-a",getIndexedQuestionRefs("a-level","biology","ocr-a")],
    ["gcse","biology","aqa",getRolloutQuestionRefs("gcse","biology","aqa")],
  ] as const) {
    assert.ok(qs.length);
    const q = qs.at(-1)!;
    const [row] = buildSavedRevision([q.id], {}, [], 1);
    assert.equal(row.href, `/${level}/${subject}/${board}/question-bank?item=${encodeURIComponent(q.id)}`);
    assert.equal(exactBankItem(row.href), q.id);
  }
  assert.equal(exactBankItem("https://external.invalid/question-bank?item=x"), undefined);
});

test("same exact paper question is matched, but different numbered parts and manual notes do not collapse", () => {
  const first = { paperUrl: "https://www.ocr.org.uk/doc.pdf#page=2", question: "2 (a)" };
  assert.equal(exactMistakeKey(first), exactMistakeKey({ ...first, paperUrl: "https://www.ocr.org.uk/doc.pdf#page=3", question: "2(a)" }));
  assert.notEqual(exactMistakeKey(first), exactMistakeKey({ ...first, question: "2(b)" }));
  assert.equal(exactMistakeKey({ question: "2(a)" }), undefined);
});

test("Not yet keeps the previous successful review without classing the question as retried", () => {
  const old = {...mistake, dueAt: 12, reviewedAt: 2, reviewOutcome: "not-yet" as const};
  const row = buildSavedRevision([pilot.id],{[pilot.id]:{awarded:1,max:3}},[old],8)[0];
  assert.equal(row.state,"retry");
  assert.equal(row.mistakes[0].reviewedAt,2);
  assert.equal(row.score?.awarded,1);
  assert.equal(row.bookmark,pilot.id);
  assert.deepEqual(row.notes,["Read the graph"]);
});

test("removing a retry record leaves a mark-based suggestion and its bookmark", () => {
  const scores = { [pilot.id]: { awarded: 1, max: 3 } };
  const [withRecord] = buildSavedRevision([pilot.id], scores, [mistake], 20);
  const [withoutRecord] = buildSavedRevision([pilot.id], scores, [], 20);
  assert.equal(withRecord.mistakes.length, 1);
  assert.equal(withRecord.suggestedByScore, true);
  assert.equal(withoutRecord.suggestedByScore, true);
  assert.equal(withoutRecord.mistakes.length, 0);
  assert.equal(withoutRecord.bookmark, pilot.id);
  assert.deepEqual(withoutRecord.score, scores[pilot.id]);
  assert.deepEqual(withoutRecord.notes, []);
  assert.equal(buildSavedRevision([pilot.id], {[pilot.id]: { awarded:3, max:3 }}, [], 20)[0].suggestedByScore, undefined);
});
