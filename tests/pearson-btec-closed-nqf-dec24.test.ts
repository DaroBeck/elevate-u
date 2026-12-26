// Verification provenance (24 Dec 2026): Pearson's public, official course-materials
// search index explicitly marked each selected document gating:false; direct publisher
// URLs returned unauthenticated PDF or ZIP file bytes and no secure-path redirects.
// Pearson policy: https://qualifications.pearson.com/content/dam/pdf/Support/policies-for-centres-learners-and-employees/qualification-assessment-publication-policy.pdf#page=4
// permits open access after 12 months. All dated selected exam sessions end by 2024;
// generic secure tags or undated silver-tagged support documents were withheld.
// A residual historical silver metadata tag alone is not the present effective lock.
import assert from "node:assert/strict";
import test from "node:test";
import { archiveResourceCollections, archiveSubjectKey, getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
import closed from "../src/lib/paperArchives/addons/pearson-btec-closed-nqf-dec24.json";
import supplement from "../src/lib/paperArchives/addons/pearson-btec-legacy-supplement-dec24.json";
import { addedQualifications } from "../src/lib/qualificationAdditions";

const normalized = (link: string) => decodeURIComponent(link).split(/[?#]/)[0].toLowerCase();
const documents = [...closed.flatMap(group => group.records.flatMap(record => record.resources)), ...Object.values(supplement).flat()];

test("Pearson closed NQF sizes are archive-only, with exact registration and certification scope", () => {
  const group = archiveResourceCollections.find(g => g.id === "pearson-btec-firsts-closed-nqf");
  assert.ok(group && group.classification === "closed-to-new-enrolments");
  assert.ok(group.records.length >= 4);
  for (const record of group.records) {
    assert.ok(record.code && record.date?.startsWith("Last registration:") && record.detail?.includes("Final certification:"));
    assert.ok(record.source?.startsWith("https://qualifications.pearson.com/en/qualifications/btec-firsts/"));
    const entry = getArchiveResourceEntry(group.id, archiveSubjectKey(record));
    assert.ok(entry && entry.resources.length === record.resources?.length, record.title);
  }
  assert.ok(group.records.some(r => r.code?.includes("600/4782/3") && r.title.includes("Award only")));
  assert.ok(!group.records.some(r => r.title === "Animal Care" || r.title === "Engineering")); // registration remains open
  assert.ok(!addedQualifications.some(r => /BTEC Firsts?|First Award/i.test(r.subject)));
});

test("Pearson legacy additions are publicly accessible PDF/ZIP links in their exact archive route", () => {
  const unique = new Set<string>();
  for (const doc of documents) {
    const url = new URL(doc.href);
    assert.equal(url.hostname, "qualifications.pearson.com");
    assert.match(url.pathname.toLowerCase(), /^\/content\/dam\/pdf\/.*\.(pdf|zip)$/);
    assert.ok(!url.pathname.toLowerCase().includes("/secure/"));
    assert.ok(!unique.has(normalized(doc.href)), doc.href);
    unique.add(normalized(doc.href));
    if (url.pathname.toLowerCase().endsWith(".zip")) assert.ok(!isArchiveQuestionPaper(doc));
    if (/Mark scheme|Examiner report/i.test(doc.label)) assert.ok(!isArchiveQuestionPaper(doc));
  }
  for (const [key, rows] of Object.entries(supplement)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    assert.ok(entry, key);
    assert.ok(rows.every(doc => entry.resources.some(result => result.href === doc.href)), key);
  }
});
