import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyPublishedQuestionCorrections,correctionFields,correctionSchema,correctionSourceSignature,validateQuestionCorrection,type QuestionCorrection } from "../src/lib/questionBankCorrection";
import { correctionTopicOptions,resolveBankCorrectionTarget } from "../src/lib/questionBankCorrectionLookup";
import { getIndexedQuestionRefs } from "../src/lib/questionBankIndexed";
import type { BankQuestionRef } from "../src/lib/questionBankIndex";
const route="gcse/biology/aqa";
function patch(q:BankQuestionRef):QuestionCorrection{const before=correctionFields(q);return {schema:correctionSchema,route,id:q.id,source:correctionSourceSignature(q),before,changes:{...before,difficulty:before.difficulty==="core"?"stretch":"core"},reason:"Checked against original paper."};}
const target=getIndexedQuestionRefs("gcse","biology","aqa").find(q=>q.images?.question.length&&q.codes.length)!;
test("editor resolves exact indexed record and validates a reviewed classification",async()=>{
  assert.deepEqual(resolveBankCorrectionTarget(route,target.id),target);
  assert.equal(resolveBankCorrectionTarget("gcse/biology/wjec",target.id),undefined);
  const topics=await correctionTopicOptions(route);assert.ok(topics.length);
  const proposal=patch(target),result=validateQuestionCorrection(route,target,proposal,new Set(topics.map(t=>t.code)));
  assert.equal(result.ok,true);if(result.ok){assert.equal(result.question.difficulty,proposal.changes.difficulty);assert.deepEqual(result.question.objective,target.objective);assert.equal(result.question.marks,target.marks);assert.equal(result.question.questionPage,target.questionPage);assert.deepEqual(result.question.images,target.images);}
});
test("unknown tags, stale source and attempted unverified crop keys are rejected",()=>{
  const proposal=patch(target);
  assert.equal(validateQuestionCorrection(route,target,{...proposal,changes:{...proposal.changes,codes:["invented-code"]}},new Set(["1.1"])).ok,false);
  assert.equal(validateQuestionCorrection(route,{...target,questionPdf:target.questionPdf+"?new"},proposal).ok,false);
  assert.equal(validateQuestionCorrection(route,target,{...proposal,changes:{...proposal.changes,crops:{...proposal.changes.crops,question:["0123456789abcdef"]}}}).ok,false);
  assert.equal(validateQuestionCorrection(route,target,{...proposal,changes:{...proposal.changes,crops:{...proposal.changes.crops,question:[]}}}).ok,false);
  assert.equal(validateQuestionCorrection(route,target,{...proposal,changes:{...proposal.changes,marks:99}}).ok,false);
});
test("correction ordering preserves exact dimensions and cannot orphan interactive boxes",()=>{
  const q={...target,images:{...target.images!,question:[["1111111111111111",400,300],["2222222222222222",300,200]] as [string,number,number][]},boxes:[{image:"1111111111111111",left:0.2,top:0.2,width:0.1,height:0.1}]};
  const proposal=patch(q);proposal.changes.crops={...proposal.changes.crops,question:["2222222222222222","1111111111111111"]};
  const result=validateQuestionCorrection(route,q,proposal);assert.equal(result.ok,true);if(result.ok)assert.deepEqual(result.question.images?.question,[["2222222222222222",300,200],["1111111111111111",400,300]]);
  proposal.changes.crops.question=["2222222222222222"];assert.equal(validateQuestionCorrection(route,q,proposal).ok,false);
});
test("released patches are sequential and stale or wrong-route corrections fail closed",()=>{
  const one=patch(target),after=applyPublishedQuestionCorrections(route,target,[one]);assert.equal(after.difficulty,one.changes.difficulty);
  const two=patch(after);assert.equal(applyPublishedQuestionCorrections(route,target,[one,two]).difficulty,two.changes.difficulty);
  assert.deepEqual(applyPublishedQuestionCorrections(route,{...target,title:target.title+" revised"},[one]),{...target,title:target.title+" revised"});
  assert.deepEqual(applyPublishedQuestionCorrections("gcse/biology/wjec",target,[one]),target);
  const changed={...target,title:target.title+" revised"};const newPatch=patch(changed);assert.equal(applyPublishedQuestionCorrections(route,changed,[one,newPatch]).difficulty,newPatch.changes.difficulty);
});
test("the editor and server-side validation both require active Admin View, and normal staff nav hides it",()=>{
  const page=readFileSync("src/app/staff/question-bank-editor/page.tsx","utf8"),action=readFileSync("src/app/staff/question-bank-editor/actions.ts","utf8");
  assert.match(page,/await requireStaffResourceAdmin\(true\)/);assert.match(action,/await requireStaffResourceAdmin\(\)/);
  const nav=readFileSync("src/app/staff/layout.tsx","utf8");assert.match(nav,/question-bank-editor[^\n]+adminOnly: true/);
  const overview=readFileSync("src/app/staff/page.tsx","utf8");assert.ok(overview.indexOf("{adminView &&")<overview.indexOf("/staff/question-bank-editor"));
});
