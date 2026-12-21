import assert from "node:assert/strict";
import { test } from "node:test";
import resources from "../src/lib/paperArchives/addons/scottish-official-legacy-dec21.json";
import { archiveDirectoryEntries, getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial } from "../src/lib/withdrawnQualificationResources";

test("verified older Scottish documents are on their exact archived subject pages", () => {
  for (const [key, links] of Object.entries(resources)) {
    const [qualification, subject] = key.split("/");
    const entry = getArchiveResourceEntry(qualification, subject);
    assert.ok(entry, key);
    for (const row of links) {
      assert.ok(entry.resources.some(x => x.href === row.href), row.href);
      const paper = /question paper/i.test(row.label);
      assert.equal(isArchiveQuestionPaper(row), paper, row.label);
      assert.equal(isExamMaterial(row), paper || /marking instructions/i.test(row.label), row.label);
      assert.doesNotMatch(row.label, /shadow|prelim|duplicate/i);
    }
  }
  const history = getArchiveResourceEntry("scottish-standard-grade", "history");
  assert.equal(history?.resources.filter(row => /course arrangements · (April 2000|January 2007)/i.test(row.label)).length, 2);
});

test("1979 Ordinary Grade examples do not appear as pre-CfE Higher or as the 1962–63 archive", () => {
  const grade = archiveDirectoryEntries().find(group => group.id === "scottish-sce-ordinary-grade");
  assert.deepEqual(grade?.records.map(x => [x.subject, x.questionPaperCount]), [["chemistry", 1], ["french", 1]]);
  assert.match(getArchiveResourceEntry("scottish-sce-ordinary-grade", "french")?.resources[0]?.label ?? "", /Traditional Ordinary Grade Paper I\(b\)/);
  assert.equal(getArchiveResourceEntry("scottish-sce-ordinary-grade", "french")?.resources[0]?.attribution, undefined);
  assert.ok(!getArchiveResourceEntry("scottish-certificate-of-education-historical", "french")?.resources.some(row => row.label.startsWith("1979")));
});
