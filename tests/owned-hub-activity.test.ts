import test from "node:test";
import assert from "node:assert/strict";
import { ownedActivityKey, readHubActivity, saveHubActivity, countBankQuestion } from "../src/components/hub/hubActivityStorage";
import { getTimer, setTimer } from "../src/components/studyTimer/studyTimerStore";
import { defaultTimer, startSession } from "../src/lib/studyTimer";
import { recordReadinessTimedStart, ownsReadinessTimedStart } from "../src/lib/examReadiness";
const data = new Map<string,string>();
const local = {getItem:(key:string)=>data.get(key)??null, setItem:(key:string,value:string)=>{data.set(key,value)}};
Object.defineProperty(globalThis,"localStorage",{value:local,configurable:true});
Object.defineProperty(globalThis,"window",{value:new EventTarget(),configurable:true});
const time=+new Date("2026-12-23T12:15:00");
const row={id:"focus:one",endedAt:time,seconds:1500,kind:"focus" as const};
test("owner-scoped focus, paper and bank activity remain separate and legacy remains untouched",()=>{
  data.clear();
  local.setItem("elevateu:hub-activity:v1",JSON.stringify([{...row,id:"prior"}]));
  assert.equal(saveHubActivity(row,"student-A"),true);
  assert.equal(saveHubActivity(row,"student-A"),true);
  countBankQuestion(time,"student-A");
  assert.equal(readHubActivity("student-A").length,2);
  assert.deepEqual(readHubActivity("student-B"),[]);
  assert.deepEqual(readHubActivity(null),[]);
  assert.equal(readHubActivity("visitor",true).length,1);
  assert.deepEqual(readHubActivity("visitor"),[]);
  assert.equal(JSON.parse(local.getItem(ownedActivityKey("student-A"))!)[0].seconds,1500);
  assert.equal(saveHubActivity(row,null),false);
});
test("paper start evidence belongs to exact owner and attempt",()=>{
  recordReadinessTimedStart(local,"student-A","course","paper",time);
  assert.equal(ownsReadinessTimedStart(local,"student-A","course","paper",time),true);
  assert.equal(ownsReadinessTimedStart(local,"student-B","course","paper",time),false);
  assert.equal(ownsReadinessTimedStart(local,"student-A","course","paper",time+1),false);
});

test("site-wide study timer resumes only for the owner that started it",()=>{
  const run=startSession(defaultTimer,{key:"/gcse/biology/aqa",name:"Biology"},time,0,"timer:owner-test");
  setTimer(run,"student-A");
  assert.equal(getTimer("student-A").session?.id,"timer:owner-test");
  assert.equal(getTimer("student-B").session,null);
  assert.equal(getTimer(null).session,null);
  assert.equal(getTimer("visitor").session,null);
});
