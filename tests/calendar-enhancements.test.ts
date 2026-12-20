import assert from "node:assert/strict";
import test from "node:test";
import {calendarClash,calendarDefaults,calendarSearch,findOpenStudySlots,matchesCalendarStatus,parseCalendarPreferences,validCalendarDate} from "../src/lib/calendarEnhancements";
import {defaultAvailability} from "../src/lib/realisticPlan";
import type {PlannerEntry} from "../src/lib/studyPlanner";

test("calendar preferences preserve false values and reject unknown views and hours",()=>{
  assert.deepEqual(parseCalendarPreferences(null),calendarDefaults);
  assert.deepEqual(parseCalendarPreferences(JSON.stringify({view:"three",compact:true,weekdays:true,startHour:18,exams:false,usual:false})),
    {view:"three",compact:true,weekdays:true,startHour:18,exams:false,usual:false});
  assert.equal(parseCalendarPreferences('{"view":"__proto__","startHour":44}').view,"week");
  assert.equal(validCalendarDate("2027-02-29"),false);
  assert.equal(validCalendarDate("2028-02-29"),true);
});

test("calendar search can find past blocks, dates, exams or exact course labels",()=>{
  const rows=[
    {title:"Résumé and essay",date:"2027-01-03",detail:"French"},
    {title:"Paper 1",date:"2026-12-19",detail:"Edexcel Biology · Done"},
    {title:"Paper 2",date:"2027-01-05",detail:"Edexcel Biology · Exam"},
  ];
  assert.deepEqual(calendarSearch(rows,"Edexcel biology","2027-01-01").map(x=>x.title),["Paper 2","Paper 1"]);
  assert.deepEqual(calendarSearch(rows,"resume","2027-01-01").map(x=>x.title),["Résumé and essay"]);
  assert.equal(calendarSearch(rows,"2026-12-19","2027-01-01")[0].title,"Paper 1");
  assert.equal(calendarSearch(rows,"","2027-01-01").length,2);
  const sample:PlannerEntry={id:"a",title:"a",date:"2027-01-01",time:"10:00",duration:30,status:"moved"};
  assert.equal(matchesCalendarStatus(sample,"open"),true);
  assert.equal(matchesCalendarStatus({...sample,status:"skipped"},"open"),false);
});

test("available slot search prefers free periods then checks for routine clashes and exam days",()=>{
  const day="2027-01-18";
  const dateNow=+new Date(day+"T08:00");
  const slot=(date:string,time:string,duration:number)=>({date,time,duration});
  const busy=[{...slot("2027-01-19","11:00",15),title:"Club",id:"club"},{...slot(day,"17:00",60),title:"Class",id:"class"}];
  const found=findOpenStudySlots({from:day,duration:25,now:dateNow,availability:defaultAvailability,busy,
    free:[slot("2027-01-19","11:00",60),slot("2027-01-20","11:00",60)],examDays:["2027-01-20"]});
  assert.deepEqual(found.slice(0,2).map(x=>[x.date,x.time,x.preferred]),[["2027-01-19","11:15",true],["2027-01-18","18:00",false]]);
  assert.ok(found.every(slot=>slot.date!=="2027-01-20"));
});

test("collision times handle adjacent and cross-midnight legacy entries",()=>{
  const old={id:"old",title:"Old block",date:"2027-01-17",time:"23:40",duration:40};
  assert.equal(calendarClash({date:"2027-01-18",time:"00:00",duration:15},[old])?.id,"old");
  assert.equal(calendarClash({date:"2027-01-18",time:"00:20",duration:15},[old]),undefined);
});
