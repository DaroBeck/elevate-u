import assert from "node:assert/strict";
import test from "node:test";
import { archiveSubjectKey,getArchiveResourceEntry,isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
import supplements from "../src/lib/paperArchives/addons/pearson-early-igcse-resources-dec24.json";
import early from "../src/lib/paperArchives/addons/pearson-early-igcse-2003-dec24.json";

test("early Pearson International GCSE codes come from original covers and remain separate from later editions", () => {
  const group = early[0];
  assert.equal(group.classification,"superseded-specification");
  assert.equal(group.records.length,21);
  for (const row of group.records) {
    assert.match(row.code,/^4\d{3}(?: \/ 4\d{3})*$/);
    const entry = getArchiveResourceEntry(group.id,archiveSubjectKey(row));
    assert.equal(entry?.record.code,row.code);
    assert.ok(entry?.resources.some(resource=>isArchiveQuestionPaper(resource)));
    assert.ok(entry?.resources.every(resource=>resource.href.includes("/2003/") || resource.href.includes("past-papers.html")));
    assert.ok(row.resources.filter(doc=>doc.label.includes("Paper insert or companion")).every(doc=>!isArchiveQuestionPaper(doc)));
    assert.ok(row.resources.every(doc=>doc.href.startsWith("https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/")));
  }
  for (const [key, docs] of Object.entries(supplements)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category,subject);
    assert.ok(entry);
    assert.ok(docs.every(doc=>entry.resources.some(r=>r.href===doc.href)));
    for (const doc of docs.filter(doc=>doc.label.includes("Paper companion"))) assert.ok(!isArchiveQuestionPaper(doc));
  }
});
