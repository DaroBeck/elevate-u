import assert from "node:assert/strict";
import { test } from "node:test";
import sqa from "../src/lib/paperArchives/addons/scottish-standard-grade-backfill.json";
import retiredAp from "../src/lib/paperArchives/addons/ap-retired-document-links.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial } from "../src/lib/withdrawnQualificationResources";

test("reviewed Standard Grade backfill stays on the exact withdrawn course and does not count schemes as papers", () => {
  const seen = new Set<string>();
  for (const [key, docs] of Object.entries(sqa)) {
    const [category, subject] = key.split("/");
    assert.equal(category, "scottish-standard-grade");
    const entry = getArchiveResourceEntry(category, subject);
    assert.ok(entry, key);
    for (const doc of docs) {
      assert.ok(entry.resources.some(item => item.href.replace("://www.freeexampapers.com/", "://freeexampapers.com/") === doc.href.replace("://www.freeexampapers.com/", "://freeexampapers.com/")), doc.href);
      assert.match(doc.label, /^20(?:0\d|1[0-3]) · /);
      assert.ok(isExamMaterial(doc));
      assert.equal(isArchiveQuestionPaper(doc), /question paper/.test(doc.label));
      assert.ok(!seen.has(doc.href), doc.href);
      seen.add(doc.href);
    }
  }
});

test("retired College Board links are not counted while surviving official papers remain", () => {
  const oldLinks = new Set<string>(retiredAp.confirmed);
  for (const subject of ["ap-physics-b", "ap-computer-science-ab", "ap-latin-literature"]) {
    const entry = getArchiveResourceEntry("ap", subject);
    assert.ok(entry);
    assert.ok(entry.hasRetiredApAssets);
    assert.ok(entry.resources.every(({href}) => !oldLinks.has(href)));
  }
  const physics = getArchiveResourceEntry("ap", "ap-physics-b");
  assert.ok(physics?.resources.some(item => item.label.startsWith("2000") && isArchiveQuestionPaper(item)));
  const cs = getArchiveResourceEntry("ap", "ap-computer-science-ab");
  assert.ok(cs?.resources.some(item => item.label.startsWith("2003") && isArchiveQuestionPaper(item)));
});

test("Edexcel History A and B are both present in the live catalogue shape with matching scheme and availability", async () => {
  const { getExactPastPapers } = await import("../src/lib/paperCatalog");
  const { verifiedLegacySupport } = await import("../src/lib/paperArchives/freeExamPapersArchive");
  const result = getExactPastPapers("gcse", "history", "edexcel");
  const june = result?.papers.filter(paper => paper.session === "June 2017" && paper.legacy && /^5HA|^5HB/i.test(paper.code ?? "")) ?? [];
  assert.ok(june.some(paper => /^5HA/i.test(paper.code ?? "") && paper.questionPaper && paper.markScheme));
  assert.ok(june.some(paper => /^5HB/i.test(paper.code ?? "") && paper.questionPaper && paper.markScheme));
  assert.ok(june.some(paper => paper.documentAvailability?.examinerReport?.state === "not-released" && !paper.examinerReport));
  assert.ok(verifiedLegacySupport("gcse/history/edexcel").some(link => /History/i.test(link.label)));
  assert.ok(verifiedLegacySupport("gcse/history/aqa").every(link => !link.href.includes("qualifications.pearson.com")));
});

test("OCR Critical Thinking keeps real June 2016 questions and schemes separate from paper inserts", () => {
  const resource = getArchiveResourceEntry("gce-england", "critical-thinking");
  assert.ok(resource);
  for (const code of ["F501", "F502", "F503", "F504"]) {
    const rows = resource.resources.filter(({label}) => label.includes(code) && label.includes("June 2016"));
    assert.ok(rows.some(item => isArchiveQuestionPaper(item)), code + " question paper");
    assert.ok(rows.some(item => item.label.includes("mark scheme") && !isArchiveQuestionPaper(item)), code + " mark scheme");
    assert.ok(rows.filter(item => item.label.includes("paper insert")).every(item => !isArchiveQuestionPaper(item)));
  }
  const world = getArchiveResourceEntry("gce-england", "world-development");
  assert.ok(world?.resources.some(item => item.label.includes("January 2013") && item.label.includes("1393/01") && isArchiveQuestionPaper(item)));
});
