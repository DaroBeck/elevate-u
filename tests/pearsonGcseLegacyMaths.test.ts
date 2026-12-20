import test from "node:test";
import assert from "node:assert/strict";
import { getExactPastPapers } from "../src/lib/paperCatalog";

test("Pearson GCSE Maths A (1MA0) June 2016 has each exact tier and component once", () => {
  const archive = getExactPastPapers("gcse","mathematics","edexcel")!;
  const sitting = archive.papers.filter(row => row.legacy && !row.modified && row.session === "June 2016" && row.code?.startsWith("1MA0/"));
  assert.equal(sitting.length, 4);
  assert.deepEqual(new Set(sitting.map(row => row.code)), new Set(["1MA0/1F","1MA0/1H","1MA0/2F","1MA0/2H"]));
  for (const row of sitting) {
    assert.equal(row.maxMarks, 100);
    assert.equal(row.durationMinutes, 105);
    assert.equal(row.variant, row.code?.endsWith("F") ? "Foundation" : "Higher");
    assert.match(row.questionPaper ?? "", /^https:\/\/qualifications\.pearson\.com\//);
    assert.ok(row.markScheme && row.examinerReport);
  }
});
test("distinct Pearson GCSE Maths B modular legacy units do not replace Maths A", () => {
  const archive = getExactPastPapers("gcse","mathematics","edexcel")!;
  const modular = archive.papers.filter(row => row.code?.startsWith("5MB"));
  assert.ok(modular.length >= 75);
  assert.ok(modular.every(row => row.legacy && row.title.includes("2MB01")));
  assert.equal(new Set(modular.map(row => `${row.session}|${row.code}`)).size,modular.length);
});
