import assert from "node:assert/strict";
import test from "node:test";
import current from "../src/lib/paperArchives/addons/btec-verified-public-resources-dec22.json";
import specs from "../src/lib/paperArchives/addons/btec-verified-specifications-dec22.json";
import retired from "../src/lib/paperArchives/addons/btec-verified-retired-resources-dec22.json";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import type { SubjectPastPapers } from "../src/lib/pastPapers";
import { getSpecificationDocs } from "../src/lib/specifications";
import { examBoardsFor, resolveSubjectForLevel, type Level } from "../src/lib/subjects";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

function officialAsset(raw: string) {
  const u = new URL(raw);
  assert.equal(u.protocol, "https:");
  assert.equal(u.hostname, "qualifications.pearson.com");
  assert.match(u.pathname, /^\/content\/dam\/(?:pdf|zip)\/.+\.(?:pdf|zip)$/i);
  return decodeURIComponent(u.pathname).toLowerCase();
}

test("net-new public BTEC assets appear on the exact existing qualification routes", () => {
  const paths = new Set<string>();
  const count = (href: string) => {
    const key = officialAsset(href);
    assert.ok(!paths.has(key), "duplicated across the new batch: " + href);
    paths.add(key);
  };
  for (const [route, data] of Object.entries(current as Record<string, SubjectPastPapers>)) {
    const [level, subject, board] = route.split("/");
    const actualSubject = resolveSubjectForLevel(level as Level, subject);
    // The public batch must not re-enable paused qualifications.
    assert.ok(actualSubject && examBoardsFor(level as Level, actualSubject).some(b => b.code === board), route);
    const loaded = getExactPastPapers(level, subject, board);
    assert.ok(loaded, route);
    for (const p of data.papers) {
      assert.ok(p.year <= 2025);
      assert.ok(p.questionPaper && p.questionPaperOutboundOnly);
      count(p.questionPaper);
      assert.ok(loaded.papers.some(x => x.questionPaper === p.questionPaper), p.questionPaper);
      if (p.markScheme) count(p.markScheme);
      if (p.examinerReport) count(p.examinerReport);
      if (/\.zip$/i.test(p.questionPaper)) assert.equal(p.modified, true);
    }
    for (const x of data.collections ?? []) {
      count(x.url);
      assert.ok(loaded.collections?.some(item => item.url === x.url), x.url);
    }
  }
  for (const [route, data] of Object.entries(specs)) {
    const [level, subject, board] = route.split("/");
    const loaded = getSpecificationDocs(level, subject, board);
    for (const spec of data) {
      count(spec.url);
      assert.ok(loaded.some(x => x.url === spec.url), spec.url);
    }
  }
  for (const [route, documents] of Object.entries(retired)) {
    const [group, subject] = route.split("/");
    const loaded = getArchiveResourceEntry(group, subject);
    assert.equal(loaded?.group.classification, "superseded-specification", route);
    for (const doc of documents) {
      count(doc.href);
      assert.ok(loaded?.resources.some(x => x.href === doc.href), doc.href);
      if (/\.zip$/i.test(doc.href)) assert.equal(isArchiveQuestionPaper(doc), false, doc.href);
    }
  }
  assert.ok(paths.size >= 45, "expected a substantial verified release");
});
