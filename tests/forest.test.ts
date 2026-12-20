import { test } from "node:test";
import assert from "node:assert/strict";
import { forestSummary, forestTrees, rangeStart, speciesFor, treeSize } from "../src/lib/forest";
import type { HubActivity } from "../src/lib/hubActivity";

const now = new Date(2026, 11, 17, 18).getTime();
const rows: HubActivity[] = [
  { id: "a", endedAt: now - 3600_000, seconds: 1500, kind: "focus", details: { subject: "Chemistry", activity: "Past paper" } },
  { id: "b", endedAt: now - 7200_000, seconds: 300, kind: "focus" },
  { id: "c", endedAt: now - 86_400_000 * 3, seconds: 5400, kind: "paper" },
  { id: "d", endedAt: now - 1000, seconds: 0, kind: "questions", questions: 5 },
];

test("only sessions of ten minutes or more grow trees", () => {
  const trees = forestTrees(rows, now);
  assert.deepEqual(trees.map(t => t.id), ["c", "a"]);
  assert.equal(trees[0].subject, "Past papers");
  assert.equal(trees[1].size, 2);
});

test("sizes, species and summary", () => {
  assert.deepEqual([treeSize(10), treeSize(25), treeSize(60)], [1, 2, 3]);
  assert.equal(speciesFor("Chemistry"), speciesFor("chemistry"));
  const s = forestSummary(forestTrees(rows, now));
  assert.equal(s.trees, 2);
  assert.equal(s.minutes, 115);
  assert.equal(s.subjects[0].subject, "Past papers");
});

test("ranges start at midnight, Monday and the 1st", () => {
  assert.equal(new Date(rangeStart("day", now)).getHours(), 0);
  assert.equal(new Date(rangeStart("week", now)).getDay(), 1);
  assert.equal(new Date(rangeStart("month", now)).getDate(), 1);
  assert.equal(rangeStart("all", now), 0);
});
