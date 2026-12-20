import assert from "node:assert/strict";
import { test } from "node:test";
import data from "../src/lib/paperArchives/addons/verified-ocr-early-gce-20261220.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial } from "../src/lib/withdrawnQualificationResources";

test("withdrawn OCR GCE papers have exact subject routes and their companions stay distinct", () => {
  const urls = new Set<string>();
  for (const [key, records] of Object.entries(data)) {
    const [category, subject] = key.split("/");
    const resource = getArchiveResourceEntry(category, subject);
    assert.ok(resource, key);
    for (const row of records) {
      assert.match(row.href, /^https:\/\/www\.ocr\.org\.uk\/Images\/\d+-[^/]+\.pdf$/);
      assert.equal(resource.resources.filter(doc => doc.href === row.href).length, 1, row.href);
      assert.ok(!urls.has(row.href), row.href);
      urls.add(row.href);
      const isPaper = /\b(?:question|specimen) paper$/.test(row.label);
      assert.equal(isArchiveQuestionPaper(row), isPaper, row.label);
      if (/paper insert|assessment materials|mark scheme|examiner report/.test(row.label))
        assert.equal(isExamMaterial(row), true, row.label);
    }
  }
  assert.equal(Object.keys(data).length, 5);
  assert.equal(urls.size, 78);
});
