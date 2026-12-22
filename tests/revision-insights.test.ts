import {test} from "node:test";
import assert from "node:assert/strict";
import {readinessComponents,type ReadinessMetadata} from "../src/lib/examReadiness";
import {mistakePatternSummary,hasMistakeReason} from "../src/lib/mistakePatterns";
import {revisionComparisons,exactNotebookCorrection} from "../src/lib/revisionComparison";
import {buildNotebookStudyCapture} from "../src/lib/notebookStudyCapture";
import {initialNotebookState,createNotebookNote,updateNotebookNote} from "../src/lib/notebook";
import type {PracticeSession} from "../src/lib/questionPracticeSessions";
import type {BankQuestionRef} from "../src/lib/questionBankIndex";
import type {Mistake} from "../src/lib/studyWorkspace";

test("individual component readiness splits codes, tier, format and qualification and respects saved route",()=>{
  const metadata:ReadinessMetadata={outlines:[],questions:[{id:"h",marks:4,code:"8461/1H",tier:"higher",label:"Paper 1"},
    {id:"f",marks:4,code:"8461/1F",tier:"foundation",label:"Paper 1"},{id:"2",marks:4,code:"8461/2H",tier:"higher",label:"Paper 2"},
    {id:"as",marks:4,code:"9700/22",qualification:"as-level"},{id:"a",marks:4,code:"9700/22",qualification:"a-level"}],
    papers:[{key:"2024",code:"8461/1H",tier:"Higher",label:"Paper 1"},{key:"2025",code:"8461/1H",tier:"higher",label:"Paper 1"},
      {key:"f",code:"8461/1F",tier:"Foundation",label:"Paper 1"}]};
  const now=Date.now(),scores={h:{awarded:2,max:4,at:now,method:"self" as const},f:{awarded:4,max:4,at:now,method:"self" as const}};
  const high=readinessComponents(metadata,scores,p=>p.key==="2024",now,{tier:"Higher"});
  assert.equal(high.length,2);
  assert.deepEqual(high[0].recent,{available:1,marked:1,awarded:2,max:4});
  assert.deepEqual(high[0].timed,{available:2,completed:1});
  assert.equal(high[1].recent.marked,0);
  const all=readinessComponents(metadata,scores,()=>false,now);
  assert.equal(all.filter(c=>c.code==="9700/22").length,2);
});

test("reason patterns count distinct exact questions, allow overlap and never infer from free text",()=>{
  const base:Mistake={id:"1",title:"Q1",subject:"Bio",question:"1",notes:"Calculation error\nMissing units",href:"/gcse/biology/aqa/question-bank?item=abc",createdAt:1,dueAt:2};
  const records=[base,{...base,id:"2",notes:"Calculation error"},{...base,id:"3",href:undefined,notes:"I probably made a Calculation error"}];
  const summary=mistakePatternSummary(records);
  assert.deepEqual({total:summary.total,rated:summary.rated},{total:2,rated:1});
  assert.deepEqual(summary.reasons,[{reason:"Calculation error",count:1},{reason:"Missing units",count:1}]);
  assert.equal(hasMistakeReason(records.slice(2),"Calculation error"),false);
  assert.equal(hasMistakeReason([{notes:"Knowledge gap: forgot the definition"}],"Didn’t know it"),true);
  assert.equal(hasMistakeReason([{notes:"I ran out of time: train arrived"}],"Ran out of time"),false);
});

test("revision comparison excludes unfinished, inaccessible and changed maxima; dedups marks from the same attempt",()=>{
  const q={id:"q",marks:4} as BankQuestionRef;
  const s:PracticeSession={attemptId:"try-first",ids:["q"],at:0,mode:"practice",startedAt:1,savedAt:2,elapsedMs:1,submittedAt:2,marks:{q:{awarded:1,max:4,method:"self"}},prior:{},visited:["q"],confidence:{q:"unsure"},questionTiming:{byId:{q:1000}}};
  const latest={...s,attemptId:"try-last",submittedAt:5,savedAt:5,marks:{q:{awarded:4,max:4,method:"checked" as const}},confidence:{q:"confident" as const}};
  const compare=revisionComparisons([latest,s,{...latest,savedAt:6},{...s,attemptId:"try-ongoing",submittedAt:undefined},{...s,attemptId:"try-invalid",submittedAt:9,maxMarks:{q:5}}],["q"],new Map([["q",q]]),new Set(["q"]));
  assert.equal(compare[0].attempts,2);assert.equal(compare[0].first.attemptId,"try-first");assert.equal(compare[0].latest.attemptId,"try-last");
  assert.equal(revisionComparisons([s,latest],["q"],new Map([["q",q]]),new Set()).length,0);
});

test("Notebook correction requires exact question link and captured table",()=>{
  const course="/gcse/biology/aqa",questionId="q";
  const capture=buildNotebookStudyCapture({kind:"correction",subjectPath:course,questionId,ref:"1",sitting:"June 2025",paperCode:"8461/2H",original:"first",reason:"reason",corrected:"better",awarded:1,max:2},100)!;
  const state=initialNotebookState(),note=createNotebookNote(state,state.sections[0].id,capture.title,capture.resource,100);
  const updated=updateNotebookNote(note.state,note.id,{content:capture.content,captureId:capture.id,tags:["correction desk"]},101);
  assert.equal(exactNotebookCorrection(updated,course,questionId)?.corrected,"better");
  assert.equal(exactNotebookCorrection(updated,course,"different"),undefined);
});
