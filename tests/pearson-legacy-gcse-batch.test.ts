import assert from "node:assert/strict";
import { test } from "node:test";
import catalogue from "../src/lib/paperArchives/gcse/edexcel.json";
import paperData from "../src/lib/paperArchives/addons/pearson-gcse-pre-reform-papers.json";
import supportData from "../src/lib/paperArchives/addons/pearson-gcse-legacy-support.json";
import { mergeVerifiedLegacyDocuments } from "../src/lib/paperArchives/mergeLegacyDocuments";
import { pastPaperKey, type PastPaper, type SubjectPastPapers } from "../src/lib/pastPapers";

const officialPdf = /^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\/GCSE\/[\w%\-./]+\.pdf$/;
const archive = paperData as Readonly<Record<string, readonly PastPaper[]>>;
const paperIdentity = (p: PastPaper) => `${p.session}|${p.code?.replace(/[^A-Za-z0-9]/g,"").toUpperCase()}`;

test("pre-reform records have distinct exact routes, archive papers, and publisher documents", () => {
  const official = new Set<string>();
  let qp = 0, ms = 0, er = 0, explicitlyNotReleased = 0;
  for (const [key, rows] of Object.entries(archive)) {
    assert.ok(Object.hasOwn(catalogue,key), key);
    const historic = new Set<string>();
    const core = (catalogue as Record<string, SubjectPastPapers>)[key];
    const existing = new Set(core.papers.map(paperIdentity));
    for (const row of rows) {
      assert.equal(row.legacy, true);
      assert.match(row.session, new RegExp(`^(June|January) ${row.year}$`));
      assert.ok(row.year <= 2018);
      const id = paperIdentity(row);
      assert.ok(!historic.has(id), `${key} duplicate batch row ${id}`);
      assert.ok(!existing.has(id), `${key} duplicate core row ${id}`);
      historic.add(id);
      if (row.questionPaper) { qp++; assert.match(row.questionPaper,officialPdf); official.add(row.questionPaper); }
      if (row.markScheme) { ms++; assert.match(row.markScheme,officialPdf); official.add(row.markScheme); }
      if (row.examinerReport) { er++; assert.match(row.examinerReport,officialPdf); official.add(row.examinerReport); }
      const status = row.documentAvailability?.examinerReport;
      if (status) {
        explicitlyNotReleased++;
        assert.equal(row.examinerReport, undefined);
        assert.equal(status.state,"not-released");
        assert.match(status.source,officialPdf);
      }
      assert.ok(row.questionPaper || row.markScheme || row.examinerReport);
    }
  }
  assert.deepEqual([qp, ms, er, explicitlyNotReleased, official.size], [105, 81, 62, 17, 248]);
});

test("legacy support shows verified sources on exact current routes without duplicating support within a route", () => {
  const official = new Set<string>();
  for (const [key, links] of Object.entries(supportData)) {
    assert.ok(Object.hasOwn(catalogue,key), key);
    const seen = new Set<string>();
    for (const { label, href } of links) {
      assert.ok(label.trim());
      assert.match(href,officialPdf);
      assert.ok(!seen.has(href));
      seen.add(href);
      official.add(href);
    }
  }
  assert.equal(Object.keys(supportData).length,21);
  assert.equal(official.size,27);
});

test("merging exact legacy components does not replace a student's existing paper key", () => {
  const key = "gcse/physical-education/edexcel";
  const existing = (catalogue as Record<string, SubjectPastPapers>)[key];
  const merged = mergeVerifiedLegacyDocuments(existing, archive[key]);
  assert.equal(merged?.papers.length, existing.papers.length + 7);
  assert.deepEqual(merged?.papers.slice(0,existing.papers.length).map(pastPaperKey),existing.papers.map(pastPaperKey));
  assert.ok(merged?.papers.find(p => p.session === "June 2017" && p.code === "5PE01/01")?.documentAvailability?.examinerReport);
});
