import assert from "node:assert/strict";
import { test } from "node:test";
import { getIndexedQuestionRefs } from "../src/lib/questionBankIndexed";
import { byTime, byType, countTypes, isMcq, marksOf, mcqMarksFor, newMix, paperComponents, realPaper } from "../src/lib/questionBankPaper";
import { searchTerms } from "../src/lib/questionBankIndex";

const rows = getIndexedQuestionRefs("a-level", "biology", "ocr-a");

test("components carry the exam's marks and time", () => {
  const parts = paperComponents(rows);
  assert.deepEqual(parts.map(p => [p.code, p.marks, p.minutes]), [
    ["H420/01", 100, 135], ["H420/02", 100, 135], ["H420/03", 70, 90],
  ]);
});

test("the real paper is every part of that sitting, multiple choice first", () => {
  const paper = realPaper(rows, "H420/01", "June 2025");
  assert.equal(marksOf(paper), 100);
  assert.equal(paper[0].ref, "1");
  assert.ok(paper.slice(0, 15).every(isMcq));
});

test("a new mix matches the exam total, with the real paper's multiple choice", () => {
  const pool = rows.filter(q => q.paperCode === "H420/01");
  for (const seed of [1, 2, 3]) {
    const paper = newMix(pool, 100, "both", seed, mcqMarksFor(rows, "H420/01"));
    assert.equal(marksOf(paper), 100);
    assert.equal(marksOf(paper.filter(isMcq)), 15);
    assert.equal(new Set(paper.map(q => q.id)).size, paper.length);
    const firstWritten = paper.findIndex(q => !isMcq(q));
    assert.ok(paper.slice(firstWritten).every(q => !isMcq(q)));
  }
  assert.ok(newMix(pool, 30, "mcq", 4).every(isMcq));
  assert.ok(newMix(pool, 30, "written", 4).every(q => !isMcq(q)));
  assert.notDeepEqual(newMix(pool, 100, "both", 1, 15).map(q => q.id), newMix(pool, 100, "both", 2, 15).map(q => q.id));
});

test("by time fills about a mark per 1.35 minutes; by type takes the counts asked for", () => {
  assert.equal(marksOf(byTime(rows, 45, "both", 9)), 33);
  const counts = { mcq: 3, one: 2, short: 4, medium: 1, long: 2 };
  const picked = byType(rows, counts, 5);
  assert.deepEqual(countTypes(picked), counts);
});

test("quoted search phrases stay together", () => {
  assert.deepEqual(searchTerms('osmosis "active transport"'), ["osmosis", "active transport"]);
});
