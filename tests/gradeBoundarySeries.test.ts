import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { getGradeBoundarySeries } from "../src/lib/gradeBoundarySeries";

test("OCR FSMQ archive keeps cancelled sittings distinct from historical boundaries", () => {
  const series = getGradeBoundarySeries("level-3", "additional-maths", "ocr");
  assert.ok(series);
  assert.equal(series.code, "6993/01");
  assert.equal(series.maxMark, 100);
  assert.equal(series.sittings.length, 8);
  assert.deepEqual(series.sittings.filter(row => "unavailable" in row).map(row => row.sitting), ["June 2021", "June 2020"]);
  assert.deepEqual(series.sittings[0], {
    sitting: "June 2026", marks: [81, 74, 67, 60, 54, 0],
    source: "https://www.ocr.org.uk/Images/760862-core-maths-extended-project-and-fsmq-grade-boundaries-june-2026.pdf",
  });
  assert.deepEqual(series.sittings[1], {
    sitting: "June 2025", marks: [67, 60, 53, 47, 41, 0],
    source: "https://www.ocr.org.uk/Images/739510-core-maths-extended-project-and-fsmq-grade-boundaries-june-2025.pdf",
  });
  for (const row of series.sittings) if ("marks" in row) {
    assert.equal(row.marks.length, series.grades.length);
    assert.equal(row.marks.at(-1), 0);
    assert.ok(row.marks.every((mark, i) => mark <= (row.marks[i - 1] ?? series.maxMark)));
  }
  assert.equal(getGradeBoundarySeries("level-2", "additional-maths", "wjec"), undefined);
  assert.equal(readFileSync(`public${series.summaryPdf}`).subarray(0, 5).toString(), "%PDF-");
});
