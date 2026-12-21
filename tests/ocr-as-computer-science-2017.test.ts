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

test("OCR A Level archive adds exact June 2017 pairs and June 2018 schemes", () => {
  const rows = getExactPastPapers("a-level","computer-science","ocr")!.papers;
  const links = [
    [2017,"H446/01","471506","472539"],
    [2017,"H446/02","471507","472541"],
    [2018,"H446/01",null,"515784"],
    [2018,"H446/02",null,"515785"],
  ] as const;
  for (const [year, code, qp, ms] of links) {
    const row = rows.find(p => p.year === year && p.code === code && p.markScheme?.includes(ms));
    assert.ok(row, `Missing ${code} for June ${year}`);
    assert.equal(row.maxMarks,140);
    assert.equal(row.durationMinutes,150);
    if (qp) assert.ok(row.questionPaper?.includes(qp));
  }
});
