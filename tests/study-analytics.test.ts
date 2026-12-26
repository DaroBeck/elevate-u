import test from "node:test";
import assert from "node:assert/strict";
import { analyticsRange, calculateStudyAnalytics, learningEvidence } from "../src/lib/studyAnalytics";
import type { HubActivity } from "../src/lib/hubActivity";
import type { PlannerEntry } from "../src/lib/studyPlanner";
import type { SchoolAssessment } from "../src/lib/schoolAssessments";
const course="/gcse/mathematics/aqa",other="/gcse/mathematics/edexcel";
const subjects=[{path:course,name:"Mathematics",level:"GCSE",board:"AQA"},{path:other,name:"Mathematics",level:"GCSE",board:"Edexcel"}];
const now=+new Date("2026-09-10T12:00:00");
const range=analyticsRange(now,7);
const block=(id:string,date:string,overrides:Partial<PlannerEntry>={}):PlannerEntry=>({id,title:"Study",date,time:"10:00",duration:25,subjectKey:course,...overrides});
const focus=(id:string,date:string,overrides:Partial<HubActivity>={}):HubActivity=>({id,endedAt:+new Date(date+"T11:30:00"),seconds:1200,kind:"focus",details:{subject:"Maths",subjectKey:course,activity:"Flashcards"},...overrides});
const school=(id:string,date:string,earned:number):SchoolAssessment=>({id,title:"Class test",subject:"Maths",coursePath:course,type:"class-test",mode:"timed",date,marks:{earned,available:30},comparisonGroup:"Test series",strengths:"",revisit:"",nextStep:"",feedback:"",createdAt:1,updatedAt:1});
test("past 7 days include today to now, previous range has no overlap",()=>{
 assert.equal(range.first,"2026-09-04");assert.equal(range.last,"2026-09-10");assert.equal(range.cutoff,now);
 const previous=analyticsRange(now,7,true);assert.equal(previous.first,"2026-08-28");assert.equal(previous.last,"2026-09-03");assert.ok(previous.cutoff<+new Date("2026-09-04T00:00:00"));
});
test("analytics compares elapsed plan and logged sessions separately without attributing free-form records",()=>{
 const entries=[block("1","2026-09-04",{status:"done"}),block("2","2026-09-05",{status:"skipped"}),block("3","2026-09-10",{time:"14:00"}),block("4","2026-09-08",{duration:30,subjectKey:other}),block("5","2026-09-05",{status:"moved",movedFrom:"2026-09-02"})];
 const activity=[focus("f1","2026-09-04"),focus("f1","2026-09-04"),focus("f2","2026-09-06",{details:{subject:"Maths",activity:"Homework"}}),focus("f3","2026-09-08",{kind:"paper",details:undefined,paperDetails:{subject:"Maths",activity:"Past paper",subjectKey:other}}),focus("f4","2026-09-10",{endedAt:+new Date("2026-09-10T14:00:00")}),focus("bank","2026-09-07",{kind:"questions",questions:5,seconds:800})];
 const result=calculateStudyAnalytics({entries,activity,subjects,range});
 assert.equal(result.planned,105);assert.equal(result.blocks,4);assert.equal(result.completed,1);assert.equal(result.skipped,1);assert.equal(result.moved,1);assert.equal(result.actualSeconds,3600);assert.equal(result.sessions,3);assert.equal(result.questions,5);assert.equal(result.unmatchedSeconds,1200);
 assert.equal(result.subjects.find(s=>s.key===course)?.actualSeconds,1200);
 assert.equal(result.subjects.find(s=>s.key===other)?.actualSeconds,1200);
 assert.equal(result.subjects.find(s=>s.key==="recorded:maths")?.actualSeconds,1200);
 assert.equal(result.activities.find(a=>a.label==="Question bank")?.seconds,0);
});
test("evidence requires three distinct comparable dates and two exact-course sessions on distinct dates",()=>{
 const assessments=[school("a","2026-09-04",12),school("b","2026-09-07",18),school("c","2026-09-10",21)];
 assert.equal(learningEvidence(assessments.slice(0,2),[],range)[0].studyEvidence,undefined);
 const logged=[focus("one","2026-09-05"),focus("two","2026-09-06",{details:{subject:"Maths",subjectKey:course,activity:"Topic questions"}}),focus("other","2026-09-05",{details:{subject:"Maths",subjectKey:other,activity:"Homework"}}),focus("after","2026-09-10")];
 assert.equal(learningEvidence(assessments,logged.slice(0,1),range)[0].studyEvidence,undefined);
 const evidence=learningEvidence(assessments,logged,range)[0];
 assert.equal(evidence.studyEvidence?.sessions,2);assert.equal(evidence.studyEvidence?.seconds,2400);assert.equal(evidence.studyEvidence?.methods.length,2);assert.equal(evidence.change,30);
});
test("assignment analytics distinguishes current statuses from dated submission events",async()=>{
 const {assignmentWindowStats}=await import("../src/lib/studyAnalytics");
 const {makeAssignment}=await import("../src/lib/studentAssignments");
 const a=makeAssignment({title:"Essay",dueDate:"2026-09-06",status:"submitted",submittedAt:+new Date("2026-09-05T12:00:00"),subtasks:[{id:"1",label:"Outline",done:true}]}, "a",now)!;
 const b=makeAssignment({title:"Biology",dueDate:"2026-09-07",status:"working",subtasks:[{id:"2",label:"Read",done:false}]}, "b",now)!;
 const c=makeAssignment({title:"English",dueDate:"2026-10-01",status:"completed"},"c",now)!;
 assert.deepEqual(assignmentWindowStats([a,b,c],range),{due:2,closed:1,open:1,submittedWithin:1,subtasksDone:1,subtasksTotal:2});
});
