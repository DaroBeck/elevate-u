import assert from "node:assert/strict";
import test from "node:test";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("old OCR routes preserve original codes and PDF roles", () => {
  const entries = [
    ["legacy-ocr-gcse-pre-reform", "ancient-history", "J151 / J051", "68476-specification.pdf"],
    ["legacy-ocr-gcse-pre-reform", "applied-business", "J213 / J226", "81920-specification.pdf"],
    ["legacy-ocr-gcse-pre-reform", "geography-b-short-course", "J085", "82547-specification.pdf"],
    ["legacy-ocr-gcse-pre-reform", "methods-in-mathematics-pilot", "J926", "82575-specification.pdf"],
    ["legacy-ocr-gce-other-specifications", "french", "H075 / H475", "82314-specification.pdf"],
    ["legacy-ocr-gce-other-specifications", "science-as-only", "H178", "73109-specification.pdf"],
    ["legacy-ocr-gce-other-specifications", "applied-science", "H175 / H375 / H575 / H775", "69271-specification.pdf"],
  ];
  for (const [group, subject, code, filename] of entries) {
    const entry = getArchiveResourceEntry(group, subject);
    assert.ok(entry, group + "/" + subject);
    assert.equal(entry.record.code, code);
    const doc = entry.resources.find(r => r.href.endsWith(filename));
    assert.ok(doc, filename);
    assert.match(doc.href, /^https:\/\/www\.ocr\.org\.uk\/images\//i);
    assert.match(doc.label, /specification/i);
    assert.ok(!isArchiveQuestionPaper(doc));
  }
});
