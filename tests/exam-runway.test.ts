import assert from "node:assert/strict";
import { test } from "node:test";
import verified from "../src/lib/examRunway2027.json";
import { cleanExam, emptyRunway, examDaysLeft, finalWeek, mergeRunway, parseRunway, nominalBoardTime, restoreBoardExam, runwayOrigin, type BoardExam } from "../src/lib/examRunway";
import { examBoardsFor, resolveSubjectForLevel, type Level } from "../src/lib/subjects";

const data=verified.exams as BoardExam[];
const bio="/gcse/biology/aqa", mei="/a-level/further-mathematics/ocr-b";

test("official data maps each id to exactly one real course and final publisher timetable",()=>{
  assert.equal(new Set(data.map(r=>r.id)).size,data.length);
  assert.ok(data.length>=230);
  for(const r of data) {
    const [,level,slug,board]=r.subjectPath.split("/");
    const subject=resolveSubjectForLevel(level as Level,slug);
    assert.ok(subject&&examBoardsFor(level as Level,subject).some(b=>b.code===board),r.subjectPath);
    const source=verified.sources[r.source as keyof typeof verified.sources];
    assert.match(source,/^https:\/\/(www\.aqa\.org\.uk|www\.ocr\.org\.uk|qualifications\.pearson\.com|www\.sqa\.org\.uk|apstudents\.collegeboard\.org)\//);
    assert.equal(cleanExam({...r,done:[]})?.date,r.date);
  }
});
test("matching is exact to qualification level and board and groups tier variants",()=>{
  const personal=mergeRunway(emptyRunway,data,[bio]);
  assert.deepEqual(personal.map(r=>r.exam.date),["2027-05-11","2027-06-10"]);
  assert.deepEqual(personal[0].official?.codes,["8461/1F","8461/1H"]);
  assert.equal(nominalBoardTime(personal[0].official!),"09:00");
  assert.equal(mergeRunway(emptyRunway,data,["/a-level/biology/aqa"]).length,3);
  assert.equal(mergeRunway(emptyRunway,data,["/igcse/biology/aqa"]).length,0);
});
test("MEI optional modules are only added when selected and manual entries stay with auto off",()=>{
  const options=data.filter(r=>r.subjectPath===mei&&r.optional);
  assert.equal(options.length,8);
  assert.equal(mergeRunway(emptyRunway,data,[mei]).length,1);
  const selected={...emptyRunway,selected:[options[0].id]};
  assert.equal(mergeRunway(selected,data,[mei]).length,2);
  const saved=cleanExam({id:"mock-one",title:"Mock",date:"2027-01-20",time:"16:25",done:["topics"]})!;
  assert.deepEqual(mergeRunway({...selected,auto:false,manual:[saved]},data,[mei]).map(r=>r.exam),[saved]);
});
test("checklists do not freeze a revised board date, but student corrections stay",()=>{
  const row=data.find(r=>r.subjectPath===bio)!;
  const prev={id:row.id,title:row.title,date:"2027-05-09",time:"09:15",done:["topics"]};
  assert.equal(mergeRunway({...emptyRunway,overrides:[prev]},[row],[bio])[0].exam.date,row.date);
  assert.equal(mergeRunway({...emptyRunway,overrides:[{...prev,detailsEdited:true}]},[row],[bio])[0].exam.time,"09:15");
});
test("countdown and final-week prep are day-safe and ignore elapsed milestones",()=>{
  const exam={id:"mock",title:"Mock exam",date:"2027-01-04",done:[]};
  assert.equal(examDaysLeft(exam.date,"2026-12-31"),4);
  assert.deepEqual(finalWeek(exam,"2026-12-31").map(e=>e.date),["2027-01-01","2027-01-03"]);
  assert.equal(finalWeek(exam,"2027-01-04").length,0);
  assert.equal(cleanExam({...exam,date:"2027-02-30"}),undefined);
  assert.equal(parseRunway("malformed"),emptyRunway);
});

test("manual and adjusted dates are distinct from board dates, and restoring keeps preparation",()=>{
  const row=data.find(r=>r.subjectPath===bio)!;
  const adjusted={id:row.id,title:row.title,date:"2027-05-09",time:"09:15",done:["topics"],detailsEdited:true};
  const manual=cleanExam({id:"mock-one",title:"Mock",date:"2027-01-20",done:[]})!;
  const state={...emptyRunway,manual:[manual],overrides:[adjusted]};
  assert.deepEqual(mergeRunway(state,[row],[bio]).map(runwayOrigin),["manual","adjusted"]);
  const restored=mergeRunway(restoreBoardExam(state,row.id),[row],[bio]);
  assert.deepEqual(restored.map(runwayOrigin),["manual","board"]);
  assert.equal(restored[1].exam.date,row.date);
  assert.equal(restored[1].exam.time,undefined);
  assert.deepEqual(restored[1].exam.done,["topics"]);
});

test("school-only details preserve board timing and survive restoring a personal adjustment",()=>{
  const official=data.find(r=>r.subjectPath===bio)!;
  const school={venue:" Main hall ",seat:" A12 ",arrival:"08:40"};
  const details=cleanExam({id:official.id,date:official.date,title:official.title,school,done:[]})!;
  const loaded=parseRunway(JSON.stringify({...emptyRunway,overrides:[details]}));
  const matching=mergeRunway(loaded,[official],[bio])[0];
  assert.equal(runwayOrigin(matching),"board");
  assert.deepEqual(matching.exam.school,{venue:"Main hall",seat:"A12",arrival:"08:40"});
  const adjusted={...details,time:"09:15",detailsEdited:true};
  const restored=mergeRunway(restoreBoardExam({...loaded,overrides:[adjusted]},official.id),[official],[bio])[0];
  assert.equal(restored.exam.time,undefined);
  assert.deepEqual(restored.exam.school,matching.exam.school);
  assert.equal(runwayOrigin(restored),"board");
});
