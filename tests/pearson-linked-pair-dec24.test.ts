import assert from "node:assert/strict";
import test from "node:test";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
import supplement from "../src/lib/paperArchives/addons/pearson-gcse-linked-pair-dec24.json";

test("Pearson GCSE Linked Pair Pilot routes keep the two distinct qualifications and components apart", () => {
  // Pearson confirms a final resit in June 2017:
  // https://qualifications.pearson.com/en/qualifications/edexcel-gcses/gcse-changes/resits-for-legacy-qualifications.html
  for (const [route, docs] of Object.entries(supplement)) {
    const [category, subject] = route.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    assert.ok(entry, route);
    for (const doc of docs) {
      assert.ok(entry.resources.some(r => r.href === doc.href));
      assert.match(doc.href, /^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\/GCSE\/mathematics-linked-pair-pilot\//i);
      if (doc.label.includes("Scheme of work")) {
        assert.ok(!isArchiveQuestionPaper(doc));
        continue;
      }
      assert.match(doc.label, subject.startsWith("applications") ? /5AM[12][FH]/ : /5MM[12][FH]/);
    }
    assert.ok(docs.some(isArchiveQuestionPaper));
  }
});
