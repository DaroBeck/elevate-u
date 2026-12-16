import assert from "node:assert/strict";
import test from "node:test";
import { checklistSnapshot, paperAttemptKey, paperScoresKey } from "../src/lib/paperChecklist";
import { isSpoilerDocument } from "../src/lib/paperPractice";
import { pastPaperKey, type PastPaper } from "../src/lib/pastPapers";
import { comparablePaperScores, readPaperScoreHistory, recordPaperScore, removeLatestPaperScore } from "../src/lib/paperScoreHistory";
function memory() {
  const rows = new Map<string, string>();
  return { getItem: (k: string) => rows.get(k) ?? null, setItem: (k: string, v: string) => void rows.set(k, v), removeItem: (k: string) => void rows.delete(k) };
}
const archive = "a-level/chemistry/edexcel";
const paper: PastPaper = { title: "Paper 1", group: "Paper 1", session: "June 2025", year: 2025, code: "9CH0/1" };
const key = pastPaperKey(paper);
test("legacy scores convert seamlessly; a later attempt can have the same mark", () => {
  const store = memory();
  store.setItem(paperScoresKey(archive), JSON.stringify({ [key]: "55", other: "9" }));
  recordPaperScore(store, archive, key, "55", "untimed", "second", 1000);
  recordPaperScore(store, archive, key, "62", "open-book", "third", 2000);
  const attempts = readPaperScoreHistory(store, archive)[key];
  assert.deepEqual(attempts.map(row => [row.value, row.mode]), [["55", undefined], ["55", "untimed"], ["62", "open-book"]]);
  assert.deepEqual(JSON.parse(store.getItem(paperScoresKey(archive))!), { [key]: "62", other: "9" });
  recordPaperScore(store, archive, key, "63", "open-book", "third", 3000);
  assert.equal(readPaperScoreHistory(store, archive)[key].length, 3);
  assert.equal(removeLatestPaperScore(store, archive, key).latest, "55");
  assert.equal(JSON.parse(store.getItem(paperScoresKey(archive))!)[key], "55");
});
test("first attempt is kept when the local history reaches its cap", () => {
  const store = memory();
  for (let i = 0; i < 43; i++) recordPaperScore(store, archive, key, String(i), "timed", String(i), i + 1);
  const attempts = readPaperScoreHistory(store, archive)[key];
  assert.equal(attempts.length, 40);
  assert.equal(attempts[0].value, "0");
  assert.equal(attempts.at(-1)?.value, "42");
});
test("a finished untimed attempt is checklist completion evidence", () => {
  const store = memory();
  store.setItem(paperAttemptKey(archive, key), JSON.stringify({ endsAt: null, finishedAt: 1500, answers: "", mode: "untimed" }));
  assert.ok(checklistSnapshot(store, archive, [paper], {}, 2000).done.has(key));
});
test("spoiler document filtering preserves answer booklets and formula sheets", () => {
  for (const title of ["Mark scheme", "Markscheme", "Worked solutions", "Answers", "Examiner’s report", "Scoring guide"]) assert.ok(isSpoilerDocument(title), title);
  for (const title of ["Formula sheet", "Answer booklet", "Answer sheet", "Source insert"]) assert.equal(isSpoilerDocument(title), false, title);
});

test("score comparisons are like-for-like, never against open-book or unlabelled scores", () => {
  const store = memory();
  store.setItem(paperScoresKey(archive), JSON.stringify({ [key]: "40" }));
  recordPaperScore(store, archive, key, "52", "timed", "t1", 1);
  recordPaperScore(store, archive, key, "89", "open-book", "o1", 2);
  recordPaperScore(store, archive, key, "57.5", "timed", "t2", 3);
  recordPaperScore(store, archive, key, "70", "untimed", "u1", 4);
  const result = comparablePaperScores(readPaperScoreHistory(store, archive)[key]);
  assert.deepEqual(result.map(c => [c.mode, c.first.value, c.latest.value, c.change]), [["timed", "52", "57.5", 5.5]]);
});

test("report forms cannot reveal spoiler links in a protected sitting", async () => {
  const { paperDocuments } = await import("../src/lib/resourceInbox");
  const docs = paperDocuments({ ...paper, questionPaper: "/qp", markScheme: "/ms", examinerReport: "/er", extras: [
    { label: "Scoring guidelines", url: "/sg" }, { label: "Data booklet", url: "/db" },
  ] }, true);
  assert.deepEqual(docs.map(d => d.field), ["questionPaper", "extra-1"]);
});
