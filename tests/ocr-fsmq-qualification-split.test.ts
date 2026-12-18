import test from "node:test";
import assert from "node:assert/strict";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { archiveSittingKey, isExamSitting, readArchiveSelection } from "../src/lib/paperPractice";
import { resolveSubjectForLevel } from "../src/lib/subjects";
import { ocrFoundations, ocrFsmqRouting, ocrFoundationsSpecification } from "../src/lib/paperArchives/ocrFsmqRoutes";

test("the archive presents historic 6989 separately from both 6993 specifications", () => {
  const advanced=getExactPastPapers("level-3","additional-maths","ocr")!;
  const intermediate=getExactPastPapers("level-2","foundations-of-advanced-mathematics","ocr")!;
  assert.ok(advanced.papers.every(p=>p.code==="6993/01"));
  assert.ok(intermediate.papers.every(p=>p.code==="6989/01" && p.legacy && p.maxMarks===40));
  assert.equal(intermediate.legacySource?.url,ocrFoundationsSpecification);
  assert.equal(intermediate.papers.filter(p=>p.questionPaper).length,4);
  assert.equal(intermediate.papers.filter(p=>p.year===2018).length,2);
  assert.deepEqual(advanced.papers.filter(p=>p.legacy&&!p.modified&&p.questionPaper&&isExamSitting(archiveSittingKey(p))).map(p=>p.year).sort(),
    Array.from({length:16},(_,i)=>2003+i));
  assert.ok(advanced.papers.some(p=>p.legacy&&p.kind==="specimen"&&p.year===2002));
  assert.ok(advanced.papers.some(p=>!p.legacy&&p.year===2019));
  assert.ok(advanced.papers.some(p=>!p.legacy&&p.kind==="practice"&&!p.questionPaper));
  assert.ok(!resolveSubjectForLevel("level-2","foundations-of-advanced-mathematics"));
  assert.equal(ocrFsmqRouting[2].href,ocrFoundations+"/past-papers");
  assert.equal(readArchiveSelection(new URLSearchParams(),intermediate.papers).legacy,true);
  assert.equal(readArchiveSelection(new URLSearchParams("spec=legacy"),advanced.papers).legacy,true);
  assert.equal(readArchiveSelection(new URLSearchParams("spec=current"),advanced.papers).legacy,false);
});
