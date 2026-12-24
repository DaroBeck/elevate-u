import assert from "node:assert/strict";
import test from "node:test";
import domestic from "../src/lib/paperArchives/addons/verified-cambridge-domestic-historical-20261220.json";
import international from "../src/lib/paperArchives/addons/verified-cambridge-withdrawn-0610-20261220.json";
import { archiveResourceCollections, getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("Cambridge publisher archive documents land on their exact subject and qualification", () => {
  const urls = new Set<string>();
  for (const [key, { title, resources }] of Object.entries(domestic)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    assert.ok(entry, key);
    assert.equal(entry.record.title, title);
    if (category !== "domestic-o-level") assert.equal(entry.group.classification, "superseded-specification");
    for (const resource of resources) {
      assert.equal(entry.resources.filter(({ href }) => href === resource.href).length, 1);
      assert.match(resource.href, /^https:\/\/www\.cambridgeassessment\.org\.uk\/Images\//i);
      assert.equal(isArchiveQuestionPaper(resource), /\bquestion papers?\b/i.test(resource.label));
      assert.ok(!urls.has(resource.href.toLowerCase()));
      urls.add(resource.href.toLowerCase());
    }
  }
  assert.ok(urls.size > 100);
  assert.equal(archiveResourceCollections.filter(g => g.id.startsWith("legacy-cambridge-domestic-")).length, 2);
});

test("withdrawn Cambridge international companion documents keep the exact exam code and are not counted as papers", () => {
  for (const [key, resources] of Object.entries(international)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    assert.ok(entry, key);
    for (const resource of resources) {
      assert.ok(resource.label.endsWith(entry.code!) || resource.label.includes(entry.code + "/"), resource.label);
      assert.equal(entry.resources.filter(({ href }) => href === resource.href).length, 1);
      assert.equal(isArchiveQuestionPaper(resource), /\bquestion papers?\b/i.test(resource.label));
    }
  }
});

test("OCR 2010 holdings distinguish Science A from Chemistry A and retain document roles", () => {
  const find = (subject: string) => getArchiveResourceEntry("legacy-cambridge-domestic-gcse", subject)!.resources;
  const science = find("science-a");
  const chemistry = find("chemistry-a");
  assert.ok(science.some(r => r.label === "OCR · 2010 syllabus · J630"));
  assert.ok(!chemistry.some(r => /syllabus · J630/.test(r.label)));
  assert.ok(chemistry.some(r => r.label.includes("mark scheme · J634")));
  const physics = find("physics-a");
  const markScheme = physics.find(r => r.href.endsWith("2010j-physicsa-gcse-markscheme.pdf"));
  assert.ok(markScheme?.label.includes("mark scheme · J635"));
  assert.equal(isArchiveQuestionPaper(markScheme!), false);
  // The publisher now exposes the J635 collected question-paper
  // file (cover identifies the June 2010 sitting and units A331–A333).
  const questionPaper=physics.find(r=>r.href.endsWith("2010j-physicsa-gcse-questionpaper.pdf"));
  assert.ok(questionPaper?.label.includes("question paper · J635"));
  assert.equal(isArchiveQuestionPaper(questionPaper!),true);
});
