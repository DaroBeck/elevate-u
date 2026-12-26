import test from "node:test";
import assert from "node:assert/strict";
import {cleanSchoolEvent,parseSchoolEvents,schoolDateRange,schoolDayClashes} from "../src/lib/schoolDay";
import {saveSchoolEvent,readSchoolEvents,deleteSchoolEvent} from "../src/lib/schoolDayStorage";
const event={id:"test",kind:"class" as const,title:"Biology workshop",date:"2027-01-21",time:"14:00",duration:50};
test("valid school events preserve separate identity and reject invalid times",()=>{
  assert.equal(cleanSchoolEvent(event)?.title,event.title);assert.equal(cleanSchoolEvent({...event,time:"23:45"}),undefined);
  assert.equal(cleanSchoolEvent({...event,href:"javascript:alert(1)"}),undefined);
  assert.equal(parseSchoolEvents(JSON.stringify([event,event])),null);
});
test("one-off events stay in their owner storage and edits do not affect others",()=>{
  const data=new Map<string,string>(),store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
  assert.equal(saveSchoolEvent("a",event,store),true);assert.equal(readSchoolEvents("b",store).length,0);
  assert.equal(saveSchoolEvent("a",{...event,time:"15:00"},store),true);assert.equal(readSchoolEvents("a",store)[0].time,"15:00");
  assert.equal(deleteSchoolEvent("a",event.id,store),true);assert.equal(readSchoolEvents("a",store).length,0);
});
test("day ranges and actual timed clashes exclude deadline markers and free periods",()=>{
  assert.deepEqual(schoolDateRange("2026-12-31",3),["2026-12-31","2027-01-01","2027-01-02"]);
  const base={...event,kind:"Lesson" as const};const other={...base,id:"b",time:"14:30"};
  assert.deepEqual([...schoolDayClashes([base,other,{...other,id:"deadline",kind:"Homework"}])],["test","b"]);
});
import {schoolAgendaIcs} from "../src/lib/schoolDay";
test("calendar exports respect chosen categories, retain real dates and no invented duration",()=>{
 const base={id:"a",date:"2027-01-21",title:"Biology, paper"};
 const ics=schoolAgendaIcs([{...base,kind:"Lesson",time:"09:00",duration:50},{...base,id:"b",kind:"Homework",time:"18:30"},{...base,id:"c",kind:"Board exam",time:"09:00"},{...base,id:"d",kind:"Reminder",title:"private"}],["Lesson","Homework","Board exam","Reminder"],new Date("2027-01-01T00:00:00Z"));
 assert.match(ics,/DTSTART;VALUE=DATE:20270121/);assert.match(ics,/Deadline: 18:30/);assert.match(ics,/TRANSP:TRANSPARENT/);assert.match(ics,/Recorded start: 09:00/);assert.doesNotMatch(ics,/private/);assert.match(ics,/SUMMARY:Biology\\, paper/);
});
