import test from "node:test";
import assert from "node:assert/strict";
import { assessmentSeries, assessmentScore, cleanAssessment, parseSchoolAssessments, revisionPrompt, type SchoolAssessment } from "../src/lib/schoolAssessments";

const row=(id:string,date:string,earned=20,overrides:Partial<SchoolAssessment>={}):SchoolAssessment=>({id,title:"Algebra class test",coursePath:"/gcse/mathematics/aqa",subject:"Mathematics",type:"class-test",mode:"timed",date,marks:{earned,available:40},comparisonGroup:"Term 1 algebra",feedback:"Show each method step",strengths:"",revisit:"Equations",nextStep:"",createdAt:1700000000000,updatedAt:1700000000000,...overrides});
test("marks, dates and deadlines are validated while teacher grades remain independent text",()=>{
 const original=row("a","2026-09-12",28,{teacherGrade:"B",dueDate:"2026-10-15"});
 const parsed=cleanAssessment(original)!;
 assert.equal(assessmentScore(parsed),70);assert.equal(parsed.teacherGrade,"B");assert.equal(parsed.dueDate,"2026-10-15");
 assert.equal(cleanAssessment(row("b","2026-02-30")),undefined);
 assert.equal(cleanAssessment(row("c","2026-09-12",42)),undefined);
 assert.equal(cleanAssessment(row("d","2026-09-12",0,{marks:{earned:0,available:0}})),undefined);
 assert.equal(cleanAssessment(row("e","2026-09-12",0,{marks:undefined}))?.marks,undefined);
 assert.equal(cleanAssessment(row("x","2026-09-12",0,{coursePath:"https://outside.invalid"}))?.coursePath,undefined);
 assert.equal(cleanAssessment(row("z","2026-09-12",0,{dueDate:"2026-02-29"}))?.dueDate,undefined);
});
test("scores compare only explicitly matched same course, type and attempt conditions",()=>{
 const a=row("a","2026-09-12",20), b=row("b","2026-09-19",30);
 const groups=assessmentSeries([a,b,row("c","2026-09-20",36,{mode:"open-book"}),row("d","2026-09-20",36,{type:"mock"}),row("e","2026-09-20",36,{comparisonGroup:undefined}),row("f","2026-09-20",36,{coursePath:"/gcse/mathematics/edexcel"}),row("g","2026-09-20",36,{mode:"unspecified"}),row("h","2026-09-20",36,{marks:undefined})]);
 assert.equal(groups.length,4);
 const match=groups.find(g=>g.chronological.length===2)!;
 assert.equal(match.change,25);assert.equal(match.distinctDays,2);assert.equal(match.latest,75);
});
test("same-day scores don't become a trend",()=>{
 const [series]=assessmentSeries([row("a","2026-09-12",20),row("b","2026-09-12",30)]);
 assert.equal(series.distinctDays,1);assert.equal(series.change,undefined);
});
test("history dedupes ids and revision feedback is chosen faithfully, with no invented weak topics",()=>{
 const a=row("a","2026-09-12");
 assert.equal(parseSchoolAssessments(JSON.stringify([a,a,{bad:1}])).length,1);
 assert.equal(revisionPrompt({...a,nextStep:"Redo Q4"}),"Redo Q4");
 assert.match(revisionPrompt(a),/Equations/);
 assert.match(revisionPrompt({...a,revisit:"",feedback:"",marks:undefined}),/what went well/);
});
