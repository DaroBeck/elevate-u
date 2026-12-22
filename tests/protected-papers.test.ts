import { test } from "node:test";
import assert from "node:assert/strict";
import { reservation, paperIsReserved, isProtectedQuestion, isProtectedMistake, parseProtectedPapers, protectedPaperKey } from "../src/lib/protectedPapers";
const course="/a-level/biology/edexcel";
const paper={year:2024,session:"June 2024",group:"Paper 1",title:"Paper 1",code:"9BN0/01",questionPaper:"https://example.com/Mirror/Paper.pdf"};
const reserved=reservation(course,paper)!;
const q={questionPdf:"https://example.com/Mirror/Paper.pdf#page=3",paperCode:"9BN0/1",sitting:"June 2024"};
test("reservation matches exact PDF with page jump, and mirrored code/sitting only within a course",()=>{
  assert.equal(isProtectedQuestion([reserved],q,course),true);
  assert.equal(isProtectedQuestion([reserved],{...q,questionPdf:"https://example.com/different.pdf"},course),true);
  assert.equal(isProtectedQuestion([reserved],{...q,questionPdf:"https://example.com/different.pdf"},"/a-level/chemistry/edexcel"),false);
  assert.equal(isProtectedQuestion([reserved],{...q,questionPdf:"https://example.com/different.pdf",sitting:"October 2024"},course),false);
});
test("AS/A combined view preserves exact component selection; paired twin is protected",()=>{
  assert.equal(isProtectedQuestion([reserved],{...q,questionPdf:"https://example.com/other.pdf"},"/as-level/biology/edexcel"),true);
  assert.equal(isProtectedQuestion([reserved],{...q,questionPdf:"https://example.com/other.pdf",paperCode:"other",twin:{questionPdf:paper.questionPaper}},course),true);
});
test("mistake retries and exact archive paper keys are withheld without deleting history",()=>{
  assert.ok(isProtectedMistake([reserved],{paperUrl:q.questionPdf}));
  assert.ok(isProtectedMistake([reserved],{href:course+"/past-papers?"+new URLSearchParams({retryPaper:reserved.key})}));
  assert.ok(!isProtectedMistake([reserved],{href:course+"/past-papers?retryPaper=other"}));
});
test("reservation local storage keys isolate accounts and malformed values are ignored",()=>{
  assert.notEqual(protectedPaperKey("account-1"),protectedPaperKey("account-2"));
  assert.deepEqual(parseProtectedPapers("oops"),[]);
  assert.ok(paperIsReserved(parseProtectedPapers(JSON.stringify([reserved])),reserved));
  assert.ok(!paperIsReserved([],reserved));
});
