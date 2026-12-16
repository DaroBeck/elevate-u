import assert from "node:assert/strict";
import test from "node:test";
import { exportHubCalendar } from "../src/lib/hubCalendarExport";
import type { TimetableEntry } from "../src/lib/examTimetable";

const exam:TimetableEntry={exam:{id:"manual",title:"Exam",date:"2027-05-03",done:[]},official:undefined};
const moved={id:"same",title:"Moved class",date:"2027-05-04",time:"09:00",duration:45,status:"moved" as const,movedFrom:"2027-05-02"};
const options={exams:[exam,exam],plan:[moved,moved,{...moved,id:"cancelled",status:"skipped" as const},{...moved,id:"done",status:"done" as const},{...moved,id:"past",date:"2027-04-01"}],today:"2027-05-01",localZone:"America/New_York",now:new Date("2027-05-01T12:00:00Z")};
test("combined file deduplicates stable UIDs and preserves all-day and moved local times",()=>{
  const result=exportHubCalendar({...options,scope:"both"});
  assert.equal(result.examCount,1);
  assert.equal(result.planCount,1);
  assert.match(result.ics,/DTSTART;VALUE=DATE:20270503/);
  assert.match(result.ics,/DTSTART:20270504T130000Z/);
  assert.match(result.ics,/DTEND:20270504T134500Z/);
  assert.equal(result.ics.match(/BEGIN:VCALENDAR/g)?.length,1);
  assert.equal(result.ics.match(/BEGIN:VEVENT/g)?.length,2);
  assert.doesNotMatch(result.ics,/cancelled|UID:done|UID:past|20270502/);
});
test("scope restricts events, and nonexistent local plan times are reported",()=>{
  assert.equal(exportHubCalendar({...options,scope:"exams"}).planCount,0);
  assert.equal(exportHubCalendar({...options,scope:"plan"}).examCount,0);
  const misclock=exportHubCalendar({...options,scope:"plan",today:"2027-03-13",plan:[{...moved,date:"2027-03-14",time:"02:30"}]});
  assert.equal(misclock.planCount,0);
  assert.equal(misclock.invalidPlanCount,1);
});
test("manual exam time is kept in the user's timezone",()=>{
  const changed:TimetableEntry={exam:{...exam.exam,time:"09:15"},official:undefined};
  assert.match(exportHubCalendar({...options,scope:"exams",exams:[changed]}).ics,/DTSTART:20270503T131500Z/);
});
