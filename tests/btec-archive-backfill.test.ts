import assert from "node:assert/strict";
import test from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";
import { archiveResourceCollections } from "../src/lib/withdrawnQualificationResources";
import current from "../src/lib/paperArchives/addons/btec-public-papers-dec20.json";
import editions from "../src/lib/paperArchives/addons/btec-public-specifications-dec20.json";

test("released BTEC papers and direct editions appear on the exact current routes", () => {
  assert.equal(Object.keys(current).length, 9);
  assert.equal(Object.values(current).reduce((count, a) => count + a.papers.filter(p => "questionPaper" in p).length, 0), 214);
  for (const route of Object.keys(current)) {
    const [level, subject, board] = route.split("/");
    const archive = getExactPastPapers(level, subject, board)!;
    assert.ok(archive.papers.length || archive.collections?.length, route);
    for (const p of archive.papers.filter(p => p.questionPaper)) {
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
