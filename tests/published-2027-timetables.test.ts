import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/lib/examRunway2027.json";
import { officialExamsForPath, nextOfficialSitting } from "../src/lib/examEssentials";
import { officialExamEntries } from "../src/lib/officialExamSchedule";
import { publishedSessionLabel, officialTimetableLink, timetableVerification } from "../src/lib/examTimetableSources";
import { exportExamCalendar, timetableStart } from "../src/lib/examTimetable";
import type { BoardExam } from "../src/lib/examRunway";

const rows=data.exams as BoardExam[];
const now=new Date("2026-12-22T12:00:00Z");

test("updated December Scotland schedule contains all English-medium fixed exam routes, including revised Maths and Dance dates",()=>{
 const scotland=rows.filter(r=>r.source==="sqa-2027");
 assert.equal(scotland.length,173);
 assert.equal(new Set(scotland.map(r=>r.subjectPath)).size,123);
 assert.ok(scotland.every(r=>r.sourcePage && r.publishedStart && r.publishedEnd));
 for(const [path, when, starts] of [
  ["/national-5/mathematics/sqa","2027-05-14",["09:00","10:30"]],
  ["/higher/mathematics/sqa","2027-05-14",["12:30","14:15"]],
  ["/advanced-higher/mathematics/sqa","2027-05-17",["12:30","14:00"]],
  ["/national-5/dance/sqa","2027-05-17",["09:00"]],
  ["/higher/dance/sqa","2027-05-17",["09:00"]],
 ] as const){
  const courses=officialExamsForPath(path);
  assert.deepEqual(courses.map(e=>e.publishedStart),starts);
  assert.ok(courses.every(e=>e.date===when));
  assert.equal(nextOfficialSitting(path,now)?.date,when);
 }
 const maths=officialExamsForPath("/higher/mathematics/sqa")[0];
 assert.equal(maths.sourceUrl,"https://www.sqa.org.uk/sqa/files_ccc/nq-2027-exam-timetable.pdf#page=17");
 assert.equal(maths.sourceVerification?.revision,"Version 03 · December 2026");
 assert.equal(timetableVerification("sqa-2027").verifiedOn,"2026-12-22");
 assert.match(publishedSessionLabel(maths),/12:30–13:45/);
 assert.equal(officialExamsForPath("/higher/gàidhlig/sqa").length,0);
});

test("AP dates retain official session numbers without assuming a local start or mixing pilot, portfolio and late exam entries",()=>{
 const ap=rows.filter(r=>r.source==="ap-2027");
 assert.equal(ap.length,38);
 assert.ok(ap.every(r=>r.sessionLabel&&!r.publishedStart));
 assert.deepEqual(officialExamsForPath("/ap/ap-biology/collegeboard").map(r=>[r.date,r.sessionLabel]),[["2027-05-03","Session 2"]]);
 assert.deepEqual(officialExamsForPath("/ap/ap-calculus-ab/collegeboard").map(r=>[r.date,r.sessionLabel]),[["2027-05-10","Session 1"]]);
 assert.equal(nextOfficialSitting("/ap/ap-networking/collegeboard",now),undefined);
 assert.equal(nextOfficialSitting("/ap/ap-research/collegeboard",now),undefined);
 assert.equal(nextOfficialSitting("/ap/ap-drawing/collegeboard",now),undefined);
 const entry=officialExamEntries({selected:[]},rows,{},["/ap/ap-biology/collegeboard"])[0];
 assert.equal(officialTimetableLink(entry.official),"https://apstudents.collegeboard.org/exam-dates");
 assert.equal(timetableStart(entry).time,undefined);
 assert.match(exportExamCalendar([entry],"America/New_York",now),/DTSTART;VALUE=DATE:20270503/);
 assert.match(publishedSessionLabel(entry.official),/Session 2/);
});

test("student hub schedule and official calendar export match selected exact Scottish courses, not an inferred school start",()=>{
 const entries=officialExamEntries({selected:[]},rows,{},["/higher/mathematics/sqa","/national-5/biology/sqa"]);
 assert.equal(entries.length,3);
 assert.ok(entries.every(r=>!r.exam.time&&r.official.source==="sqa-2027"));
 const ics=exportExamCalendar(entries,"Europe/London",now,true);
 assert.equal((ics.match(/DTSTART;VALUE=DATE:20270514/g)??[]).length,2);
 assert.match(ics,/DTSTART;VALUE=DATE:20270512/);
 assert.doesNotMatch(ics,/DTSTART:.*T/);
});
