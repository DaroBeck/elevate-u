import assert from "node:assert/strict";
import test from "node:test";
import { canTimeArchivePaper } from "../src/lib/paperPractice";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";
import { archiveResourceCollections, getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
import current from "../src/lib/paperArchives/addons/btec-public-papers-dec20.json";
import editions from "../src/lib/paperArchives/addons/btec-public-specifications-dec20.json";

test("released BTEC papers and direct editions appear on the exact current routes", () => {
  assert.equal(Object.keys(current).length, 9);
  assert.equal(Object.values(current).reduce((count, a) => count + a.papers.filter(p => "questionPaper" in p).length, 0), 214);
  for (const route of Object.keys(current)) {
    const [level, subject, board] = route.split("/");
    const archive = getExactPastPapers(level, subject, board)!;
    assert.ok(archive.papers.length || archive.collections?.length, route);
    for (const p of archive.papers.filter(p => p.questionPaper && !p.modified)) {
      assert.equal(new URL(p.questionPaper!).hostname, "qualifications.pearson.com");
      assert.equal(p.questionPaperOutboundOnly, true);
      assert.notEqual(p.year, 2026, route);
    }
  }
  for (const [route, docs] of Object.entries(editions)) {
    const [level, subject, board] = route.split("/");
    const spec = getSpecificationDocs(level, subject, board);
    for (const doc of docs) assert.ok(spec.some(d => d.url === doc.url), route);
  }
});

test("old BTEC suites appear in the archive without being promoted to current courses", () => {
  for (const id of ["pearson-btec-first-generation-tech-awards","pearson-btec-nationals-qcf-2010"]) {
    const group = archiveResourceCollections.find(a => a.id === id)!;
    assert.equal(group.classification, "superseded-specification");
    assert.ok(group.records.every(record => record.resources?.length));
    assert.ok(group.records.flatMap(record => record.resources ?? []).every(r => new URL(r.href).hostname === "qualifications.pearson.com"));
  }
});

test("the January 2022 Applied Science components have their own marking documents", () => {
  const records = getExactPastPapers("level-3","btec-applied-science-national-2016","edexcel")!.papers;
  const parts = records.filter(p => p.session === "January 2022" && /^316(17|27)H\/1[BCP]$/.test(p.code ?? ""));
  assert.equal(parts.length, 6);
  assert.equal(new Set(parts.map(p => p.questionPaper)).size, 6);
  assert.equal(new Set(parts.map(p => p.markScheme)).size, 6);
  assert.ok(parts.every(p => p.questionPaper && p.markScheme));
});

test("accessibility packs are modified ZIPs, not timed exam PDFs", () => {
  const sport = getExactPastPapers("level-3", "btec-sport-national-2016", "edexcel")!;
  const packs = sport.papers.filter(p => p.modified && p.questionPaper?.endsWith(".zip"));
  assert.ok(packs.length > 0);
  assert.ok(packs.every(p => p.questionPaperLabel === "Accessibility pack (ZIP)" && !canTimeArchivePaper(p)));
});

test("legacy Sport is distinct and awards still open or certifying are excluded from closed QCF", () => {
  const tech = archiveResourceCollections.find(a => a.id === "pearson-btec-first-generation-tech-awards")!;
  const sport = tech.records.find(r => r.code === "603/0473/X");
  assert.ok(sport?.resources?.length);
  const qcf = archiveResourceCollections.find(a => a.id === "pearson-btec-nationals-qcf-2010")!;
  assert.ok(!qcf.records.some(r => ["Aviation Operations","Creative Media Production","Hospitality","Music"].includes(r.title)));
});

test("published QCF unit specifications attach to exact closed routes and do not count as past papers", () => {
  const exact = getArchiveResourceEntry("pearson-btec-nationals-qcf-2010", "applied-science");
  assert.ok(exact?.resources.some(doc => /^Unit 0?1:/i.test(doc.label) && /specification/i.test(doc.href)));
  assert.ok(exact?.resources.every(doc => !isArchiveQuestionPaper(doc)));
  const oldVehicle = archiveResourceCollections.find(g => g.id === "pearson-btec-firsts-nqf-2006");
  assert.ok(oldVehicle?.records.some(r => r.title.includes("Vehicle")));
});
