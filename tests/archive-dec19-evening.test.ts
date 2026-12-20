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

test("verified 1952 and 1954 scans host 159 paper anchors and eight companion anchors", () => {
  let papers = 0, companions = 0;
  for (const group of archiveDirectoryEntries().filter(g => g.id.startsWith("scottish-"))) {
    for (const record of group.records) {
      for (const item of getArchiveResourceEntry(group.id, record.subject)?.resources ?? []) {
        const match = /^\/archive-documents\/nls\/(129599978|129599980)\.pdf#page=(\d+)$/.exec(item.href);
        if (!match) continue;
        assert.equal(item.attribution?.licenceLabel, "CC BY 4.0");
        assert.ok(item.attribution?.source.endsWith("#page=" + match[2]));
        assert.ok(Number(match[2]) >= 1 && Number(match[2]) <= (match[1] === "129599978" ? 203 : 235));
        if (isArchiveQuestionPaper(item)) papers++; else companions++;
      }
    }
  }
  assert.deepEqual([papers,companions],[159,8]);
  const maths = getArchiveResourceEntry("scottish-leaving-certificate", "mathematics");
  assert.ok(maths?.resources.some(r => r.href === "/archive-documents/nls/129599978.pdf#page=28"));
  assert.ok(maths?.resources.some(r => r.href === "/archive-documents/nls/129599980.pdf#page=31"));
});
