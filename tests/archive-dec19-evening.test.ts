import assert from "node:assert/strict";
import { test } from "node:test";
import specimens from "../src/lib/paperArchives/addons/verified-uk-withdrawn-specimens-20261219.json";
import { archiveDirectoryEntries, getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial } from "../src/lib/withdrawnQualificationResources";

test("OCR and WJEC archives show each publisher document on its named withdrawn course", () => {
  const seen = new Set<string>();
  for (const [key, docs] of Object.entries(specimens)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    assert.ok(entry, key);
    for (const doc of docs) {
      assert.match(doc.href, /^https:\/\/(?:www\.)?(?:ocr\.org\.uk|wjec\.co\.uk)\//);
      assert.equal(entry.resources.filter(({href}) => href === doc.href).length, 1, doc.href);
      assert.ok(!seen.has(doc.href), doc.href);
      seen.add(doc.href);
      if (/insert|mark scheme|report/.test(doc.label)) assert.equal(isArchiveQuestionPaper(doc), false, doc.label);
      if (/sample assessment booklet/.test(doc.label)) assert.equal(isExamMaterial(doc), true, doc.label);
    }
  }
  assert.equal(seen.size,46);
});

test("the 1951 and 1953 originals retain 169 exact page anchors and attribution", () => {
  let papers = 0, companions = 0;
  for (const group of archiveDirectoryEntries().filter(g=>g.id.startsWith("scottish-"))) {
    for (const record of group.records) {
      for (const r of getArchiveResourceEntry(group.id, record.subject)?.resources ?? []) {
        if (!/^\/archive-documents\/nls\/(129599977|129599979)\.pdf#page=\d+$/.test(r.href)) continue;
        assert.equal(r.attribution?.licenceLabel, "CC BY 4.0");
        assert.ok(r.attribution?.source.endsWith("#page="+r.href.split("#page=")[1]));
        if (isArchiveQuestionPaper(r)) papers++; else companions++;
      }
    }
  }
  assert.deepEqual([papers,companions],[161,8]);
});
