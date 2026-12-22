import assert from "node:assert/strict";
import { test } from "node:test";
import { cropReportTarget, describeBankCrop } from "../src/lib/questionBankCropRecovery";
import type { BankQuestionRef } from "../src/lib/questionBankIndex";

const example: BankQuestionRef = {
  id:"as-level-biology-cambridge-2025-june-9700-21-2-a",
  paperId:"paper-21",paperCode:"9700/21",sitting:"June 2025",year:2025,qualLevel:"as-level",
  ref:"2(a)",marks:3,title:"Question 2(a)",preview:"Describe the organelle.",format:"short-answer",codes:["1.1"],skills:[],
  questionPage:4,contextPage:3,schemePage:8,
  questionPdf:"https://exam.example/paper.pdf#page=1",schemePdf:"https://exam.example/scheme.pdf",
  images:{base:"https://crops.example/bio/",stem:[["1111111111111111",700,300]],question:[["2222222222222222",650,350]],scheme:[["3333333333333333",700,500]]},
};
const second: BankQuestionRef = {...example,id:example.id.replace(/-a$/,"-b"),ref:"2(b)",questionPage:5,
  images:{...example.images!,question:[["4444444444444444",600,300]]}
};
test("crop recovery targets the owning question/context or mark scheme start",()=>{
  const parts=[example,second];
  const question=describeBankCrop(parts,"4444444444444444","question")!;
  assert.equal(question.href,"https://exam.example/paper.pdf#page=5");
  assert.equal(question.part.id,second.id);
  assert.equal(question.kind,"question");
  const context=describeBankCrop(parts,"1111111111111111","question")!;
  assert.equal(context.href,"https://exam.example/paper.pdf#page=3");
  assert.deepEqual(context.refs,["2(a)","2(b)"]);
  const scheme=describeBankCrop(parts,"3333333333333333","scheme")!;
  assert.equal(scheme.href,"https://exam.example/scheme.pdf#page=8");
  assert.match(scheme.item,/3333333333333333/);
  assert.match(scheme.details,/June 2025/);
  assert.match(scheme.details,/9700\/21/);
  assert.match(scheme.details,/Q2\(a\), Q2\(b\)/);
  assert.match(scheme.details,new RegExp(example.id));
});
test("unknown page is not presented as page 1; scheme crops are not visible as question crops",()=>{
  const unknown={...example,questionPage:0,contextPage:0,schemePage:0};
  const question=describeBankCrop([unknown],"2222222222222222","question")!;
  assert.equal(question.href,"https://exam.example/paper.pdf");
  assert.equal(question.sourcePage,undefined);
  assert.equal(describeBankCrop([unknown],"3333333333333333","question"),undefined);
  assert.equal(describeBankCrop([unknown],"2222222222222222","scheme"),undefined);
  assert.equal(describeBankCrop([unknown],"missing","question"),undefined);
});
test("a combined bank report uses the original AS course and exact question reference",()=>{
  const question=describeBankCrop([example],"2222222222222222","question")!;
  assert.deepEqual(cropReportTarget("/a-level/biology/cambridge/question-bank",question),
    {level:"as-level",subject:"biology",board:"cambridge",section:"question-bank",questionId:example.id,cropKey:"2222222222222222",cropKind:"question"});
  assert.equal(cropReportTarget("/a-level/biology/cambridge/past-papers",question),undefined);
});
