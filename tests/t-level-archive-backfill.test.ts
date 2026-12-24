import assert from "node:assert/strict";
import test from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import current from "../src/lib/paperArchives/addons/t-levels-public-assessments-20261220.json";
import { archiveResourceCollections, getArchiveResourceEntry, archiveSubjectKey, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
import { resolveSubjectForLevel } from "../src/lib/subjects";

test("T Level papers are visible on exact already-listed courses without opening gated resources", () => {
  assert.equal(Object.keys(current).length, 11);
  for (const route of Object.keys(current)) {
    const [level, subject, board] = route.split("/");
    assert.ok(resolveSubjectForLevel("level-3", subject), route);
    const data = getExactPastPapers(level, subject, board)!;
    assert.ok(data.papers.length || data.collections?.length, route);
    for (const url of data.papers.flatMap(p => [p.questionPaper, p.markScheme, p.examinerReport]).filter(Boolean)) {
      assert.match(url!, /^https:\/\/(www\.ncfe\.org\.uk|www\.cityandguilds\.com|qualifications\.pearson\.com)\//);
      assert.doesNotMatch(url!, /\/secure\//i);
    }
  }
  const health = getExactPastPapers("level-3", "t-level-health-legacy-cohort", "ncfe")!;
  assert.ok(health.papers.some(p => p.questionPaper && p.markScheme));
  assert.equal(resolveSubjectForLevel("level-3", "t-level-healthcare-science-legacy-cohort"), undefined);
});

test("closed pathways and superseded specifications have distinct archive labels", () => {
  const closed = archiveResourceCollections.find(g => g.id === "t-levels-closed")!;
  const legacy = archiveResourceCollections.find(g => g.id === "t-level-legacy-specifications")!;
  assert.equal(closed.classification, "closed-to-new-enrolments");
  assert.equal(legacy.classification, "superseded-specification");
  assert.ok(closed.records.find(r => r.title === "Onsite Construction")?.resources?.length);
  assert.equal(closed.records.length + legacy.records.length, 10);
  for (const code of ["603/5830/0", "603/5832/4"]) {
    const record = legacy.records.find(r => r.code === code);
    assert.ok(record?.resources?.length);
    assert.ok(record.detail?.includes("Generation 1"));
    const entry = getArchiveResourceEntry(legacy.id, archiveSubjectKey(record));
    assert.ok(entry?.resources.some(r => /Specification/i.test(r.label)));
    assert.ok(entry?.resources.some(isArchiveQuestionPaper));
    assert.ok(record.resources.every(r => r.href.startsWith("https://qualifications.pearson.com/content/dam/pdf/") && !r.href.includes("/secure/")));
    assert.ok(record.resources.filter(r => r.href.endsWith(".zip")).every(r => !isArchiveQuestionPaper(r)));
  }
  for (const code of ["603/5829/4", "603/7066/X", "603/6989/9"]) {
    const record = legacy.records.find(r => r.code === code);
    assert.ok(record?.resources?.length);
    const entry = getArchiveResourceEntry(legacy.id, archiveSubjectKey(record));
    assert.ok(entry?.resources.some(r => /Specification/i.test(r.label)));
    assert.ok(record.resources.every(r => r.href.startsWith("https://www.ncfe.org.uk/") && !r.href.includes("/secure/")));
    assert.ok(record.resources.filter(r => /^Official paper insert or companion/i.test(r.label)).every(r => !isArchiveQuestionPaper(r)));
  }
  for (const label of ["2024 paper insert or companion — Paper 1", "Official paper insert or companion — 2024 Paper 1", "Pearson Edexcel · Paper insert or companion · June 2010"]) {
    assert.ok(!isArchiveQuestionPaper({href:"https://example.invalid/insert.pdf", label}));
  }
});
