import test from "node:test";
import assert from "node:assert/strict";
import { cleanUsualWeekSlot, mondayForUsualDate, parseUsualWeek, projectUsualWeek, usualWeekDayIndex, usualWeekLetter, visibleUsualWeekSlots, type UsualWeek, type UsualWeekSlot } from "../src/lib/usualWeek";

const school: UsualWeekSlot = {
  id: "school", title: "Chemistry", day: 0, start: "09:30", duration: 50, kind: "lesson", color: "mint", week: "A",
  subjectPath: "/a-level/chemistry/edexcel",
};
const club: UsualWeekSlot = {
  id: "music", title: "Music club", day: 0, start: "15:00", duration: 60, kind: "club", color: "lavender", week: "B",
};
const free: UsualWeekSlot = { id: "free", title: "Free period", day: 0, start: "13:00", duration: 45, kind: "free", color: "slate", week: "both" };
const rotation: UsualWeek = { mode: "alternating", anchor: "2026-12-28", slots: [school, club, free] };

test("alternating Mondays work before the anchor and across a year boundary", () => {
  assert.equal(mondayForUsualDate("2027-01-03"), "2026-12-28");
  assert.equal(usualWeekDayIndex("2027-01-03"), 6);
  assert.equal(usualWeekLetter("2026-12-21", rotation.anchor), "B");
  assert.equal(usualWeekLetter("2027-01-04", rotation.anchor), "B");
  assert.equal(usualWeekLetter("2027-01-11", rotation.anchor), "A");
  assert.equal(usualWeekLetter("2026-02-29", rotation.anchor), undefined);
  assert.equal(usualWeekLetter("2028-02-29", "2028-02-28"), "A");
});
test("projection keeps wall clock start, deduplicates dates, distinguishes a free period", () => {
  const schedule = projectUsualWeek(rotation, ["2027-01-04", "2026-12-28", "2026-12-28", "2027-01-05", "invalid"]);
  assert.deepEqual(schedule.map(event => [event.date, event.start, event.kind, event.templateId]), [
    ["2026-12-28", "09:30", "lesson", "school"], ["2026-12-28", "13:00", "free", "free"],
    ["2027-01-04", "13:00", "free", "free"], ["2027-01-04", "15:00", "club", "music"],
  ]);
  assert.equal(schedule[0].subjectPath, school.subjectPath);
  assert.equal(schedule[0].duration, 50);
  assert.equal(schedule[0].id, "usual-school-2026-12-28");
  assert.deepEqual(projectUsualWeek({...rotation, anchor:"2027-03-15"}, ["2027-03-15", "2027-03-29"]).filter(event => event.kind==="lesson").map(event => event.start), ["09:30", "09:30"]);
});
test("one-week display keeps Week B records in storage for re-enabling the rotation", () => {
  const paused = parseUsualWeek(JSON.stringify({ ...rotation, mode: "weekly" }));
  assert.equal(paused.slots.length, 3);
  assert.deepEqual(visibleUsualWeekSlots(paused, "B").map(slot => slot.id), ["school", "free"]);
  assert.deepEqual(visibleUsualWeekSlots({ ...paused, mode: "alternating" }, "B").map(slot => slot.id), ["music", "free"]);
});
test("corrupt entries cannot introduce bad links, invalid times or duplicate IDs", () => {
  assert.equal(cleanUsualWeekSlot({ ...school, start: "24:00" }), undefined);
  assert.equal(cleanUsualWeekSlot({ ...school, start: "23:30", duration: 60 }), undefined);
  assert.equal(cleanUsualWeekSlot({ ...school, color: "url(test)" }), undefined);
  assert.equal(cleanUsualWeekSlot({ ...school, subjectPath: "/../../admin" })?.subjectPath, undefined);
  const saved = parseUsualWeek(JSON.stringify({ ...rotation, anchor: "2026-12-31", slots: [school, school, { ...school, id: "bad", day: -1 }, free] }));
  assert.deepEqual(saved, { ...rotation, slots: [school, free] });
});

