import {test} from "node:test";
import assert from "node:assert/strict";
import {parseSchoolTimetable,mergeSchoolTimetable,schoolWeekMappings,SCHOOL_TIMETABLE_CSV_TEMPLATE} from "../src/lib/schoolTimetableImport";
import {emptyUsualWeek,type UsualWeek} from "../src/lib/usualWeek";

test("weekly timetable CSV template parses day/time/cycle and optional class metadata",()=>{
  const preview=parseSchoolTimetable(SCHOOL_TIMETABLE_CSV_TEMPLATE,"MyStudyLife","weekly.csv");
  assert.equal(preview.rows.length,1);
  assert.equal(preview.rows[0].day,0);assert.equal(preview.rows[0].start,"09:00");assert.equal(preview.rows[0].duration,60);
  assert.equal(preview.rows[0].week,"both");assert.equal(preview.rows[0].room,"Lab 1");
  const result=parseSchoolTimetable("title,day,start,end,week,teacher,kind,start_date,end_date\nMaths,2,13:00,14:00,B,Teacher,lesson,2027-01-01,2027-02-01\nBad day,XYZ,09:00,10:00,both,,,,\nBad clock,Monday,10:00,09:00,both,,,,","Other school","timetable.csv");
  assert.equal(result.rows.length,1);assert.equal(result.skipped,2);
  assert.equal(result.rows[0].day,1);assert.equal(result.rows[0].week,"B");assert.equal(result.rows[0].teacher,"Teacher");
});
test("dated ICS entries are not automatically repeated; recurring series and uncertain timezone lessons are skipped",()=>{
  const ics=["BEGIN:VCALENDAR","BEGIN:VEVENT","UID:lesson-1","SUMMARY:Physics","DTSTART;TZID=Europe/London:20270603T090000","DTEND;TZID=Europe/London:20270603T095000","END:VEVENT","BEGIN:VEVENT","UID:series","SUMMARY:Chemistry recurring","DTSTART:20270603T130000","DTEND:20270603T140000","RRULE:FREQ=WEEKLY","END:VEVENT","BEGIN:VEVENT","UID:unknown","SUMMARY:Unknown","DTSTART;TZID=School/Custom:20270603T090000","DTEND;TZID=School/Custom:20270603T100000","END:VEVENT","END:VCALENDAR"].join("\n");
  const result=parseSchoolTimetable(ics,"Satchel One","school.ics","Europe/London");
  assert.equal(result.rows.length,1);assert.equal(result.skipped,2);
  const row=result.rows[0];assert.equal(row.day,3);assert.equal(row.duration,50);assert.equal(row.sourceDate,"2027-06-03");assert.equal(row.week,"");
  assert.equal(mergeSchoolTimetable(emptyUsualWeek,[row]).outcomes[0].state,"invalid");
  assert.equal(mergeSchoolTimetable(emptyUsualWeek,[{...row,week:"both"}]).outcomes[0].state,"added");
});
test("selected timetable merge preserves existing slots, mode, anchor, academic terms, prevents overlaps and duplicates",()=>{
  const initial:UsualWeek={...emptyUsualWeek,mode:"alternating",anchor:"2027-01-04",cycleLength:3,terms:[{id:"term",title:"Spring",startDate:"2027-01-01",endDate:"2027-03-30"}],slots:[{id:"original",title:"Biology",day:0,start:"09:00",duration:60,kind:"lesson",color:"blue",week:"A"}]};
  const rows=parseSchoolTimetable("title,day,start,end,week,teacher,room\nBiology,Monday,09:00,10:00,A,,\nChemistry,Monday,09:30,10:30,A,,\nMaths,Monday,09:00,10:00,C,Teacher,Room 2\nOutside cycle,Tuesday,08:00,09:00,H,,","Other school").rows;
  const result=mergeSchoolTimetable(initial,rows);
  assert.deepEqual(schoolWeekMappings(initial),["both","A","B","C"]);
  assert.deepEqual(result.outcomes.map(x=>x.state),["duplicate","conflict","added","invalid"]);
  assert.equal(result.timetable.slots.length,2);assert.equal(result.timetable.anchor,initial.anchor);
  assert.equal(result.timetable.cycleLength,3);assert.deepEqual(result.timetable.terms,initial.terms);
  assert.equal(result.timetable.slots[1].room,"Room 2");
  assert.equal(mergeSchoolTimetable(result.timetable,[rows[2]]).outcomes[0].state,"duplicate");
});
