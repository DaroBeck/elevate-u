import assert from "node:assert/strict";
import { test } from "node:test";
import { checklistKey, checklistSnapshot, isPaperDone, paperAttemptKey, paperScoresKey, subjectPaperProgress } from "../src/lib/paperChecklist";
import { defaultFilters, filterArchive, readArchiveSelection, writeArchiveSelection } from "../src/lib/paperPractice";
import { pastPaperKey, type PastPaper } from "../src/lib/pastPapers";

const archive = "gcse/biology/aqa";
const paper: PastPaper = { title: "Paper 1: Higher", group: "Paper 1", year: 2024, session: "June 2024", code: "8461/1H" };
const other: PastPaper = { ...paper, title: "Paper 2: Higher", group: "Paper 2", year: 2021, session: "November 2021", code: "8461/2H" };
const key = pastPaperKey(paper);
function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    key: (i: number) => Array.from(data.keys())[i] ?? null,
    get length() { return data.size; },
    save: (k: string, value: unknown) => data.set(k, JSON.stringify(value)),
  };
}

test("a finished timed attempt ticks the exact paper without a score", () => {
  const storage = memory();
  storage.save(paperAttemptKey(archive, key), { endsAt: 300, finishedAt: 210, answers: "" });
  const snapshot = checklistSnapshot(storage, archive, [paper, other], {}, 220);
  assert.deepEqual([...snapshot.done], [key]);
  assert.equal(snapshot.automatic[key], 210);
});

test("expiry while away completes a running timer but not a paused or unstarted one", () => {
  const storage = memory(), otherKey = pastPaperKey(other);
  storage.save(paperAttemptKey(archive, key), { endsAt: 300, finishedAt: null, answers: "" });
  storage.save(paperAttemptKey(archive, otherKey), { endsAt: 200, finishedAt: null, pausedMs: 20000, answers: "" });
  assert.equal(checklistSnapshot(storage, archive, [paper, other], {}, 150).nextDeadline, 300);
  assert.deepEqual([...checklistSnapshot(storage, archive, [paper, other], {}, 301).done], [key]);
  const notSat = { ...paper, savedProgressKey: "not-sat" };
  assert.equal(checklistSnapshot(storage, archive, [notSat], {}, 400).done.size, 0);
});

test("unchecking overrides the old attempt and score, but a later sitting checks it again", () => {
  const storage = memory();
  storage.save(checklistKey(archive), { [key]: { automaticAt: 200, manual: { done: false, at: 220 } } });
  storage.save(paperAttemptKey(archive, key), { endsAt: 300, finishedAt: 200, answers: "" });
  assert.equal(checklistSnapshot(storage, archive, [paper], { [key]: "35" }, 240).done.size, 0);
  storage.save(paperAttemptKey(archive, key), { endsAt: 400, finishedAt: 300, answers: "" });
  assert.ok(checklistSnapshot(storage, archive, [paper], { [key]: "35" }, 310).done.has(key));
  assert.ok(isPaperDone({ manual: { done: true, at: 300 } }, 0, false));
  assert.ok(checklistSnapshot(memory(), archive, [paper], { [key]: "0" }, 300).done.has(key));
});

test("an interactive desk only completes the matching official edition", () => {
  const storage = memory(), a = "igcse/biology/cambridge";
  const deskPaper = { ...paper, questionPaper: "https://www.cambridgeinternational.org/Images/520442-june-2024-question-paper-21.pdf" };
  const separate = { ...other, questionPaper: "https://www.cambridgeinternational.org/Images/649822-june-2024-question-paper-41.pdf" };
  storage.save("elevateu:paper-checklist-desk:v1:cambridge-biology-0610-21-june-2024", { deadline: 330 });
  const snapshot = checklistSnapshot(storage, a, [deskPaper, separate], {}, 340);
  assert.deepEqual([...snapshot.done], [pastPaperKey(deskPaper)]);
  assert.equal(checklistSnapshot(storage, archive, [deskPaper], {}, 340).done.size, 0);
});

