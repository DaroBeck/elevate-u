import assert from "node:assert/strict";
import test from "node:test";
import { getExactPastPapers, getPastPapers } from "../src/lib/paperCatalog";
import { archiveSittingKey } from "../src/lib/paperPractice";
import { paperQualificationSections, papersByMatrixColumn, paperCellTitle, sittingMatrixColumns, sittingMatrixLayout } from "../src/lib/pastPaperMatrix";

test("AQA Biology and OCR Biology A align groups across sittings and retain every variant in its cell", () => {
  for (const [level, subject, board, expected] of [
    ["gcse", "biology", "aqa", ["Paper 1", "Paper 2"]],
    ["a-level", "biology", "ocr-a", ["Component 1", "Component 2", "Component 3"]],
  ] as const) {
    const list = getExactPastPapers(level, subject, board)?.papers.filter(paper =>
      !paper.legacy && !paper.modified && ["June 2024", "June 2025"].includes(archiveSittingKey(paper))) ?? [];
    const route = [level, subject, board].join("/");
    assert.deepEqual(sittingMatrixColumns(list, route), expected);
    for (const series of ["June 2024","June 2025"]) {
      const papers = list.filter(paper => archiveSittingKey(paper) === series);
      const cells = papersByMatrixColumn(papers, route);
      assert.equal(new Set([...cells.values()].flat()).size, papers.length);
      assert.ok(expected.every(name => cells.has(name)));
    }
  }
});

test("wide option families fall back to grouped cards without dropping entries", () => {
  const papers = getExactPastPapers("a-level", "further-mathematics", "ocr-b")?.papers.filter(paper =>
    !paper.legacy && archiveSittingKey(paper) === "June 2025") ?? [];
  const route = "a-level/further-mathematics/ocr-b";
  assert.ok(papers.length > 4);
  assert.deepEqual(sittingMatrixColumns(papers, route), []);
  assert.equal([...papersByMatrixColumn(papers, route).values()].flat().length, papers.length);
});

test("specimens do not add redundant columns to the complete OCR Biology archive", () => {
  const archive = getPastPapers("a-level", "biology", "ocr-a");
  assert.ok(archive);
  const current = archive.papers.filter(p => !p.legacy && !p.modified);
  assert.ok(current.some(p => p.session === "Specimen"));
  const route = "a-level/biology/ocr-a";
  const columns = ["Component 1", "Component 2", "Component 3"];
  assert.deepEqual(sittingMatrixLayout(current, current, route), {columns, regularOnly:true});
  const displayed = current.filter(p => p.code !== "H420/03");
  assert.deepEqual(sittingMatrixLayout(displayed, current, route).columns, columns);
});

test("combined Edexcel Chemistry archive gives A Level and AS separate sections and preserves unlabelled papers", () => {
  const route = "a-level/chemistry/edexcel";
  const papers = getPastPapers("a-level", "chemistry", "edexcel")?.papers.filter(p => !p.legacy && !p.modified) ?? [];
  assert.ok(papers.length > 0);
  const unclassified = { ...papers[0], qualificationLevel: undefined };
  const totals = [...papers, unclassified];
  const hidden = papers.find(p => p.qualificationLevel === "a-level");
  assert.ok(hidden);
  const sections = paperQualificationSections(totals.filter(p => p !== hidden), totals, route);
  assert.deepEqual(sections.map(section => section.label), ["A Level exams", "AS Level exams", "Other papers and materials"]);
  assert.equal(sections[0].totals.length, sections[0].papers.length + 1);
  assert.ok(sections[0].papers.every(p => p.qualificationLevel === "a-level"));
  assert.ok(sections[1].papers.every(p => p.qualificationLevel === "as-level"));
  assert.deepEqual(sections[2].papers, [unclassified]);
  assert.deepEqual(paperQualificationSections(sections[1].papers, sections[1].totals, route), []);
});

test("generic titles can use the column label, but tier and option names are retained", () => {
  assert.equal(paperCellTitle("Paper 1", "Paper 1"), "");
  assert.equal(paperCellTitle("Paper 1", "Component 1"), "");
  assert.equal(paperCellTitle("Paper 1 Foundation", "Paper 1"), "Foundation");
  assert.equal(paperCellTitle("Paper 1 · Foundation", "Paper 1"), "Foundation");
  assert.equal(paperCellTitle("Paper 1R", "Paper 1"), "Paper 1R");
  assert.equal(paperCellTitle("Biological processes", "Component 1"), "Biological processes");
});
