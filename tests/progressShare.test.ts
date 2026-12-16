import assert from "node:assert/strict";
import test from "node:test";
import { decodeSnapshot, encodeSnapshot, type ProgressSnapshot } from "../src/lib/progressShare";

const snapshot: ProgressSnapshot = {
  v: 1, name: "Zoë", at: Date.UTC(2026, 11, 16), streak: 4, bestStreak: 9, weekSeconds: 5400, weekDays: 3,
  weekQuestions: 42, weekPapers: 1, studiedDays: 30,
  subjects: [{ name: "Biology", level: "GCSE", board: "AQA", path: "/gcse/biology/aqa", papers: 3,
    scores: [{ label: "June 2023 Paper 1", value: "61", max: 100 }], checklist: { confident: 5, learning: 2, practice: 1 } }],
};

test("a shared progress link round-trips, including non-ASCII names", () => {
  assert.deepEqual(decodeSnapshot(encodeSnapshot(snapshot)), snapshot);
});

test("broken or hostile links are rejected or cleaned", () => {
  assert.equal(decodeSnapshot(""), undefined);
  assert.equal(decodeSnapshot("not base64 !!"), undefined);
  assert.equal(decodeSnapshot(encodeSnapshot(snapshot).slice(0, 20)), undefined);
  const tampered = Buffer.from(JSON.stringify({ ...snapshot, streak: -5, weekDays: 99,
    subjects: [{ ...snapshot.subjects[0], path: "javascript:alert(1)", name: "x".repeat(500) }] })).toString("base64url");
  const read = decodeSnapshot(tampered)!;
  assert.equal(read.streak, 0);
  assert.equal(read.weekDays, 7);
  assert.equal(read.subjects[0].path, "");
  assert.equal(read.subjects[0].name.length, 80);
});
