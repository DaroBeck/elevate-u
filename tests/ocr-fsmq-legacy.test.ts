import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { downloadableHostedPdf, paperPackFiles } from "../src/lib/paperPack";
import { officialPaperLink } from "../src/lib/studyWorkspace";
import { ocrFsmq } from "../src/lib/paperArchives/ocrFsmq";

test("all 18 verified OCR files map to the correct June legacy document", () => {
  const records = ocrFsmq.papers.filter(p => p.legacy && !p.modified && !p.kind);
  const files = new Set<string>();
  const type = [["question-paper", "questionPaper"], ["mark-scheme", "markScheme"], ["examiners-report", "examinerReport"]] as const;
  for (const p of records) {
    const verify = (kind: string, url: string | undefined) => {
      if (!url?.startsWith("/past-papers/ocr-fsmq/legacy/")) return;
      const file = `june-${p.year}-${kind}.pdf`;
      assert.equal(url, "/past-papers/ocr-fsmq/legacy/" + file);
      assert.ok(!files.has(file));
      assert.equal(readFileSync("public" + url).subarray(0, 5).toString(), "%PDF-");
      files.add(file);
    };
    for (const [kind, key] of type) verify(kind, p[key]);
    for (const attachment of p.extras ?? []) if (attachment.label === "Printed answer book") verify("printed-answer-book", attachment.url);
    assert.equal(p.session, `June ${p.year}`);
  }
  assert.equal(files.size, 18);
  assert.deepEqual([...files].sort(), readdirSync("public/past-papers/ocr-fsmq/legacy").sort());
  const year = (year: number) => records.filter(p => p.year === year);
  for (const n of [2012, 2013, 2014, 2015]) {
    assert.equal(year(n).length, 1);
    const [paper] = year(n);
    assert.ok(paper.questionPaper && paper.markScheme && paper.examinerReport && paper.extras?.length);
    assert.equal(paper.durationMinutes, 120);
  }
  for (const n of [2009, 2010, 2011]) {
    const [paper] = year(n);
    assert.ok(paper.examinerReport && !paper.questionPaper && !paper.durationMinutes);
  }
  assert.equal(year(2008).length, 0);
  assert.ok(ocrFsmq.papers.some(p => p.legacy && p.kind === "specimen" && p.year === 2002));
  assert.ok(ocrFsmq.papers.some(p => !p.legacy && p.year === 2026 && !p.questionPaper));
});


test("legacy originals work with the timed viewer and spoiler-safe downloads", () => {
  const paper = ocrFsmq.papers.find(p => p.year === 2013)!;
  const pack = paperPackFiles([paper]);
  assert.equal(pack.length, 4);
  assert.ok(pack.every(p => p.hosted));
  assert.equal(officialPaperLink(paper.questionPaper), paper.questionPaper);
  const questions = paperPackFiles([paper], "questions");
  assert.equal(questions.length, 1);
  assert.match(questions[0].url, /june-2013-question-paper\.pdf$/);
  assert.equal(officialPaperLink("/api/staff"), undefined);
  const trusted = "https://elevate-u-one.vercel.app";
  assert.equal(downloadableHostedPdf(trusted + "/api/staff"), undefined);
  assert.equal(downloadableHostedPdf(trusted + paper.questionPaper + "?token=1"), undefined);
  assert.equal(downloadableHostedPdf("https://example.com" + paper.questionPaper), undefined);
});
