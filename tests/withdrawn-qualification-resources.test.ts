import assert from "node:assert/strict";
import { test } from "node:test";
import {
  archiveCategoryPath, archiveDirectoryEntries, archiveResourcePath, getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial,
} from "../src/lib/withdrawnQualificationResources";

test("every listed archive record gets its own stable Resources path", () => {
  const paths = new Set<string>();
  for (const group of archiveDirectoryEntries()) {
    assert.ok(group.records.length && archiveCategoryPath(group.id).endsWith(`#${group.id}`));
    for (const record of group.records) {
      const entry = getArchiveResourceEntry(group.id, record.subject);
      assert.ok(entry, group.id + "/" + record.subject);
      assert.equal(entry.record.title, record.title);
      assert.equal(entry.path, archiveResourcePath(group.id, record.subject));
      assert.equal(paths.has(entry.path), false, entry.path);
      paths.add(entry.path);
      assert.equal(record.hasMaterials, !!entry.resources.length);
    }
  }
  assert.ok(paths.size > 300);
  assert.equal(getArchiveResourceEntry("aea","mathematics"),null);
  assert.equal(getArchiveResourceEntry("not-a-category","biology"),null);
});

test("resources separate the exact subject, syllabus and exam materials", () => {
  const a = getArchiveResourceEntry("pre-u", "mathematics")!;
  assert.equal(a.code, "9794");
  assert.ok(a.resources.some(resource => isExamMaterial(resource) && /565675/.test(resource.href)));
  assert.ok(a.resources.some(resource => !isExamMaterial(resource) && /576697/.test(resource.href)));
  const h = getArchiveResourceEntry("aea","history")!;
  assert.equal(h.code,"9846");
  assert.ok(h.resources.some(resource => isExamMaterial(resource) && /2005 question paper/.test(resource.label)));
  const f = getArchiveResourceEntry("fsmq","foundations-of-advanced-mathematics-mei")!;
  assert.ok(f.resources.some(resource => isExamMaterial(resource) && resource.href.endsWith("/ocr/past-papers")));
  assert.equal(new Set(a.resources.map(r => r.href)).size,a.resources.length);
});

test("historical categories use actual subject rows and don't substitute current resources", () => {
  assert.ok(getArchiveResourceEntry("scottish-standard-grade","chemistry"));
  assert.ok(getArchiveResourceEntry("scottish-intermediate-2","mathematics")?.resources.some(r=>/Maths.Int2.SQP/.test(r.href)));
  assert.ok(getArchiveResourceEntry("domestic-o-level","history")?.resources.some(r=>/sample-exam-material\/history/.test(r.href)));
  assert.ok(getArchiveResourceEntry("scottish-access-3","english")?.resources.some(r => /English_Access_3/.test(r.href)));
  assert.equal(getArchiveResourceEntry("gcse-england","mathematics"),null);
});


test("archive coverage counts question papers and specimens without counting indexes or mark schemes", () => {
  const entries = archiveDirectoryEntries();
  const get = (g: string, s: string) => entries.find(page => page.id === g)?.records.find(subject => subject.subject === s);
  assert.ok((get("domestic-o-level","history")?.questionPaperCount ?? 0) >= 4);
  assert.ok((get("principal-learning","engineering")?.questionPaperCount ?? 0) >= 5);
  assert.ok((get("cambridge-international","igcse-physical-science")?.questionPaperCount ?? 0) >= 6);
  assert.equal(get("scottish-access-3","english")?.questionPaperCount, 0);
  assert.equal(get("cse","mathematics")?.questionPaperCount, 0);
  assert.ok(!isArchiveQuestionPaper({label:"Official past papers",href:"https://example.org/past-papers/"}));
  assert.ok(!isArchiveQuestionPaper({label:"Paper 1 specimen mark scheme",href:"https://example.org/official.pdf"}));
  assert.ok(isArchiveQuestionPaper({label:"ITGS specimen papers and mark schemes",href:"https://example.org/official.pdf"}));
});

test("only cleared Ofqual criteria resolve to site-hosted, attributed PDFs", () => {
  const diploma = getArchiveResourceEntry("14-19-diploma", "engineering")!;
  const pathway = getArchiveResourceEntry("principal-learning", "engineering")!;
  const hosted = diploma.resources.find(r => r.href === "/archive-documents/ofqual-2011/engineering.pdf");
  if (!hosted?.attribution) assert.fail("hosted PDF needs the original publisher and licence");
  assert.ok(hosted.attribution.source.endsWith("11-10-17-criteria-diploma-in-engineering.pdf"));
  assert.match(hosted.attribution.licence, /open-government-licence/);
  assert.ok(pathway.resources.some(r => r.href === hosted.href));
  assert.ok(pathway.resources.some(r => r.href.startsWith("https://qualifications.pearson.com") && isArchiveQuestionPaper(r)));
  assert.equal(diploma.resources.filter(r => r.href.startsWith("/archive-documents/")).length, 1);
});
