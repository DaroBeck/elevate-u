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

test("internal exams retain explicit schedule and date-only events are conservative; homework is not an exam",async()=>{
 const {internalAssessmentSlots}=await import("../src/lib/schoolAssessments");
 const a=cleanAssessment(row("a","2026-12-25",0,{type:"internal-exam",marks:undefined,feedback:"",status:"scheduled",scheduledTime:"13:30",durationMinutes:75,term:"Winter 2026"}))!;
 const b=cleanAssessment(row("b","2026-12-26",0,{type:"mock",marks:undefined,feedback:"",status:"scheduled"}))!;
 const c=cleanAssessment(row("c","2026-12-27",0,{type:"homework",marks:undefined,scheduledTime:"12:00",durationMinutes:60}))!;
 const d=cleanAssessment(row("d","2026-12-25",10,{type:"mock",status:"completed"}))!;
 const slots=internalAssessmentSlots([a,b,c,d],"2026-12-23");
 assert.equal(a.scheduledTime,"13:30");assert.equal(a.durationMinutes,75);assert.equal(a.term,"Winter 2026");
 assert.equal(slots.length,2);assert.equal(slots[0].time,"13:30");assert.equal(slots[0].duration,75);assert.equal(slots[0].allDay,false);
 assert.equal(slots[1].allDay,true);assert.equal(slots[1].duration,1440);
});
test("terms split comparison series and history can group by term, exact course or month",async()=>{
 const {groupSchoolAssessments}=await import("../src/lib/schoolAssessments");
 const rows=[row("a","2026-09-14",20,{term:"Autumn"}),row("b","2026-09-15",25,{term:"Autumn"}),row("c","2027-01-15",33,{term:"Spring",coursePath:"/gcse/mathematics/edexcel"})];
 assert.equal(assessmentSeries(rows).length,2);
 assert.equal(groupSchoolAssessments(rows,"term").length,2);
 assert.equal(groupSchoolAssessments(rows,"subject").length,2);
 assert.equal(groupSchoolAssessments(rows,"month").length,2);
 assert.equal(groupSchoolAssessments(rows,"none").length,1);
});
