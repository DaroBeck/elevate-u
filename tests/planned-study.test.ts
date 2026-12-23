import test from "node:test";
import assert from "node:assert/strict";
import {
  matchPlannedPaper, parsePlannedRun, pausePlannedClock, plannerStorageKey, plannedFocusReceipt,
  plannedRemaining, plannedRunHref, resumePlannedClock, type PlannedRun,
} from "../src/lib/plannedStudy";
import type { PlannerEntry } from "../src/lib/studyPlanner";
import { preparePlannedStudy, readPlannedStudy, discardPlannedStudy, dismissPlannedFinish, finishPlannedStudy, markFinishedBlockDone } from "../src/components/hub/plannedStudyStorage";

const start = +new Date("2026-12-19T12:00:00");
const path = "/gcse/biology/aqa";
const entry: PlannerEntry = {id:"cells",title:"Cell structure", date:"2026-12-19",time:"13:15",duration:35,subjectKey:path};
const id = "00000000-0000-4000-8000-000000000001";
const draft: PlannedRun = {id,block:entry,examDates:[],deadline:start+35*60_000,remainingMs:35*60_000};

function fakeBrowser(initial: Record<string,string> = {}) {
  const data = new Map(Object.entries(initial));
  let blocked = "";
  const fakeWindow = new EventTarget();
  const fakeStorage = {
    getItem(key:string) {return data.get(key) ?? null;},
    removeItem(key:string) {data.delete(key);},
    setItem(key:string,value:string) {if(key===blocked)throw new Error("Quota");data.set(key,value);},
  };
  Object.defineProperty(globalThis,"window",{value:fakeWindow,configurable:true});
  Object.defineProperty(globalThis,"localStorage",{value:fakeStorage,configurable:true});
  return {
    write: fakeStorage.setItem,
    block(key:string){blocked=key;},
    activities:()=>[...data].filter(([key])=>key.startsWith("elevateu:hub-activity:owner:v1:")).flatMap(([,value])=>JSON.parse(value)),
    plan:(owner:string)=>JSON.parse(data.get(plannerStorageKey(owner))??"[]") as PlannerEntry[],
  };
}

test("a custom 35-minute plan uses only active time, excluding a pause",()=>{
  const paused=pausePlannedClock(draft,start+120_000);
  assert.equal(plannedRemaining(paused,start+5*60_000),33*60_000);
  const resumed=resumePlannedClock(paused,start+5*60_000);
  const receipt=plannedFocusReceipt(resumed,start+6*60_000);
  assert.equal(receipt.seconds,180);
  const elapsed=plannedFocusReceipt(resumed,start+40*60_000);
  assert.equal(elapsed.seconds,2100);
  assert.equal(elapsed.endedAt,start+38*60_000);
});

test("only a matching planned ID, exact course and exact paper selector can open a planned attempt",()=>{
  const exact="June 2024|8461/1H|Biology";
  const run={...draft,deadline:null,block:{...entry,resourceKind:"paper" as const,
    sourceHref:path+"/past-papers?"+new URLSearchParams({focusPaper:exact})}};
  const recovered=parsePlannedRun(JSON.stringify(run));
  assert.ok(recovered);
  const href=plannedRunHref(recovered);
  assert.ok(href);
  const url=new URL(href,"https://elevateu.invalid");
  assert.equal(matchPlannedPaper(recovered,url.searchParams,path),exact);
  assert.equal(matchPlannedPaper(recovered,url.searchParams,"/gcse/biology/ocr"),undefined);
  url.searchParams.set("focusPaper","unrelated-paper");
  assert.equal(matchPlannedPaper(recovered,url.searchParams,path),undefined);
  assert.equal(parsePlannedRun(JSON.stringify({...run,id:"injected"})),undefined);
});

