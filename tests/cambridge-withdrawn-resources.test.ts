import assert from "node:assert/strict";
import { test } from "node:test";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("Cambridge withdrawn materials stay on exact qualification codes", () => {
  const get = (subject: string) => getArchiveResourceEntry("cambridge-international", subject)!;
  const marine = get("o-level-marine-science");
  assert.equal(marine.code, "5180");
  assert.equal(marine.record.date, "November 2023");
  assert.ok(marine.resources.some(row => /5180\/02/.test(row.label) && isArchiveQuestionPaper(row)));
  const first = get("igcse-first-language-dutch");
  const foreign = get("igcse-dutch-foreign-language");
  assert.equal(first.code, "0503");
  assert.equal(foreign.code, "0515");
  assert.ok(first.resources.every(row => !/\b0515\b/.test(row.label)));
  assert.ok(foreign.resources.every(row => !/\b0503\b/.test(row.label)));
  assert.equal(getArchiveResourceEntry("cambridge-international", "international-as-level-urdu-language"), null);
});

test("Pre-U mathematics separates the actual sitting from specimen materials", () => {
  const maths = getArchiveResourceEntry("pre-u", "mathematics")!;
  assert.ok(maths.resources.some(r => /question paper.*9794\/03/.test(r.label) && r.href.includes("june-2022")));
  assert.ok(maths.resources.some(r => /specimen question paper.*9794\/02/.test(r.label) && isArchiveQuestionPaper(r)));
  assert.ok(maths.resources.some(r => /specimen mark scheme.*9794\/02/.test(r.label) && !isArchiveQuestionPaper(r)));
});

test("Cambridge IGCSE Physical Science has distinct cover-checked 2022 and 2023 sittings", () => {
  const { resources } = getArchiveResourceEntry("cambridge-international", "igcse-physical-science")!;
  for (const year of [2022, 2023]) {
    const questions = resources.filter(r => r.label.includes(`November ${year} question paper`) && isArchiveQuestionPaper(r));
    assert.equal(questions.length, 6);
    assert.ok(questions.every(r => r.href.includes(`november-${year}`)));
  }
});

test("Russian archival inserts are not counted as standalone question papers", () => {
  const { resources } = getArchiveResourceEntry("cambridge-international", "igcse-first-language-russian")!;
  assert.deepEqual(resources.filter(isArchiveQuestionPaper).map(r => r.href.split("/").at(-1)).sort(), [
    "187003-june-2013-question-paper-1.pdf",
    "424426-june-2016-question-paper-1.pdf",
  ]);
  assert.ok(resources.some(r => /paper insert \(specimen\)/.test(r.label) && !isArchiveQuestionPaper(r)));
});
