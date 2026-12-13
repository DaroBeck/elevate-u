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
    assert.ok(row.marks.every((mark, i) => mark !== null && mark <= (row.marks[i - 1] ?? series.maxMark)));
  }
  assert.equal(getGradeBoundarySeries("level-2", "additional-maths", "wjec"), undefined);
  assert.equal(readFileSync(`public${series.summaryPdf}`).subarray(0, 5).toString(), "%PDF-");
});

test("OCR GCSE qualification boundaries use exact codes, sittings and tier labels", () => {
  const maths = getGradeBoundarySeries("gcse", "mathematics", "ocr")!;
  assert.equal(maths.sittings.length, 26);
  const june = maths.sittings.filter(r => "marks" in r).filter(r => r.sitting === "June 2026");
  assert.deepEqual(june.map(r=>r.tier), ["Foundation","Higher"]);
  assert.deepEqual(june[0].marks.slice(0,6), [null,null,null,null,183,133]);
  assert.equal(june[1].marks[0],264);
  const bioA = getGradeBoundarySeries("gcse", "biology", "ocr-a")!;
  const bioB = getGradeBoundarySeries("gcse", "biology", "ocr-b")!;
  assert.deepEqual([bioA.code,bioB.code],["J247","J257"]);
  assert.ok(getGradeBoundarySeries("gcse","english-literature","ocr")?.sittings.some(r=>"marks" in r&&r.maxMark===120));
  const combined = getGradeBoundarySeries("gcse","combined-science","ocr-a")!;
  assert.equal(combined.grades.length,18);
  assert.deepEqual(combined.grades.slice(0,3),["9-9","9-8","8-8"]);
  assert.equal(getGradeBoundarySeries("gcse","history","ocr-b"),undefined);
  assert.equal(readFileSync(`public${maths.summaryPdf}`).subarray(0,5).toString(), "%PDF-");
});
