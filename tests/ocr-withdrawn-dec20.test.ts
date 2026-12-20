import assert from "node:assert/strict";
import { test } from "node:test";
import documents from "../src/lib/paperArchives/addons/verified-ocr-withdrawn-dec20.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
import { resolveSubjectForLevel } from "../src/lib/subjects";

test("three historic OCR archives show 78 unique publisher PDFs with exact document roles", () => {
  const seen = new Set<string>();
  let actual = 0;
  let specimen = 0;
  for (const [key, items] of Object.entries(documents)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    assert.ok(entry, key);
    for (const item of items) {
      assert.match(item.href, /^https:\/\/www\.ocr\.org\.uk\/Images\//);
      assert.equal(entry.resources.filter(r => r.href === item.href).length, 1);
      assert.ok(!seen.has(item.href));
      seen.add(item.href);
      if (item.label.includes(" specimen paper")) {
        assert.equal(isArchiveQuestionPaper(item), true);
        specimen++;
      } else if (item.label.includes(" question paper")) {
        assert.equal(isArchiveQuestionPaper(item), true);
        actual++;
      } else assert.equal(isArchiveQuestionPaper(item), false, item.label);
    }
  }
  assert.deepEqual([seen.size, actual, specimen], [78, 19, 9]);
  const politics = getArchiveResourceEntry("ocr-withdrawn", "government-and-politics-ocr");
  assert.equal(politics?.code, "H095 / H495");
  assert.equal(getArchiveResourceEntry("gce-england", "government-and-politics"), null);
  assert.ok(resolveSubjectForLevel("a-level","politics"));
});
