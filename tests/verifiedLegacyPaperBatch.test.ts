import assert from "node:assert/strict";
import { test } from "node:test";
import { getExactPastPapers, getPastPapers } from "../src/lib/paperCatalog";
import mei from "../src/lib/paperArchives/addons/ocr-mei-2013-official.json";
import cambridge from "../src/lib/paperArchives/addons/cambridge-legacy-verified.json";

test("2013 OCR MEI papers retain exact sitting, AS/A2 route and published companion documents", () => {
  const as = getExactPastPapers("as-level", "mathematics", "ocr-b")!.papers.filter(p => p.year === 2013);
  const a = getExactPastPapers("a-level", "mathematics", "ocr-b")!.papers.filter(p => p.year === 2013);
  assert.equal(as.length, 4);
  assert.equal(a.length, 6);
  assert.equal(getPastPapers("a-level", "mathematics", "ocr-b")!.papers.filter(p => p.year === 2013).length, 10);
  assert.deepEqual(new Set(a.map(p => p.session)), new Set(["January 2013", "June 2013"]));
  assert.ok([...as, ...a].every(p => p.legacy && p.questionPaper && p.markScheme && p.kind === "past"));
  assert.equal(a.find(p => p.code === "4754/01B")?.maxMarks, 18);
  assert.equal([...as, ...a].flatMap(p => p.extras ?? []).length, 8);
});

test("the verified archive batch only links official, pre-2026 materials on existing routes", () => {
  const packages = [...Object.entries(mei), ...Object.entries(cambridge)];
  for (const [route, entry] of packages) {
    const [level, subject, board] = route.split("/");
    const papers = getExactPastPapers(level, subject, board)!.papers;
    for (const source of entry.papers) {
      const row = papers.find(p => p.questionPaper === source.questionPaper);
      assert.ok(row && row.year === source.year, route + " " + source.code);
      assert.ok(row.year < 2026);
      assert.ok(["www.ocr.org.uk", "www.cambridgeinternational.org"].includes(new URL(row.questionPaper!).hostname));
      if ("markScheme" in source && source.markScheme) assert.equal(row.markScheme, source.markScheme);
      if (source.kind === "specimen") assert.equal(row.kind, "specimen");
    }
  }
  const formula = getExactPastPapers("level-3", "additional-maths", "ocr")!.papers.find(p => p.year === 2022 && !p.modified)?.extras?.[0]?.url;
  assert.equal(formula, "https://www.ocr.org.uk/Images/677805-question-paper.pdf#page=2");
});
