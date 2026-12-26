// Verification provenance (24 Dec 2026): Pearson's public, official course-materials
// search index explicitly marked each selected document gating:false; direct publisher
// URLs returned unauthenticated PDF or ZIP file bytes and no secure-path redirects.
// Pearson policy: https://qualifications.pearson.com/content/dam/pdf/Support/policies-for-centres-learners-and-employees/qualification-assessment-publication-policy.pdf#page=4
// permits open access after 12 months. All dated selected exam sessions end by 2024;
// generic secure tags or undated silver-tagged support documents were withheld.
// A residual historical silver metadata tag alone is not the present effective lock.
import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
import type { ArchiveResource } from "../src/lib/withdrawnQualificationCatalogue";

const directory = path.join(process.cwd(), "src/lib/paperArchives/addons");
const files = readdirSync(directory).filter(name => /^pearson-(?:(?:gcse|gce)-archive|deeper-(?:gcse|gce|igcse|ial))-dec24-\d+\.json$/.test(name));

test("verified pre-reform Pearson papers are distinct public documents on the exact archive subjects", () => {
  assert.ok(files.length > 0);
  const unique = new Set<string>();
  for (const file of files) {
    const rows = JSON.parse(readFileSync(path.join(directory, file), "utf8")) as Record<string, ArchiveResource[]>;
    for (const [route, docs] of Object.entries(rows)) {
      const [category, subject] = route.split("/");
      const entry = getArchiveResourceEntry(category, subject);
      assert.ok(entry, route);
      for (const doc of docs) {
        const url = new URL(doc.href);
        assert.equal(url.hostname, "qualifications.pearson.com");
        const decoded = decodeURIComponent(url.pathname);
        assert.ok(!unique.has(decoded.toLowerCase()), decoded);
        unique.add(decoded.toLowerCase());
        assert.match(decoded, /^\/content\/dam\/pdf\/(?:GCSE|A Level|A-Level|International GCSE|International Advanced Level)\/.*\.pdf$/i);
        assert.doesNotMatch(decoded, /\/secure\//i);
        assert.match(doc.label, /^Pearson Edexcel · (?:Question paper|Mark scheme|Examiner report|Specification|Paper insert or companion)/);
        if (!doc.label.startsWith("Pearson Edexcel · Specification")) assert.match(doc.label, / · [A-Za-z]+ 20(?:0\d|1\d|20)/);
        if (/Mark scheme|Examiner report|Specification|Paper insert or companion/i.test(doc.label.split(" · ")[1])) assert.ok(!isArchiveQuestionPaper(doc));
        assert.ok(entry.resources.some(resource => resource.href === doc.href), doc.href);
      }
    }
  }
});
