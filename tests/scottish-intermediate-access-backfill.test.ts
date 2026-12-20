import assert from "node:assert/strict";
import { test } from "node:test";
import additions from "../src/lib/paperArchives/addons/scottish-intermediate-access-backfill.json";
import {
  getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial,
} from "../src/lib/withdrawnQualificationResources";

test("Intermediate and Access additions are public PDFs for the exact historic qualification and subject", () => {
  const allUrls = new Set<string>();
  for (const [key, rows] of Object.entries(additions)) {
    assert.match(key, /^scottish-(?:intermediate-[12]|access-[23])\/[a-z0-9-]+$/);
    const [qualification, slug] = key.split("/");
    const entry = getArchiveResourceEntry(qualification, slug);
    assert.ok(entry, key);
    for (const row of rows) {
      assert.ok(entry.resources.some(({href}) => href === row.href || href.replace("://www.freeexampapers.", "://freeexampapers.") === row.href.replace("://www.freeexampapers.", "://freeexampapers.")), row.href);
      assert.match(row.href, /^https:\/\/(?:www\.)?(?:freeexampapers\.com|sqa\.org\.uk|mrsphysics\.co\.uk|jabchem\.org\.uk|blogs\.glowscotland\.org\.uk)\/.+\.pdf$/i);
      assert.ok(!allUrls.has(key+"::"+row.href), row.href);
      allUrls.add(key+"::"+row.href);
      assert.equal(isArchiveQuestionPaper(row), /SQA question paper/i.test(row.label));
      assert.equal(isExamMaterial(row), !/arrangements|specification/i.test(row.label));
      assert.doesNotMatch(row.label, /shadow|prelim|draft/i);
    }
  }
  assert.ok(allUrls.size >= 50);
});

test("Access 2 English and Communication course arrangements do not count as a question paper", () => {
  const entry = getArchiveResourceEntry("scottish-access-2", "english-and-communication");
  const arrangements = entry?.resources.find(row => row.href.endsWith("/English_Com_Acc2.pdf"));
  assert.ok(arrangements);
  assert.match(arrangements.label, /SQA course arrangements/);
  assert.equal(isArchiveQuestionPaper(arrangements), false);
});
