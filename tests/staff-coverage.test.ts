import assert from "node:assert/strict";
import { test } from "node:test";
import type { PastPaper } from "../src/lib/pastPapers";
import { summariseCoverage } from "../src/lib/staffCoverage";

const paper: PastPaper = { year: 2025, session: "June 2025", group: "Paper 1", title: "Paper 1", questionPaper: "https://board.example/paper.pdf" };
test("page links, related PDFs, and specimens aren't counted as direct specs or recent papers",()=>{
  const result = summariseCoverage([
    {label:"Qualification page",url:"https://board.example/course"},
    {label:"Related full course",url:"https://board.example/other.pdf"},
    {label:"Specimen paper",url:"https://board.example/specimen.pdf"},
  ], [{...paper,kind:"sample"},{...paper,modified:true},{...paper,legacy:true},{...paper,assessmentType:"coursework"},{...paper,year:2027}],2026);
  assert.equal(result.specCount,3); assert.equal(result.spec,undefined); assert.equal(result.recentCount,0);
});
test("only known recent rows raise exact file gaps and duplicates don't hide attachments",()=>{
  const result = summariseCoverage([{label:"Syllabus",url:"https://board.example/syllabus.pdf?download=true"}],[
    paper,{...paper,markScheme:"/archive/ms.pdf"},
    {...paper,title:"Paper 2",group:"Paper 2"},
    {...paper,title:"Paper 3",group:"Paper 3",questionPaper:undefined,markScheme:"https://board.example/ms.pdf"},
    {...paper,title:"Older paper",year:2018,session:"June 2018"},
    {...paper,title:"Unlinked entry",questionPaper:undefined},
  ],2026);
  assert.equal(result.spec?.label,"Syllabus"); assert.equal(result.latest,"June 2025"); assert.equal(result.recentCount,2);
  assert.deepEqual(result.missingSchemes.map(row=>row.title),["Paper 2"]);
  assert.deepEqual(result.missingPapers.map(row=>row.title),["Paper 3"]);
});
