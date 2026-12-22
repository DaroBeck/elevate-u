import assert from "node:assert/strict";
import test from "node:test";
import group from "../src/lib/paperArchives/addons/edexcel-certificates-dec22.json";
import { archiveDirectoryEntries, getArchiveResourceEntry, isArchiveQuestionPaper, archiveSubjectKey } from "../src/lib/withdrawnQualificationResources";

test("retired Edexcel Certificates are separate from International GCSEs and have exact resources", () => {
  const index = archiveDirectoryEntries().filter(g => g.id === "edexcel-certificates");
  assert.equal(index.length, 1);
  assert.equal(index[0].records.length, 13);
  for (const rec of group.records) {
    const route = archiveSubjectKey(rec);
    const entry = getArchiveResourceEntry(group.id, route);
    assert.equal(entry?.code, rec.code);
    assert.ok(rec.resources.length);
    assert.ok(entry?.resources.some(x => x.label.toLowerCase().includes("specification")));
    const seen = new Set<string>();
    for (const res of rec.resources) {
      assert.ok(!seen.has(res.href));
      seen.add(res.href);
      assert.match(res.href, /^https:\/\/qualifications\.pearson\.com\/.+\.pdf$/i);
      assert.ok(entry?.resources.some(x => x.href === res.href));
    }
  }
  const lang = getArchiveResourceEntry(group.id, "english-language");
  assert.ok(lang?.resources.some(x => x.href.includes("KEA0_02_que_20120525.pdf") && isArchiveQuestionPaper(x)));
  const maths = getArchiveResourceEntry(group.id, "mathematics");
  assert.ok(maths?.resources.some(x => /June 2012.*Question paper/.test(x.label)));
  const double = getArchiveResourceEntry(group.id, "science-double-award");
  assert.ok(double?.resources.some(x => /Paper 1B/.test(x.label)));
  assert.ok(!double?.resources.some(x => /Paper 2B/.test(x.label)));
  assert.equal(getArchiveResourceEntry(group.id, "igcse-mathematics"), null);
});
