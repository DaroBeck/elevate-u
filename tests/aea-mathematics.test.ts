import assert from "node:assert/strict";
import { test } from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";
import { getPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";
import { examBoardsFor, level3MenuSubjects, resolveSubjectForLevel } from "../src/lib/subjects";

const level = "level-3";
const subject = "aea-mathematics";
const board = "edexcel";

test("the AEA is a separate Level 3 route with the 9811 specification and written assessment", () => {
  const name = resolveSubjectForLevel(level, subject);
  assert.equal(name, "AEA Mathematics");
  assert.deepEqual(examBoardsFor(level, name!).map(item => item.code), [board]);
  assert.ok(level3MenuSubjects.some(item => item.label === "Edexcel AEA Mathematics"));
  assert.match(getSpecificationDocs(level, subject, board)[0].url, /Spec_AEA_Mathematics\.pdf$/);
  const overview = getCourseOverview(level, subject, board)![0];
  assert.equal(overview.code, "9811");
  assert.deepEqual(overview.assessments.map(a => [a.minutes, a.marks, a.weight]), [[180, 100, "100%"]]);
});

test("Pearson's AEA series separate actual sittings, current and legacy papers, and specimen sets", () => {
  const archive = getPastPapers(level, subject, board)!;
  const real = archive.papers.filter(p => p.kind === "past");
  assert.equal(real.length, 18);
  assert.deepEqual(real.filter(p => !p.legacy).map(p => p.session), [
    "June 2025", "June 2024", "June 2023", "June 2022", "October 2020", "June 2019",
  ]);
  assert.deepEqual(real.filter(p => p.legacy).map(p => p.year), [2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2006]);
  assert.equal(archive.papers.filter(p => p.kind === "specimen").length, 2);
  assert.ok(real.every(p => p.markScheme && p.durationMinutes === 180 && p.maxMarks === 100 && p.code === (p.legacy ? "9801/01" : "9811/01")));
  assert.ok(real.every(p => p.examinerReport));
  assert.equal(real.find(p => p.year === 2025)?.extras?.find(x => x.label === "Question insert")?.url,
    real[0].questionPaper + "#page=33");
  assert.ok(archive.papers.flatMap(p => [p.questionPaper, p.markScheme, p.examinerReport, ...(p.extras?.map(e => e.url) ?? [])].filter(Boolean))
    .every(u => new URL(u!).hostname === "qualifications.pearson.com" && !u!.includes("/secure/")));
});
