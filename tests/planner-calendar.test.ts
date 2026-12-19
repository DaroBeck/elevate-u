import assert from "node:assert/strict";
import test from "node:test";
import {copyWeekPlan,displayDays,layoutCalendarBlocks,moveCalendar} from "../src/lib/plannerCalendar";
import {parsePlanner,type PlannerEntry} from "../src/lib/studyPlanner";
import {defaultAvailability,realisticPlan} from "../src/lib/realisticPlan";
const path="/gcse/biology/aqa";
const link=path+"/learning-checklist?"+new URLSearchParams({topic:JSON.stringify(["AQA","Cell biology","Cell structure"])});
const entry=(id:string, date:string,time:string,overrides:Partial<PlannerEntry>={}):PlannerEntry=>({id,date,time,title:id,duration:40,...overrides});

test("day, three days, Monday week and month navigate correctly around month and year ends",()=>{
  assert.deepEqual(displayDays("day","2027-01-01"),["2027-01-01"]);
  assert.deepEqual(displayDays("three","2026-12-31"),["2026-12-31","2027-01-01","2027-01-02"]);
  assert.equal(displayDays("week","2027-01-01")[0],"2026-12-28");
  assert.equal(moveCalendar("week","2026-12-28",1),"2027-01-04");
  assert.equal(moveCalendar("month","2028-01-31",1),"2028-02-29");
  assert.equal(displayDays("month","2027-02-05").length,28);
  assert.equal(displayDays("agenda","2027-02-05").at(-1),"2027-02-28");
});

test("copy keeps exact resource and subject colour, resets completion, skips automatic reviews and conflicts",()=>{
  const existing=[
    entry("read","2026-12-14","17:00",{subjectKey:path,resourceKind:"topic",sourceHref:link,color:"mint",status:"done",originalDuration:45,planKey:"old"}),
    entry("review","2026-12-15","17:00",{reviewStage:0}),
    entry("skipped","2026-12-15","18:00",{status:"skipped"}),
    entry("blocked","2026-12-16","18:00"),
    entry("exam-day","2026-12-17","16:00"),
    entry("existing","2026-12-23","18:00"),
  ];
  const result=copyWeekPlan("2026-12-17","2026-12-25",existing,[],["2026-12-24"]);
  assert.equal(result.conflicts,2);
  assert.deepEqual(result.copied.map(x=>[x.date,x.time,x.sourceHref,x.color,x.status,x.planKey]),[["2026-12-21","17:00",link,"mint",undefined,undefined]]);
  assert.equal(copyWeekPlan("2026-12-17","2026-12-18",existing).copied.length,0);
  assert.equal(copyWeekPlan("2026-12-17","2026-12-25",[entry("blocked","2026-12-16","18:00")],[entry("lesson","2026-12-23","18:20")]).copied.length,0);
});

test("calendar block lanes avoid overlaps and free their columns on adjacent events",()=>{
  const lanes=layoutCalendarBlocks([entry("a","2026-12-14","08:00"),entry("b","2026-12-14","08:15"),entry("c","2026-12-14","09:00")]);
  assert.deepEqual(lanes.map(({entry,lane,columns})=>[entry.id,lane,columns]),[["a",0,2],["b",1,2],["c",0,1]]);
});

test("saved study links preserve exact topics and papers but reject mismatched subjects and external paths",()=>{
  const paper=path+"/past-papers?"+new URLSearchParams({focusPaper:"2025|June 2025|Paper 1|Higher|8461/1H"});
  const entries=parsePlanner(JSON.stringify([
    entry("valid-topic","2026-12-14","10:00",{subjectKey:path,resourceKind:"topic",sourceHref:link,color:"rose"}),
    entry("valid-paper","2026-12-14","10:00",{subjectKey:path,resourceKind:"paper",sourceHref:paper}),
    entry("wrong-subject","2026-12-14","10:00",{subjectKey:"/gcse/chemistry/aqa",resourceKind:"paper",sourceHref:paper}),
    entry("external","2026-12-14","10:00",{subjectKey:path,resourceKind:"paper",sourceHref:"https://example.org/x"}),
  ]));
  assert.equal(entries.find(x=>x.id==="valid-topic")?.sourceHref,link);
  assert.equal(entries.find(x=>x.id==="valid-paper")?.sourceHref,paper);
  assert.equal(entries.find(x=>x.id==="wrong-subject")?.sourceHref,undefined);
  assert.equal(entries.find(x=>x.id==="external")?.sourceHref,undefined);
});

test("automatic weekly suggestions leave space around usual commitments",()=>{
  const plan=realisticPlan({subjects:[{key:path,label:"Biology"}],existing:[],blocked:[entry("club","2026-12-14","17:00",{duration:60})],exams:[],now:+new Date("2026-12-14T12:00"),availability:defaultAvailability,duration:25,limit:1});
  assert.equal(plan[0]?.date,"2026-12-14");
  assert.equal(plan[0]?.time,"18:00");
});
