import assert from "node:assert/strict";
import test from "node:test";
import { nextArchivePaper } from "../src/lib/nextArchivePaper";
import { defaultFilters, filterArchive } from "../src/lib/paperPractice";
import { pastPaperKey, type PastPaper } from "../src/lib/pastPapers";

const paper = (year: number, durationMinutes?: number, variant = "Higher"): PastPaper => ({
  year, durationMinutes, session: `June ${year}`, group: "Paper 1", title: `Paper 1 ${variant}`, variant, questionPaper: "/question.pdf",
});

test("the next unsat paper respects tier, completion and verified duration", () => {
  const older = paper(2021, 90);
  const newer = paper(2023, 85);
  const done = paper(2024, 70);
  const foundation = paper(2022, 50, "Foundation");
  const papers = [older, foundation, newer, done, paper(2025), paper(2026, 120)];
  const complete = new Set([pastPaperKey(done)]);
  const higher = filterArchive(papers, {...defaultFilters, variant: "Higher", order: "oldest"});
  assert.equal(nextArchivePaper(higher, complete, 90, p => Boolean(p.questionPaper)), newer);
  assert.equal(nextArchivePaper(higher, complete, 80, p => Boolean(p.questionPaper)), undefined);
  assert.equal(nextArchivePaper(filterArchive(papers, {...defaultFilters, variant: "Foundation"}), complete, 90, () => true), foundation);
});

test("the next unsat paper skips non-exam and external-only materials", () => {
  const real = paper(2022, 90);
  const excluded: PastPaper[] = [
    {...paper(2023, 30), kind: "practice"},
    {...paper(2024, 30), questionPaperOutboundOnly: true},
    {...paper(2025, 30), assessmentType: "free-response"},
    {...paper(2026, 30), questionPaper: undefined},
  ];
  assert.equal(nextArchivePaper([real, ...excluded], new Set(), 90, p => Boolean(p.questionPaper)), real);
  assert.equal(nextArchivePaper([real], new Set(), 0, () => true), undefined);
});

test("next unfinished does not suggest an AS paper in the A Level lane", () => {
  const baseline: PastPaper = { year: 2025, session: "June 2025", title: "Paper 1", group: "Paper 1", questionPaper: "https://example.com/", durationMinutes: 60 };
  const as = { ...baseline, qualificationLevel: "as-level" as const };
  const a = { ...baseline, year: 2024, session: "June 2024", qualificationLevel: "a-level" as const };
  assert.equal(nextArchivePaper([as,a], new Set(), 60, () => true, "a-level"), a);
  assert.equal(nextArchivePaper([as,a], new Set(), 60, () => true, "as-level"), as);
  assert.equal(nextArchivePaper([as,a], new Set(), 59, () => true, "a-level"), undefined);
});