test("quick search finds papers by code and sitting without accidentally matching another paper number", () => {
  assert.deepEqual(filterArchive([paper, other], { ...defaultFilters, query: "paper 1" }), [paper]);
  assert.deepEqual(filterArchive([paper, other], { ...defaultFilters, query: "nov 2021 8461/2h" }), [other]);
  const url = writeArchiveSelection(new URL("https://example.test"), {
    legacy: false, modified: false, groupBy: "year", filters: { ...defaultFilters, query: "Paper 1" },
  });
  assert.equal(url.searchParams.get("q"), "Paper 1");
  assert.equal(readArchiveSelection(url.searchParams, [paper, other]).filters.query, "Paper 1");
  assert.equal(url.searchParams.has("done"), false);
});

test("hub progress reads completion and saved scores separately, keeping zero scores", () => {
  const storage = memory(), otherKey = pastPaperKey(other);
  storage.save(checklistKey(archive), { [key]: { manual: { done: false, at: 225 } } });
  storage.save(paperScoresKey(archive), { [key]: "0", [otherKey]: "invalid", "discard": "-5" });
  storage.save(paperAttemptKey(archive, key), { endsAt: 301, finishedAt: 220, answers: "" });
  storage.save(paperAttemptKey(archive, otherKey), { endsAt: 302, finishedAt: 222, answers: "" });
  storage.save(paperAttemptKey(archive, "old-layout") + ":layout", { endsAt: 200, finishedAt: 100, answers: "" });
  storage.save("elevateu:paper-score-labels:v1:" + archive, { [key]: { label: "June 2024 · Paper 1", max: 100, at: 230 } });
  const bySubject = subjectPaperProgress(storage, [archive, "gcse/biology/ocr-a"], 230);
  assert.deepEqual(bySubject[archive], { completed: 1, scores: [{ key, label: "June 2024 · Paper 1", max: 100, at: 230, value: "0" }] });
  assert.deepEqual(bySubject["gcse/biology/ocr-a"], { completed: 0, scores: [] });
});
test("hub progress counts expiry once and leaves paused attempts incomplete", () => {
  const storage = memory(), otherKey = pastPaperKey(other);
  storage.save(paperAttemptKey(archive, key), { endsAt: 300, finishedAt: null, answers: "" });
  storage.save(paperAttemptKey(archive, otherKey), { endsAt: 200, finishedAt: null, pausedMs: 1000, answers: "" });
  assert.equal(subjectPaperProgress(storage, [archive], 299)[archive].completed, 0);
  assert.equal(subjectPaperProgress(storage, [archive], 301)[archive].completed, 1);
  storage.save(checklistKey(archive), { [key]: { automaticAt: 300 } });
  assert.equal(subjectPaperProgress(storage, [archive], 301)[archive].completed, 1);
});

test("spoilers unlock only after a practice session finishes, not after a tick or manual score", () => {
  const storage = memory();
  storage.save(checklistKey(archive), { [key]: { manual: { at: 100, done: true } } });
  assert.ok(checklistSnapshot(storage, archive, [paper], { [key]: "65" }, 200).done.has(key));
  assert.equal(checklistSnapshot(storage, archive, [paper], { [key]: "65" }, 200).finishedSessions.size, 0);
  storage.save(paperAttemptKey(archive, key), { startedAt: 200, endsAt: null, finishedAt: 350, answers: "", mode: "open-book" });
  assert.ok(checklistSnapshot(storage, archive, [paper], {}, 400).finishedSessions.has(key));
  storage.save(checklistKey(archive), { [key]: { automaticAt: 350 } });
  storage.save(paperAttemptKey(archive, key), { startedAt: 450, endsAt: null, finishedAt: null, answers: "", mode: "open-book" });
  assert.equal(checklistSnapshot(storage, archive, [paper], {}, 500).finishedSessions.size, 0);
});
