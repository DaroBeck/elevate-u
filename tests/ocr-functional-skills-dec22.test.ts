import assert from "node:assert/strict";
import test from "node:test";
import data from "../src/lib/paperArchives/addons/ocr-functional-skills-dec22.json";
import { archiveDirectoryEntries, archiveSubjectKey, getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
test("withdrawn OCR Functional Skills mathematics has exact era and level resources", () => {
  const group = archiveDirectoryEntries().find(x => x.id === data.id);
  assert.equal(group?.records.length, 7);
  const all = new Set<string>();
  for (const record of data.records) {
    const entry = getArchiveResourceEntry(data.id, archiveSubjectKey(record));
    assert.equal(entry?.code, record.code);
    assert.ok(entry);
    for (const doc of record.resources) {
      all.add(doc.href);
      assert.ok(entry.resources.some(x => x.href === doc.href));
    }
    if (record.code === "09865" || record.code === "09866") {
      assert.equal(record.resources.filter(x => /practice question paper/i.test(x.label)).length, 5);
      assert.ok(record.resources.filter(x => /practice question paper/i.test(x.label)).every(isArchiveQuestionPaper));
      assert.ok(record.date.includes("21 May 2021"));
    } else {
      assert.ok(record.resources.every(x => /2019 specification/.test(x.label)));
      assert.ok(!record.resources.some(isArchiveQuestionPaper));
    }
  }
  assert.equal(all.size, 14);
});
