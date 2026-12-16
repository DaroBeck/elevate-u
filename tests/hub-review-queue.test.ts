import assert from "node:assert/strict";
import test from "node:test";
import { reviewQueue, recentQuestionScores, topicsToRevisit } from "../src/lib/hubReviewQueue";
import type { PlannerEntry } from "../src/lib/studyPlanner";
import type { Mistake, StudySubject } from "../src/lib/studyWorkspace";
import type { RunwayEntry } from "../src/lib/examRunway";
import type { BankQuestionScore } from "../src/lib/questionBankMarks";

const path = "/gcse/biology/aqa";
const today = "2026-12-16";
const now = Date.parse(today+"T18:00:00Z");
const question = path+"/question-bank?item=gcse-biology-aqa-part-1";
const plan: PlannerEntry = {id:"review-a", title:"Recall cell structure", date:today, time:"18:00", duration:10, reviewStage:1,subjectKey:path};
const mistake: Mistake = {id:"retry-a", title:"Cell structure Q1",subject:"Biology",question:"1",notes:"",href:question,dueAt:now,createdAt:now-5000};

test("merge exact due retries and spaced review without timer parameters",()=>{
  const queue=reviewQueue([plan],[mistake],{today,now});
  assert.deepEqual(queue.map(item=>[item.href,item.minutes]),[[question+"&retry=1",10],["/hub?view=plan&day="+today+"#plan-entry-review-a",10]]);
  assert.ok(queue.every(x=>!x.href.includes("start")&&!x.href.includes("timer")));
});

test("skip done, skipped, future, paused and superseded duplicate tasks",()=>{
  assert.deepEqual(reviewQueue([{...plan,status:"done"},{...plan,status:"skipped"},{...plan,date:"2026-12-17"}],
    [mistake,{...mistake,id:"retry-b",createdAt:now-1000,dueAt:now+5000}],{today,now}),[]);
  assert.deepEqual(reviewQueue([plan],[mistake],{today,now,paused:[path]}),[]);
});

test("one quick option in busy weeks; note/paper retries retain exact saved details",()=>{
  const paper = {...mistake, href:undefined,paperRetry:true};
  assert.deepEqual(reviewQueue([plan],[paper],{today,now,busy:true}).map(x=>x.href),["/hub?view=mistakes&review=retry-a"]);
});

const subject: StudySubject = {path,name:"Biology",level:"GCSE",board:"AQA"};
const exam = { id:"p1", title:"Biology Paper 1", subjectPath:path,codes:["8461/1H"],date:"2027-05-14",done:[] };
const runway=[{exam,official:{...exam,session:"AM",source:"https://www.aqa.org.uk/"}}] satisfies RunwayEntry[];
const one = "gcse-biology-aqa-part-1", two = "gcse-biology-aqa-part-2", three="gcse-biology-aqa-part-3";
const scores: Record<string,BankQuestionScore> = {
  [one]:{awarded:1,max:4,method:"self",at:now-100},
  [two]:{awarded:2,max:4,method:"checked",at:now-500},
  [three]:{awarded:0,max:4,method:"self",at:now-40*86_400_000},
  noTime:{awarded:0,max:1,method:"checked"}, future:{awarded:0,max:1,method:"checked",at:now+1},
};
const data = {[path]:{codes:{[one]:["1"],[two]:["1"],[three]:["2"]},titles:{"1":"Cell biology","2":"Organisation"}}};

test("uses only recent marked questions, plus an explicit distinct Needs practice rating",()=>{
  const recent=recentQuestionScores(scores,now);
  assert.deepEqual(Object.keys(recent),[one,two]);
  const list = topicsToRevisit({recent,data,runway,subjects:[subject],confidence:{
    [path+":cell-biology"]:"needs-practice",
    [path+":organisation"]:"needs-practice",
    [path+":infection"]:"not-started",
  }});
  assert.deepEqual(list.map(x=>[x.title,x.source,x.href]),[
    ["Cell biology","Question Bank marks",path+"/question-bank?item="+one+"&retry=1"],
    ["Organisation","Exam Runway confidence","/hub?view=exams"],
  ]);
  assert.match(list[0].detail,/3\/8 marks across 2 recent questions/);
});

test("does not judge an unmarked or single-question topic",()=>{
  assert.deepEqual(topicsToRevisit({recent:{[one]:scores[one]},data,runway,subjects:[subject],confidence:{}}),[]);
});
