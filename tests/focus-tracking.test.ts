import assert from "node:assert/strict";
import test from "node:test";
import {defaultTimer,startSession,pauseSession,resumeSession,finishSession,tick,parseTimer} from "../src/lib/studyTimer";
import {focusReport,studyRecords,tenMinuteGrid,manualConflict,taskEffort,exactIntervals,cleanManualStudy,focusRange} from "../src/lib/focusTracking";
import {parseActivities} from "../src/lib/hubActivity";
import {makeAssignment} from "../src/lib/studentAssignments";
import {pausePlannedClock,resumePlannedClock,plannedFocusReceipt,type PlannedRun} from "../src/lib/plannedStudy";
const t=+new Date(2026,11,23,23,50),minute=60000,sub={key:"custom:ucat",name:"UCAT"};
test("pause time is excluded and cross-midnight activity is correctly split",()=>{
 const started=startSession(defaultTimer,sub,t,0,"timer:one","Practice","/hub?view=tasks&taskId=abc","abc");
 const paused=pauseSession(started,t+5*minute),resumed=resumeSession(parseTimer(JSON.stringify(paused)),t+15*minute);
 const finish=finishSession(resumed,t+25*minute);
 assert.equal(finish.activity?.seconds,900);
 const row=parseActivities(JSON.stringify([finish.activity]))[0];
 assert.deepEqual(exactIntervals(row),[[t,t+5*minute],[t+15*minute,t+25*minute]]);
 const records=studyRecords([row]),day=focusRange(t,"day"),next=focusRange(t+25*minute,"day");
 assert.equal(focusReport(records,day.from,day.to).timed,300);
 assert.equal(focusReport(records,next.from,next.to).timed,600);
 assert.equal(records[0].subjectKey,"custom:ucat");assert.equal(records[0].taskId,"abc");
 assert.equal(tenMinuteGrid(records,day.from,day.to).at(-1)?.portions[0].seconds,300);
});
test("Pomodoro long break runs after chosen round count; gaps never bank focus",()=>{
 let s=startSession({...defaultTimer,mode:"pomodoro",focusMinutes:5,breakMinutes:3,longBreakMinutes:20,longBreakEvery:2},sub,t,0,"timer:pomo");
 s=tick(s,t+7*minute).state;assert.equal(s.session?.accumulatedMs,5*minute);assert.equal(s.session?.breakEndsAt,t+10*minute);
 s=resumeSession(s,t+10*minute);s=tick(s,t+18*minute).state;
 assert.equal(s.session?.breakEndsAt,t+38*minute);
 const f=finishSession(s,t+20*minute);
 assert.equal(f.activity?.seconds,600);assert.equal(f.activity?.details?.rounds,2);
 assert.deepEqual(exactIntervals(f.activity!),[[t,t+5*minute],[t+10*minute,t+15*minute]]);
});
test("legacy durations remain in totals without invented timestamps or task identity",()=>{
 const old={id:"old",endedAt:t,seconds:600,kind:"focus" as const,details:{subject:"UCAT",activity:"Practice"}};
 const records=studyRecords([old]);assert.equal(records[0].kind,"older");
 const report=focusReport(records,t-60000,t+60000);assert.equal(report.timed,600);assert.equal(report.unplaced,600);
 assert.equal(tenMinuteGrid(records,t-60000,t+60000)[0].portions.length,0);
});
test("manual records stay separate, cannot overlap exact sessions, and link by task ID",()=>{
 const a=makeAssignment({title:"Practice",estimateMinutes:30},"abc",t)!;
 const f=finishSession(startSession(defaultTimer,sub,t,0,"timer:task","Practice",undefined,"abc"),t+10*minute);
 const manual=cleanManualStudy({id:"manual:one",subjectKey:sub.key,subject:sub.name,activity:"Practice",start:t-20*minute,end:t-10*minute,taskId:"abc"})!;
 const records=studyRecords([f.activity!],[manual]);
 assert.deepEqual(taskEffort(a,records),{timed:600,manual:600,rounds:0,estimate:1800});
 assert.equal(manualConflict({...manual,id:"manual:two",start:t+1,end:t+minute},records),true);
 assert.equal(manualConflict(manual,records),false);
 const report=focusReport(records,t-30*minute,t+30*minute);assert.equal(report.timed,600);assert.equal(report.manual,600);
});
test("planned timer records exact intervals without counting paused minutes",()=>{
 const base:PlannedRun={id:"11111111-1111-1111-1111-111111111111",block:{id:"test",date:"2026-12-23",time:"23:50",title:"Practice",duration:20},deadline:t+20*minute,remainingMs:20*minute,examDates:[],intervals:[]};
 const paused=pausePlannedClock(base,t+5*minute),resumed=resumePlannedClock(paused,t+10*minute);
 const receipt=plannedFocusReceipt(resumed,t+20*minute);
 assert.equal(receipt.seconds,900);assert.deepEqual(receipt.intervals,[[t,t+5*minute],[t+10*minute,t+20*minute]]);
});
test("manual log and daily goal stay private and corrupt records aren't replaced",async()=>{
 const {saveManualStudy,setFocusGoal,removeManualStudy}=await import("../src/lib/focusLogStorage");
 const values=new Map<string,string>();
 const oldStorage=Object.getOwnPropertyDescriptor(globalThis,"localStorage"),oldWindow=Object.getOwnPropertyDescriptor(globalThis,"window");
 Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v)}});
 Object.defineProperty(globalThis,"window",{configurable:true,value:{dispatchEvent:()=>true}});
 try{
  const row={id:"manual:private",subjectKey:sub.key,subject:sub.name,activity:"Practice",start:t,end:t+minute};
  assert.equal(saveManualStudy("alice",row,[],t+minute),"saved");
  assert.equal(setFocusGoal("bob",90),true);
  assert.equal(JSON.parse(values.get("elevateu:focus-log:v1:bob")!).entries.length,0);
  assert.equal(JSON.parse(values.get("elevateu:focus-log:v1:alice")!).entries.length,1);
  const overlap={...row,id:"manual:overlap",start:t+100,end:t+minute+100};
  assert.equal(saveManualStudy("alice",overlap,[],t+minute+100),"conflict");
  assert.equal(removeManualStudy("alice",row.id),true);
  values.set("elevateu:focus-log:v1:broken","not json");
  assert.equal(setFocusGoal("broken",50),false);assert.equal(values.get("elevateu:focus-log:v1:broken"),"not json");
 }finally{if(oldStorage)Object.defineProperty(globalThis,"localStorage",oldStorage);else Reflect.deleteProperty(globalThis,"localStorage");if(oldWindow)Object.defineProperty(globalThis,"window",oldWindow);else Reflect.deleteProperty(globalThis,"window");}
});
