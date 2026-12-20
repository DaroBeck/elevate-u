import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { archiveSittingKey } from "../src/lib/paperPractice";
import { downloadableHostedPdf, paperPackFiles } from "../src/lib/paperPack";
import { officialPaperLink } from "../src/lib/studyWorkspace";
import { ocrFsmq } from "../src/lib/paperArchives/ocrFsmq";

test("all 40 hosted OCR files map to the correct June legacy document", () => {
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
    for (const attachment of p.extras ?? []) if (/printed answer book/i.test(attachment.label)) verify("printed-answer-book", attachment.url);
    assert.equal(p.session, `June ${p.year}`);
  }
  assert.equal(files.size, 40);
  assert.deepEqual([...files].sort(), readdirSync("public/past-papers/ocr-fsmq/legacy").sort());
  const year = (year: number) => records.filter(p => p.year === year);
  assert.equal(records.length,16);
  for (let n=2003;n<=2018;n++){
    assert.equal(year(n).length,1);
    const [paper]=year(n);
    assert.ok(paper.questionPaper && paper.markScheme);
    assert.equal(Boolean(paper.examinerReport),n!==2008);
    const booklet=paper.extras?.find(x=>/printed answer book/i.test(x.label));
    assert.equal(Boolean(booklet),n>=2009);
    if(n===2009||n===2010) assert.equal(booklet?.label,"Specimen printed answer book");
    assert.equal(paper.durationMinutes,120);
  }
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


test("early question PDFs contain only the original question pages", async () => {
  for(const [year,pages] of [[2003,5],[2004,6],[2005,5],[2006,8],[2007,8],[2008,8]]){
    const expected=ocrFsmq.papers.find(p=>p.year===year && p.legacy)!;
    const doc=await PDFDocument.load(readFileSync("public"+expected.questionPaper));
    assert.equal(doc.getPageCount(),pages);
    assert.equal(paperPackFiles([expected],"questions").length,1);
  }
});

test("current teacher-only practice sets are not exam sittings or public PDFs", () => {
  const sets=ocrFsmq.papers.filter(p=>p.kind==="practice");
  assert.equal(sets.length,2);
  for(const paper of sets){
    assert.equal(archiveSittingKey(paper),"practice");
    assert.ok(!paper.legacy && !paper.questionPaper && !paper.markScheme);
    assert.equal(paper.documentAvailability?.questionPaper?.state,"not-released");
    assert.equal(paper.extras?.[0].url,"https://teachcambridge.org/");
  }
  assert.equal(existsSync("public/past-papers/ocr-fsmq/practice"),false);
});
