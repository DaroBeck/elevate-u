import test from "node:test";
import assert from "node:assert/strict";
import {focusLaunchChoices,focusResourceHref} from "../src/lib/focusLaunch";
import {defaultTimer,finishSession,startSession,parseTimer} from "../src/lib/studyTimer";
const subject={path:"/gcse/biology/aqa",name:"Biology",board:"AQA",level:"GCSE"};
const base={subjects:[subject],paused:[],today:"2026-12-23",now:+new Date("2026-12-23T12:00")};
test("focus launch keeps current and upcoming planned blocks ahead of optional recommendation",()=>{
  const entries=[{id:"later",title:"Paper revision",date:base.today,time:"15:00",duration:25,subjectKey:subject.path},{id:"now",title:"Cell structure",date:base.today,time:"11:50",duration:25,subjectKey:subject.path},{id:"old",title:"Earlier",date:base.today,time:"09:00",duration:15},{id:"done",title:"Completed",date:base.today,time:"11:55",duration:20,status:"done" as const}];
  assert.deepEqual(focusLaunchChoices({...base,entries}).map(c=>c.id),["plan:now","plan:later","plan:old","custom"]);
  assert.equal(focusLaunchChoices({...base,entries,paused:[subject.path]})[0].id,"plan:old");
});
test("links remain internal and busy week offers a short option",()=>{
  assert.equal(focusResourceHref("//evil.example"),undefined);
  assert.equal(focusResourceHref("/foo/..//evil.example"),undefined);
  assert.equal(focusResourceHref("/redirect?url=https://evil.example"),undefined);
  assert.equal(focusResourceHref("/\\evil.example"),undefined);
  assert.equal(focusResourceHref("/gcse/biology/aqa/question-bank?topic=1"),"/gcse/biology/aqa/question-bank?topic=1");
  assert.equal(focusLaunchChoices({...base,entries:[],busy:true}).at(-1)?.minutes,10);
});
test("task title survives timer reload and is written to Progress as actual focus time",()=>{
  const started=startSession({...defaultTimer,mode:"countdown",countdownMinutes:10},{key:subject.path,name:"Biology"},100000,0,"timer:launch","Cell structure","/gcse/biology/aqa/question-bank?topic=1");
  const reread=parseTimer(JSON.stringify(started));
  assert.equal(reread.session?.activity,"Cell structure");
  assert.equal(reread.session?.resourceHref,"/gcse/biology/aqa/question-bank?topic=1");
  const finish=finishSession(reread,160000);
  assert.equal(finish.summary?.seconds,60);
  assert.equal(finish.activity?.details?.activity,"Cell structure");
  assert.equal(finish.activity?.details?.subjectKey,subject.path);
  assert.equal(finishSession(finish.state,170000).activity,undefined);
});
test("assignment calendar block links only to the matching local workspace",async()=>{
  const {parsePlanner}=await import("../src/lib/studyPlanner");
  const row={id:"local",title:"Essay",date:base.today,time:"14:00",duration:30,planKey:"assignment:exact",sourceHref:"/hub?view=assignments&assignmentId=exact"};
  assert.equal(parsePlanner(JSON.stringify([row]))[0].sourceHref,row.sourceHref);
  assert.equal(parsePlanner(JSON.stringify([{...row,sourceHref:"/hub?view=assignments&assignmentId=other"}]))[0].sourceHref,undefined);
});
