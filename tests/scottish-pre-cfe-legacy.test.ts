import assert from "node:assert/strict";
import { test } from "node:test";
import papers from "../src/lib/paperArchives/addons/scottish-pre-cfe-legacy-papers.json";
import {
  archiveDirectoryEntries, getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial,
} from "../src/lib/withdrawnQualificationResources";

test("superseded Higher and Advanced Higher materials stay separate, and only actual papers count", () => {
  const groups = archiveDirectoryEntries().filter(group => group.id in papers);
  assert.equal(groups.length, 2);
  const refs = new Set<string>();
  let courseCount = 0;
  for (const group of groups) {
    assert.match(group.scope, /Pre-CfE/);
    for (const record of group.records) {
      ++courseCount;
      const resources = getArchiveResourceEntry(group.id, record.subject)?.resources ?? [];
      assert.ok(resources.length > 0);
      for (const resource of resources) {
        assert.ok(!refs.has(resource.href), resource.href);
        refs.add(resource.href);
        if (resource.label.startsWith("SQA course arrangements")) {
          assert.match(resource.href, /^https:\/\/www\.sqa\.org\.uk\/files\/nq\/.+\.pdf$/i);
          assert.equal(isExamMaterial(resource), false);
          assert.equal(isArchiveQuestionPaper(resource), false);
          continue;
        }
        assert.match(resource.href, /^https:\/\/(?:www\.)?freeexampapers\.com\/exam-papers\/SQA\/.+\.pdf$/i);
        assert.match(resource.label, /^20(?:0\d|1[0-3]) · (?:Question paper|Marking instructions|Examiner report|Paper insert)/);
        assert.equal(isExamMaterial(resource), true);
        assert.equal(isArchiveQuestionPaper(resource), resource.label.includes(" · Question paper"), resource.label);
      }
    }
  }
  assert.ok(courseCount >= 60);
  assert.ok(refs.size >= 100);
});

test("French and English retain same-course paper and marking links, not archive placeholders", () => {
  const french = getArchiveResourceEntry("scottish-advanced-higher-legacy", "french");
  assert.ok(french?.resources.some(row => row.href.endsWith("/AH_French_all_2013.pdf") && isArchiveQuestionPaper(row)));
  assert.ok(french?.resources.some(row => row.href.includes("/mi_AH_French_") && row.label.startsWith("2013 · Marking instructions")));
  const english = getArchiveResourceEntry("scottish-higher-legacy", "english");
  assert.ok(english?.resources.some(row => row.href.endsWith("/H_English_all_2013.pdf") && isArchiveQuestionPaper(row)));
  assert.ok(english?.resources.some(row => row.href.includes("/mi_H_English_") && row.label.startsWith("2013 · Marking instructions")));
});

test("the archive labels older Scottish specifications separately from withdrawn qualifications",()=>{
  const old = getArchiveResourceEntry("scottish-higher-legacy","english");
  assert.equal(old?.group.classification,"superseded-specification");
  assert.equal(getArchiveResourceEntry("pre-u","latin")?.group.classification,undefined);
});