test("three and four week cycles preserve the A/B calendar and never widen one-off rotations",async()=>{
  const {activeUsualWeekLabels,usualWeekCycleLabel}=await import("../src/lib/usualWeek");
  const c={...school,id:"third",week:"C" as const,title:"Physics"};
  const four={...rotation,cycleLength:4,slots:[school,club,free,c]};
  assert.deepEqual(activeUsualWeekLabels(four),["A","B","C","D"]);
  assert.equal(usualWeekCycleLabel(four,"2026-12-21"),"D");
  assert.equal(usualWeekCycleLabel(four,"2027-01-11"),"C");
  assert.equal(usualWeekCycleLabel(four,"2027-01-25"),"A");
  assert.equal(projectUsualWeek(four,["2027-01-11"]).some(x=>x.templateId==="third"),true);
  const shortened=parseUsualWeek(JSON.stringify({...four,cycleLength:2}));
  assert.equal(shortened.slots.length,4);
  assert.equal(projectUsualWeek(shortened,["2027-01-11"]).some(x=>x.templateId==="third"),false);
});
test("term and closure dates are inclusive; holidays pause only term-only recurring blocks",async()=>{
  const {schoolClosureForDate,nextUsualWeekEvents}=await import("../src/lib/usualWeek");
  const always={...school,id:"private",termOnly:false,week:"both" as const};
  const extracurricular={...club,id:"weekend",week:"both" as const};
  const team={...club,id:"school-team",week:"both" as const,termOnly:true};
  const timetable:UsualWeek={mode:"weekly",anchor:"",slots:[school,free,extracurricular,team,always],terms:[{id:"spring",title:"Spring term",startDate:"2027-01-04",endDate:"2027-02-08"}],holidays:[{id:"closure",title:"Inset day",startDate:"2027-02-01",endDate:"2027-02-01"}]};
  const result=projectUsualWeek(timetable,["2026-12-28","2027-01-04","2027-02-01","2027-02-08","2027-02-15"]);
  const at=(date:string)=>new Set(result.filter(row=>row.date===date).map(row=>row.templateId));
  assert.deepEqual(at("2026-12-28"),new Set(["private","weekend"]));
  assert.equal(at("2027-01-04").size,5);
  assert.deepEqual(at("2027-02-01"),new Set(["private","weekend"]));
  assert.equal(at("2027-02-08").size,5);
  assert.deepEqual(at("2027-02-15"),new Set(["private","weekend"]));
  assert.equal(schoolClosureForDate(timetable,"2027-02-01"),"Inset day");
  assert.equal(nextUsualWeekEvents(timetable,"2027-02-01",1).some(row=>row.kind==="lesson"&&row.templateId==="school"),false);
});
test("class date bounds and safe metadata survive storage and date projection",async()=>{
  const {safeUsualWeekLink,cleanAcademicDateRange}=await import("../src/lib/usualWeek");
  const classWithDates={...school,startDate:"2027-01-04",endDate:"2027-01-11",teacher:"Mr Adams",room:"Lab 2",link:"https://school.example/class?x=1",termOnly:false};
  const restored=parseUsualWeek(JSON.stringify({mode:"weekly",slots:[classWithDates],terms:[{id:"one",title:"Spring",startDate:"2027-01-04",endDate:"2027-03-31"}]}));
  assert.equal(restored.terms?.length,1);
  const events=projectUsualWeek(restored,["2026-12-28","2027-01-04","2027-01-11","2027-01-18"]);
  assert.deepEqual(events.map(event=>event.date),["2027-01-04","2027-01-11"]);
  assert.equal(events[0].room,"Lab 2");assert.equal(events[0].teacher,"Mr Adams");assert.equal(events[0].link,classWithDates.link);
  assert.equal(safeUsualWeekLink("https://user:pass@example.com"),undefined);
  assert.equal(safeUsualWeekLink("javascript:alert(1)"),undefined);
  assert.equal(cleanAcademicDateRange({id:"bad",title:"Impossible",startDate:"2027-02-30",endDate:"2027-03-03"}),undefined);
  const bad=cleanUsualWeekSlot({...school,startDate:"2027-02-01",endDate:"2027-01-04"});
  assert.ok(bad);assert.equal(bad?.startDate,undefined);assert.equal(bad?.endDate,undefined);
});

import {setUsualWeekException,restoreUsualWeekOccurrence,originalUsualOccurrence} from "../src/lib/usualWeek";
test("a cancelled or moved class affects exactly one occurrence and the actual conflict projection",()=>{
  const timetable:UsualWeek={mode:"weekly",anchor:"",slots:[{id:"lesson1",title:"Biology",day:0,start:"09:00",duration:50,kind:"lesson",color:"mint",week:"both"}]};
  const jan4="2027-01-04",jan5="2027-01-05",jan11="2027-01-11";
  const cancelled=setUsualWeekException(timetable,{templateId:"lesson1",date:jan4,kind:"cancelled"})!;
  assert.equal(projectUsualWeek(cancelled,[jan4,jan11]).length,1);
  const moved=setUsualWeekException(cancelled,{templateId:"lesson1",date:jan4,kind:"moved",toDate:jan5,start:"14:00",duration:45})!;
  assert.equal(projectUsualWeek(moved,[jan4]).length,0);
  const actual=projectUsualWeek(parseUsualWeek(JSON.stringify(moved)),[jan5]);
  assert.equal(actual[0].originalDate,jan4);assert.equal(actual[0].start,"14:00");assert.equal(actual[0].duration,45);
  assert.equal(projectUsualWeek(restoreUsualWeekOccurrence(moved,"lesson1",jan4),[jan4,jan5]).length,1);
  assert.equal(originalUsualOccurrence(timetable,"lesson1",jan5),undefined);
  assert.equal(setUsualWeekException(timetable,{templateId:"lesson1",date:jan4,kind:"moved",toDate:jan5,start:"23:45",duration:45}),undefined);
  assert.equal(projectUsualWeek({...moved,slots:[]},[jan5]).length,0);
});
