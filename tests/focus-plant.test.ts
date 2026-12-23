import assert from "node:assert/strict";
import test from "node:test";
import {defaultTimer,startSession,pauseSession,resumeSession,finishSession,tick,parseTimer} from "../src/lib/studyTimer";
import {cleanPlanting,cleanPlantReceipt,growthProgress} from "../src/lib/focusPlant";
import {forestTrees,forestPeriod,forestSummary} from "../src/lib/forest";
import {parseActivities} from "../src/lib/hubActivity";
import {gardenForestHistory,parseGardenWorld,initialWorld} from "../src/lib/gardenWorld";
const subject={key:"/gcse/biology/aqa",name:"Biology"},t=+new Date(2026,11,23,10),m=60_000;
test("selected species and plant goal survive reload; pauses do not grow the plant",()=>{
  const s=startSession(defaultTimer,subject,t,0,"timer:seed","Homework",undefined,"task1",{species:3,goalMinutes:5});
  const p=pauseSession(s,t+3*m);const r=resumeSession(parseTimer(JSON.stringify(p)),t+7*m);
  assert.deepEqual(r.session?.planting,{species:3,goalMs:5*m});
  assert.equal(growthProgress(r.session!.planting!,3*m).stage,2);
  const f=finishSession(r,t+9*m);assert.equal(f.summary?.planting?.result,"grown");
  const rows=parseActivities(JSON.stringify([f.activity]));const trees=forestTrees(rows,t+10*m);
  assert.equal(trees.length,1);assert.equal(trees[0].species,3);assert.equal(trees[0].minutes,5);assert.equal(trees[0].taskId,"task1");
  const history=gardenForestHistory([],rows,t+10*m);
  assert.deepEqual(parseGardenWorld(JSON.stringify({...initialWorld,forest:history})).forest,history);
  assert.deepEqual(gardenForestHistory(history,[...rows,...rows],t+11*m),history);
});
test("ending a longer countdown early keeps measured time but does not plant a completed tree",()=>{
  const s=startSession({...defaultTimer,mode:"countdown",countdownMinutes:25},subject,t,0,"timer:early",undefined,undefined,undefined,{species:1});
  const f=finishSession(s,t+12*m);
  assert.equal(f.activity?.seconds,720);assert.equal(f.summary?.planting?.result,"unfinished");
  assert.deepEqual(forestTrees(parseActivities(JSON.stringify([f.activity])),t+13*m),[]);
  assert.equal(forestTrees([{id:"old",kind:"focus",endedAt:t,seconds:720}],t+13*m).length,1);
});
test("completed countdown is clamped at goal, completed Pomodoro first round persists across rest",()=>{
  const start=startSession({...defaultTimer,mode:"countdown",countdownMinutes:5},subject,t,0,"timer:done");
  const done=finishSession(tick(start,t+20*m).state,t+20*m);
  assert.equal(done.activity?.seconds,300);assert.equal(done.activity?.details?.planting?.result,"grown");
  const pomo=startSession({...defaultTimer,mode:"pomodoro",focusMinutes:5},subject,t,0,"timer:pomo");
  const rest=tick(pomo,t+5*m).state;
  const f=finishSession(rest,t+6*m);
  assert.equal(f.activity?.seconds,300);assert.equal(f.activity?.details?.planting?.result,"grown");
});
test("malformed species/goal rejected and exact subject and species counts retained",()=>{
  assert.equal(cleanPlanting({species:99,goalMs:300000}),undefined);
  assert.equal(cleanPlanting({species:1,goalMs:1000}),undefined);
  assert.equal(cleanPlantReceipt({species:1,goalSeconds:5,result:"grown"}),undefined);
  const a={id:"x",kind:"focus" as const,endedAt:t,seconds:600,details:{subject:"Biology",subjectKey:"/gcse/biology/aqa",activity:"Study",planting:{species:1,goalSeconds:600,result:"grown" as const}}};
  const b={...a,id:"y",details:{...a.details,planting:{...a.details.planting,species:2}}};
  const c={...b,id:"z",details:{...b.details,subjectKey:"/igcse/biology/edexcel"}};
  const summary=forestSummary(forestTrees([a,b,c],t));
  assert.equal(summary.trees,3);assert.equal(summary.subjects.length,2);assert.deepEqual(summary.subjects[0].varieties,[1,2]);
});
test("forest navigates precise local date, week and month and never includes future",()=>{
  const month=forestPeriod("month",t,-1);assert.equal(new Date(month.from).getMonth(),10);assert.equal(new Date(month.to).getMonth(),11);
  const day=forestPeriod("day",t,-1);assert.equal(new Date(day.from).getDate(),22);assert.equal(new Date(day.to).getHours(),0);
  assert.equal(forestPeriod("week",t).to,t+1);
});
test("planned planting goal matches the exact scheduled focus duration",async()=>{
  const {parsePlannedRun,plannedFocusReceipt,pausePlannedClock,resumePlannedClock}=await import("../src/lib/plannedStudy");
  const run={id:"11111111-1111-1111-1111-111111111111",block:{id:"test",date:"2026-12-23",time:"10:00",title:"Biology",duration:15},deadline:t+15*m,remainingMs:15*m,examDates:[],intervals:[],planting:{species:4,goalMs:15*m}};
  const restored=parsePlannedRun(JSON.stringify(run))!;
  assert.deepEqual(restored.planting,run.planting);
  const paused=pausePlannedClock(restored,t+5*m),resumed=resumePlannedClock(paused,t+10*m);
  assert.equal(plannedFocusReceipt(resumed,t+20*m).seconds,900);
  assert.equal(parsePlannedRun(JSON.stringify({...run,planting:{species:1,goalMs:5*m}}))?.planting,undefined);
});
