import assert from "node:assert/strict";
import test from "node:test";
import catalogue from "../src/lib/examRunway2027.json";
import {emptyRunway,type BoardExam,type Exam} from "../src/lib/examRunway";
import {officialExamEntries} from "../src/lib/officialExamSchedule";
import {exportHubCalendar} from "../src/lib/hubCalendarExport";
import {meiAPath} from "../src/lib/myExamRoute";

const path="/gcse/biology/aqa";
const rows=catalogue.exams as BoardExam[];
const biology=rows.find(row=>row.subjectPath===path)!;
const edited:Exam={id:biology.id,title:"Personal Biology copy",date:"2027-01-10",time:"08:10",detailsEdited:true,subjectPath:path,done:[],school:{venue:"Room 18"}};
const manual:Exam={id:"manual-mock",title:"Personal mock",date:"2027-05-04",time:"11:30",done:[]};

test("plain board schedule cannot leak personal fields, adjusted dates or manual exams",()=>{
  const raw={...emptyRunway,manual:[manual],overrides:[edited],auto:false,hidden:[biology.id]};
  const entries=officialExamEntries(raw,rows,{},[path]);
  assert.deepEqual(entries.map(row=>[row.exam.title,row.exam.date]),[
    ["Biology · Paper 1","2027-05-11"],["Biology · Paper 2","2027-06-10"],
  ]);
  assert.ok(entries.every(e=>!e.exam.school&&!e.exam.time));
  assert.equal(raw.overrides[0].date,"2027-01-10");
});

test("verified official optional selections are still limited to the student's exact course and route",()=>{
  const optional=rows.find(e=>e.subjectPath===meiAPath&&e.optional)!;
  const state={selected:[optional.id]};
  assert.equal(officialExamEntries(state,rows,{},[meiAPath]).some(e=>e.exam.id===optional.id),true);
  assert.equal(officialExamEntries(state,rows,{},[path]).some(e=>e.exam.id===optional.id),false);
  const routed=officialExamEntries(state,rows,{[meiAPath]:{
    version:1,variant:"h645",papers:["Y431","Y432","Y433"],choices:{},
  }},[meiAPath]).flatMap(e=>e.official.codes);
  assert.deepEqual(new Set(routed),new Set(["Y420","Y431","Y432","Y433"]));
});

test("official .ics exports all-day board dates and ignores stale overrides and manual entries",()=>{
  const file=exportHubCalendar({scope:"exams",exams:[{exam:edited,official:biology},{exam:manual,official:undefined}],
    plan:[],today:"2027-04-30",localZone:"America/New_York",boardDatesOnly:true});
  assert.equal(file.examCount,1);
  assert.match(file.ics,/DTSTART;VALUE=DATE:20270511/);
  assert.match(file.ics,/SUMMARY:Biology · Paper 1/);
  assert.doesNotMatch(file.ics,/Room 18|20270110|Personal mock|T081000/);
});
