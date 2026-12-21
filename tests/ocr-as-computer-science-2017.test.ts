import assert from "node:assert/strict";
import test from "node:test";
import { getExactPastPapers, getPastPapers } from "../src/lib/paperCatalog";

test("OCR June 2017 H046 papers and exact schemes are available under AS, not labelled A Level", () => {
  const a = getExactPastPapers("as-level", "computer-science", "ocr")!;
  const subset = a.papers.filter(p => p.year === 2017 && p.code?.startsWith("H046/"));
  assert.deepEqual(subset.map(p => p.code), ["H046/01", "H046/02"]);
  assert.ok(subset.every(p => p.session === "June 2017" && p.durationMinutes === 75 && p.maxMarks === 70 &&
    p.questionPaper?.includes("ocr.org.uk/Images/") && p.markScheme?.includes("ocr.org.uk/Images/")));
  assert.ok(getPastPapers("a-level","computer-science","ocr")?.papers.some(p => p.code === "H046/01" && p.year === 2017 && p.qualificationLevel === "as-level"));
});
