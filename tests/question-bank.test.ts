import assert from "node:assert/strict";
import { test } from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";
import { bankLeafIds, bankSelectionState, buildBankOutline, buildBankPaperFilters, markBands, toggleBankSelection } from "../src/lib/questionBank";

const outline = (level: string, subject: string, board: string) =>
  buildBankOutline(getCourseOverview(level, subject, board), level, subject, board);

test("OCR Biology A uses official module IDs, subtopic numbers and the AS split", () => {
  const full = outline("a-level", "biology", "ocr-a")[0];
  assert.deepEqual(full.groups.map(g => g.id), ["1", "2", "3", "4", "5", "6"]);
  const { children, ...cell } = full.groups[1].topics[0];
  assert.deepEqual(cell, { id: "2.1.1", title: "2.1.1 Cell structure", year: "12" });
  assert.equal(children?.length, 6);
  assert.deepEqual(children?.map(node => node.displayNumber), ["2.1.1.1", "2.1.1.2", "2.1.1.3", "2.1.1.4", "2.1.1.5", "2.1.1.6"]);
  assert.match(children?.[0].title ?? "", /light microscope/i);
  assert.equal(full.groups[4].topics.find(t => t.id === "5.2.1")?.year, "13");
  const as = outline("as-level", "biology", "ocr-a")[0];
  assert.deepEqual(as.groups.map(g => g.id), ["1", "2", "3", "4"]);
  assert.deepEqual(as.groups[0].topics.map(t => t.id), ["1.1.1", "1.1.2", "1.1.3", "1.1.4"]);
  assert.ok(as.groups.every(g => g.topics.every(t => t.year === "12")));
});

test("maths taxonomy adapts to qualification without inventing a course", () => {
  assert.deepEqual(outline("a-level", "mathematics", "edexcel")[0].groups.map(g => g.title),
    ["Pure mathematics", "Statistics", "Mechanics"]);
  const gcse = outline("gcse", "mathematics", "edexcel");
  assert.equal(gcse.length, 1, "foundation and higher share the same topic tree");
  assert.equal(gcse[0].groups.length, 6);
  assert.ok(gcse[0].groups.find(g => g.title === "Algebra")?.topics.some(t => t.title === "Sequences"));
  assert.equal(outline("gcse", "not-a-subject", "edexcel").length, 0);
});

test("paper controls preserve AS and full paper numbers, series, specimens and tiers", () => {
  const row = { title: "Foundation Paper 1", group: "Paper 1", session: "June 2025", year: 2025, questionPaper: "https://example.org/exam.pdf" };
  const options = buildBankPaperFilters([
    { ...row, qualificationLevel: "a-level" },
    { ...row, title: "Higher", qualificationLevel: "as-level", session: "November 2025" },
    { ...row, kind: "specimen" },
    { ...row, group: "Modified only", modified: true },
    { ...row, group: "No question paper", questionPaper: undefined },
  ]);
  assert.deepEqual(options.sittings.map(s => s.label), ["November 2025", "June 2025", "Specimen"]);
  assert.deepEqual(options.tiers.map(t => t.label), ["Foundation", "Higher"]);
  assert.deepEqual(options.papers.map(p => p.id), ["a-level:Paper 1", ":Paper 1", "as-level:Paper 1"]);
  assert.deepEqual(markBands.map(({min,max}) => [min,max]), [[2,5],[6,9],[10,17]]);
});

test("a leaf changes both parent states and a module toggles all descendants", () => {
  const topicGroup = outline("a-level", "biology", "ocr-a")[0].groups[1];
  const moduleIds = topicGroup.topics.flatMap(bankLeafIds);
  const cellIds = bankLeafIds(topicGroup.topics[0]);
  let selected = toggleBankSelection([cellIds[0]], new Set());
  assert.equal(bankSelectionState(cellIds, selected), "mixed");
  assert.equal(bankSelectionState(moduleIds, selected), "mixed");
  selected = toggleBankSelection(cellIds, selected);
  assert.equal(bankSelectionState(cellIds, selected), true);
  assert.equal(bankSelectionState(moduleIds, selected), "mixed");
  selected = toggleBankSelection(moduleIds, selected);
  assert.equal(bankSelectionState(moduleIds, selected), true);
  selected = toggleBankSelection(moduleIds, selected);
  assert.equal(bankSelectionState(moduleIds, selected), false);
  assert.equal(selected.size, 0);
});
