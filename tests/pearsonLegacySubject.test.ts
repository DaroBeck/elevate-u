import test from "node:test";
import assert from "node:assert/strict";
import { getExactPastPapers, getPastPapers } from "../src/lib/paperCatalog";
import { pastPaperKey } from "../src/lib/pastPapers";

const courses = [
  ["biology","edexcel-a"], ["chemistry","edexcel"], ["physics","edexcel"], ["geography","edexcel"],
  ["economics","edexcel-a"], ["business","edexcel"], ["psychology","edexcel"], ["politics","edexcel"],
] as const;

test("all eight exact Pearson archive routes have AS and A historical papers without repeating files", () => {
  for (const [subject,board] of courses) {
    const as = getExactPastPapers("as-level",subject,board)!.papers.filter(row => row.legacy);
    const combined = getPastPapers("a-level",subject,board)!.papers.filter(row => row.legacy);
    assert.ok(as.length>0 && as.every(row => row.qualificationLevel === "as-level"));
    assert.ok(combined.some(row => row.qualificationLevel === "a-level"));
    const questionPapers = combined.flatMap(row => row.questionPaper ? [row.questionPaper] : []);
    assert.equal(new Set(questionPapers).size, questionPapers.length);
    // A sitting can still have genuine publisher companions when its question paper is not publicly available.
    assert.ok(combined.every(row => row.questionPaper || row.markScheme || row.examinerReport));
    assert.ok(combined.every(row => row.year < 2020));
  }
  const biologyB = getPastPapers("a-level","biology","edexcel-b")!;
  assert.ok(!biologyB.papers.some(row => row.legacy && row.code?.startsWith("6BI")));
});

test("legacy Physics retains all base attempt keys and Government/Politics options stay separate", () => {
  const physics = getPastPapers("a-level","physics","edexcel")!;
  for (const code of ["6PH01","6PH02","6PH04","6PH05"]) {
    const old = {year:2017,session:"June 2017",group:"Legacy "+code,title:"Legacy "+code,code,legacy:true};
    // Check against the known stored key of the existing legacy component.
    assert.ok(physics.papers.some(row => pastPaperKey(row) === pastPaperKey(old)));
  }
  const politics = getPastPapers("a-level","politics","edexcel")!.papers.filter(row => row.legacy);
  assert.ok(politics.some(row => row.code === "6GP03/3A"));
  assert.ok(politics.some(row => row.code === "6GP03/3B"));
  assert.equal(new Set(politics.map(pastPaperKey)).size,politics.length);
});
