import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarDays, dateKey, dayAt, googleCalendarUrl, parsePlanner, studyCalendarFile, type PlannerEntry } from "../src/lib/studyPlanner";

const entry:PlannerEntry={id:"abc-1",title:"Biology, cells;\nrecall",date:"2026-12-13",time:"16:00",duration:45,subjectKey:"bio"};
test("planner month starts Monday and includes 42 cells only when needed",()=>{
  const days=calendarDays("2026-08");
  assert.equal(days.length,42);
  assert.equal(days[0],"2026-07-27");
  assert.equal(days.at(-1),"2026-09-06");
  assert.equal(calendarDays("2027-02").length,28);
  assert.equal(dateKey(dayAt("2028-02-29")),"2028-02-29");
});
test("planner parser validates dates, duration and time and sorts chronologically",()=>{
  const earlier={...entry,id:"early",time:"09:00"};
  const bad=[{...entry,id:"b",date:"2026-02-30"},{...entry,id:"c",duration:600},{...entry,id:"d",time:"24:05"},null];
  assert.deepEqual(parsePlanner(JSON.stringify([entry,...bad,earlier])),[earlier,entry]);
  assert.deepEqual(parsePlanner("malformed"),[]);
});
test("iCalendar and Google links agree on start and end, with escaped ICS text",()=>{
  const file=studyCalendarFile([entry],[{key:"bio",label:"AQA GCSE Biology"}],new Date("2026-01-01T00:00:00Z"));
  assert.match(file,/UID:abc-1@elevateu-planner/);
  assert.match(file,/SUMMARY:Biology\\, cells\\;\\nrecall/);
  assert.match(file,/DESCRIPTION:AQA GCSE Biology/);
  const url=new URL(googleCalendarUrl(entry,"AQA GCSE Biology"));
  assert.equal(url.hostname,"calendar.google.com");
  assert.equal(url.searchParams.get("text"),entry.title);
  const [start,end]=url.searchParams.get("dates")!.split("/");
  assert.ok(file.includes("DTSTART:"+start+"\r\n"));
  assert.ok(file.includes("DTEND:"+end+"\r\n"));
});
test("ICS line folding preserves multibyte title without exceeding 75 octets per line",()=>{
  const file=studyCalendarFile([{...entry,title:"中".repeat(100)}]);
  for(const line of file.split("\r\n")) assert.ok(Buffer.byteLength(line,"utf8")<=75);
  assert.ok(file.replace(/\r\n /g,"").includes("SUMMARY:"+"中".repeat(100)));
});
