import test from "node:test";
import assert from "node:assert/strict";
import { questionPdfPage, type BankQuestionRef } from "../src/lib/questionBankIndex";
import { getIndexedQuestionRefs, indexedQuestionRoutes } from "../src/lib/questionBankIndexed";
import { inspectBankQuality } from "../src/lib/questionBankQuality";

const page="/gcse/biology/aqa/question-bank";
const source="https://example.invalid/qp.pdf";
const seed:BankQuestionRef={
  id:"q1",paperId:":Paper 1",paperCode:"8461/1H",year:2025,sitting:"June 2025",
  ref:"1(a)",marks:2,title:"Explain why.",preview:"Explain why.",format:"structured",
  skills:[],codes:["4.1"],questionPage:2,contextPage:2,schemePage:3,
  questionPdf:source,schemePdf:"https://example.invalid/ms.pdf",
  images:{base:"https://example.invalid/",question:[["one",987,180]],stem:[["stem",987,130]],scheme:[["ms",987,200]]}
};
test("unknown source pages link to the original, never a guessed cover page",()=>{
  assert.equal(questionPdfPage(source+"#page=1",0),source);
  assert.equal(questionPdfPage(source,-1),source);
  assert.equal(questionPdfPage(source,NaN),source);
  assert.equal(questionPdfPage(source+"#page=9",4),source+"#page=4");
});
test("verified page locators remain exact and unknown source page is zero",()=>{
  let located=0, unknown=0;
  for(const route of indexedQuestionRoutes()) {
    const rows=getIndexedQuestionRefs(...route.split("/") as [string,string,string]);
    for(const row of rows){
      assert.ok(row.questionPage>=0&&row.contextPage>=0&&row.contextPage<=row.questionPage);
      assert.ok(row.schemePage>=0);
      if(row.questionPage>0) located++;
      else {
        unknown++;
        assert.equal(questionPdfPage(row.questionPdf,row.questionPage),row.questionPdf.split("#")[0]);
      }
    }
  }
  assert.ok(located>6);
  assert.ok(unknown>0);
});
test("only suspicious exact-paper or within-question crop duplicates are flagged",()=>{
  const cleanSecond={...seed,id:"q2",ref:"1(b)",images:{...seed.images!,question:[["two",987,180]] as [string,number,number][]}};
  assert.deepEqual(inspectBankQuality(page,[seed,cleanSecond],new Set(["4.1"])),[]);
  const repeated={...cleanSecond,images:{...seed.images!}};
  const found=inspectBankQuality(page,[seed,repeated]);
  assert.equal(found.filter(row=>row.id.includes("duplicate-question")).length,2);
  const sameReference={...cleanSecond,ref:seed.ref};
  assert.equal(inspectBankQuality(page,[seed,sameReference]).filter(row=>row.id.includes("duplicate-ref")).length,2);
  const alternative={...repeated,paperCode:"8461/2H"};
  assert.deepEqual(inspectBankQuality(page,[seed,alternative]),[]);
});
test("outline mismatch, duplicate stem, missing context and edge signals are review findings",()=>{
  const duplicate={...seed,images:{...seed.images!,stem:[...seed.images!.stem,...seed.images!.stem]}};
  assert.ok(inspectBankQuality(page,[duplicate]).some(row=>row.id.includes("duplicate-context")));
  const risky={...seed,codes:["unknown"],preview:"Use the graph above.",cropQuality:["one top"],images:{...seed.images!,stem:[],question:[["one",987,65]] as [string,number,number][]}};
  const findings=inspectBankQuality(page,[risky],new Set(["4.1"]));
  assert.equal(findings.length,3);
  assert.ok(findings.every(row=>row.status==="review"&&row.href===page+"?item=q1"));
  assert.deepEqual(inspectBankQuality(page,[{...risky,legacySpec:"old",images:undefined,cropQuality:undefined}],new Set(["4.1"])),[]);
});
test("AQA June 2025 Foundation Biology Q01.8 opens its actual source pages",()=>{
  const row=getIndexedQuestionRefs("gcse","biology","aqa").find(q=>q.sitting==="June 2025"&&q.paperCode==="8461/1F"&&q.ref==="01.8");
  assert.ok(row);
  assert.equal(row.questionPage,5);
  assert.equal(row.contextPage,2);
  assert.equal(row.schemePage,8);
  assert.equal(new URL(questionPdfPage(row.questionPdf,row.questionPage)).hash,"#page=5");
});
