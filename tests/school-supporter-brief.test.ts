import assert from "node:assert/strict";
import test from "node:test";
import {createSupporterBrief} from "../src/lib/schoolSupporterBrief";
import type {SchoolAgendaItem} from "../src/lib/studyPlannerAssistant";
const today="2026-12-23";
const agenda:SchoolAgendaItem[]=[
  {id:"1",kind:"homework",title:"Chemistry presentation",date:"2026-12-22",time:"17:00",...{notes:"Private notes",teacherMessage:"Teacher private"}},
  {id:"2",kind:"exam",title:"Previous week",date:"2026-12-20"},
  {id:"3",kind:"reminder",title:"Already done",date:today,done:true},
];
const grades=[{subject:"Biology",grade:"A"}];
test("the default briefing contains counts, not titles, times, grades or notes",()=>{
 const text=createSupporterBrief(today,agenda,grades,{schedule:true,details:false,grades:false});
 assert.match(text,/2026-12-21 to 2026-12-27/);
 assert.match(text,/Homework: 1/);
 assert.doesNotMatch(text,/Chemistry|17:00|Biology|Private|Teacher|Previous|Already done/);
});
test("explicit selections allow titles and grades, never other fields",()=>{
 const text=createSupporterBrief(today,agenda,grades,{schedule:true,details:true,grades:true});
 assert.match(text,/2026-12-22 · 17:00 · Homework · Chemistry presentation/);
 assert.match(text,/Biology: A/);
 assert.doesNotMatch(text,/Private|Teacher|Previous|Already done/);
 assert.doesNotMatch(createSupporterBrief(today,agenda,grades,{schedule:false,details:true,grades:true}),/Chemistry/);
});