test("completion is idempotent and does not update a duplicate title or another account",()=>{
  const owner="receipt-owner", other="other-user", planKey=plannerStorageKey(owner);
  const otherSlot={...entry,id:"copy",time:"15:30"};
  const browser=fakeBrowser({[planKey]:JSON.stringify([entry,otherSlot]),[plannerStorageKey(other)]:JSON.stringify([entry])});
  const choice=preparePlannedStudy(owner,entry,"Biology · GCSE · AQA",[],start);
  assert.ok(choice.ok);
  assert.equal(readPlannedStudy(other),undefined);
  assert.equal(preparePlannedStudy(owner,otherSlot,"Biology",[],start).ok,false);
  const same=preparePlannedStudy(owner,entry,"Biology",[],start);
  assert.ok(same.ok);
  assert.equal(same.run.id,choice.run.id);
  const receipt={endedAt:start+5*60_000,seconds:300};
  browser.block("elevateu:planned-study:completions:v1:"+owner);
  assert.equal(finishPlannedStudy(owner,choice.run.id,receipt),"storage");
  assert.equal(browser.activities().length,1);
  browser.block("");
  assert.equal(finishPlannedStudy(owner,choice.run.id,{...receipt,seconds:320}),"ready");
  assert.equal(finishPlannedStudy(owner,choice.run.id,receipt),"obsolete");
  assert.equal(browser.activities().length,1);
  assert.equal(browser.activities()[0].seconds,300);
  assert.equal(browser.activities()[0].details.subjectKey,path);
  assert.equal(browser.plan(other).find(x=>x.id===entry.id)?.status,undefined);
  assert.equal(browser.plan(owner).find(x=>x.id==="copy")?.status,undefined);
  assert.equal(browser.plan(owner).find(x=>x.id===entry.id)?.status,undefined);
  assert.equal(browser.plan(owner).filter(x=>x.reviewStage!==undefined).length,0);
  assert.equal(markFinishedBlockDone(other,choice.run.id),"obsolete");
  assert.equal(markFinishedBlockDone(owner,choice.run.id),"done");
  assert.equal(markFinishedBlockDone(owner,choice.run.id),"obsolete");
  assert.equal(browser.activities().length,1);
  assert.equal(browser.plan(owner).find(x=>x.id===entry.id)?.status,"done");
  assert.equal(browser.plan(owner).filter(x=>x.reviewStage!==undefined).length,1);
});

test("discarding contributes no time, and a manually skipped block is never marked Done",()=>{
  const owner="discard-test", planKey=plannerStorageKey(owner);
  const browser=fakeBrowser({[planKey]:JSON.stringify([entry])});
  const first=preparePlannedStudy(owner,entry,"Biology",[],start);
  assert.ok(first.ok);
  assert.equal(discardPlannedStudy(owner,first.run.id),true);
  assert.equal(browser.activities().length,0);
  assert.notEqual(browser.plan(owner)[0].status,"done");
  const next=preparePlannedStudy(owner,entry,"Biology",[],start+8000);
  assert.ok(next.ok);
  assert.notEqual(next.run.id,first.run.id);
  browser.write(planKey,JSON.stringify([{...entry,status:"skipped"}]));
  assert.equal(finishPlannedStudy(owner,next.run.id,{endedAt:start+10_000,seconds:2}),"log-only");
  assert.equal(browser.plan(owner)[0].status,"skipped");
  assert.equal(browser.activities()[0].seconds,2);
});

test("leave planned preserves progress, frees the clock, and cannot later mark the old choice",()=>{
  const owner="leave-planned", planKey=plannerStorageKey(owner);
  const browser=fakeBrowser({[planKey]:JSON.stringify([entry])});
  const session=preparePlannedStudy(owner,entry,"Biology",[],start);
  assert.ok(session.ok);
  assert.equal(finishPlannedStudy(owner,session.run.id,{endedAt:start+45_000,seconds:45}),"ready");
  assert.equal(readPlannedStudy(owner),undefined);
  assert.equal(dismissPlannedFinish(owner,session.run.id),true);
  assert.equal(markFinishedBlockDone(owner,session.run.id),"obsolete");
  assert.equal(browser.activities()[0].seconds,45);
  assert.notEqual(browser.plan(owner)[0].status,"done");
  assert.ok(preparePlannedStudy(owner,entry,"Biology",[],start+60_000).ok);
});

test("a block skipped after the timer finishes stays skipped",()=>{
  const owner="skipped-after-timer", planKey=plannerStorageKey(owner);
  const browser=fakeBrowser({[planKey]:JSON.stringify([entry])});
  const session=preparePlannedStudy(owner,entry,"Biology",[],start);
  assert.ok(session.ok);
  assert.equal(finishPlannedStudy(owner,session.run.id,{endedAt:start+25_000,seconds:25}),"ready");
  browser.write(planKey,JSON.stringify([{...entry,status:"skipped"}]));
  assert.equal(markFinishedBlockDone(owner,session.run.id),"log-only");
  assert.equal(browser.activities()[0].seconds,25);
  assert.equal(browser.plan(owner)[0].status,"skipped");
});
