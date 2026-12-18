import assert from "node:assert/strict";
import { test } from "node:test";
import {
  archiveCategoryPath, archiveDirectoryEntries, archiveResourcePath, getArchiveResourceEntry, isExamMaterial,
} from "../src/lib/withdrawnQualificationResources";

test("every listed archive record gets its own stable Resources path", () => {
  const paths = new Set<string>();
  for (const group of archiveDirectoryEntries()) {
    assert.ok(group.records.length && archiveCategoryPath(group.id).endsWith(`#${group.id}`));
    for (const record of group.records) {
      const entry = getArchiveResourceEntry(group.id, record.subject);
      assert.ok(entry, group.id + "/" + record.subject);
      assert.equal(entry.record.title, record.title);
      assert.equal(entry.path, archiveResourcePath(group.id, record.subject));
      assert.equal(paths.has(entry.path), false, entry.path);
      paths.add(entry.path);
      assert.equal(record.hasMaterials, !!entry.resources.length);
    }
  }
  assert.ok(paths.size > 300);
  assert.equal(getArchiveResourceEntry("aea","mathematics"),null);
  assert.equal(getArchiveResourceEntry("not-a-category","biology"),null);
});

test("resources separate the exact subject, syllabus and exam materials", () => {
  const a = getArchiveResourceEntry("pre-u", "mathematics")!;
  assert.equal(a.code, "9794");
  assert.ok(a.resources.some(resource => isExamMaterial(resource) && /565675/.test(resource.href)));
  assert.ok(a.resources.some(resource => !isExamMaterial(resource) && /576697/.test(resource.href)));
  const h = getArchiveResourceEntry("aea","history")!;
  assert.equal(h.code,"9846");
  assert.ok(h.resources.some(resource => isExamMaterial(resource) && /2005 question paper/.test(resource.label)));
  const f = getArchiveResourceEntry("fsmq","foundations-of-advanced-mathematics-mei")!;
  assert.ok(f.resources.some(resource => isExamMaterial(resource) && resource.href.endsWith("/ocr/past-papers")));
  assert.equal(new Set(a.resources.map(r => r.href)).size,a.resources.length);
});

test("historical categories use actual subject rows and don't substitute current resources", () => {
  assert.ok(getArchiveResourceEntry("scottish-standard-grade","chemistry"));
  assert.ok(getArchiveResourceEntry("scottish-intermediate-2","mathematics")?.resources.some(r=>/Maths.Int2.SQP/.test(r.href)));
  assert.ok(getArchiveResourceEntry("domestic-o-level","history")?.resources.some(r=>/sample-exam-material\/history/.test(r.href)));
  assert.deepEqual(getArchiveResourceEntry("scottish-access-3","english")?.resources, []);
  assert.equal(getArchiveResourceEntry("gcse-england","mathematics"),null);
});
