import assert from "node:assert/strict";
import test from "node:test";
import { archiveSubjectKey, getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
import specs from "../src/lib/paperArchives/addons/pearson-btec-qcf-specs-dec24.json";

test("named closed QCF qualifications have exact scope and remain specification-only", () => {
  assert.equal(specs.length,6);
  for (const record of specs) {
    const entry=getArchiveResourceEntry("pearson-btec-nationals-qcf-closed-cohorts",archiveSubjectKey(record));
    assert.equal(entry?.record.code,record.code);
    assert.equal(entry?.group.classification,"closed-to-new-enrolments");
    assert.match(record.date,/Operational end: 31 Aug 202[456]/);
    assert.match(record.detail,/Final certification: 31 Aug 202[79]/);
    assert.ok(record.resources.every(doc=>entry?.resources.some(r=>r.href===doc.href)));
    assert.ok(record.resources.every(doc=>!isArchiveQuestionPaper(doc)));
  }
});
