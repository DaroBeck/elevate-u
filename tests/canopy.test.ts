import assert from "node:assert/strict";
import test from "node:test";
import { remainingTime, transitionTimer, visibleTimer, type CanopyTimer } from "../src/lib/canopy";

const ready: CanopyTimer = {status:"ready",remainingMs:900000,deadline:null};
test("the countdown is anchored to the server deadline and pauses without losing time",()=>{
  const running = transitionTimer(ready,"start",1000)!;
  assert.equal(running.deadline,901000);
  assert.equal(remainingTime(running,5600),895400);
  const paused = transitionTimer(running,"pause",5600)!;
  assert.equal(paused.remainingMs,895400);
  assert.equal(remainingTime(paused,7250),895400);
  const resumed = transitionTimer(paused,"resume",7250)!;
  assert.equal(resumed.deadline,902650);
  assert.equal(remainingTime(resumed,7250),895400);
});

test("an elapsed timer ends for everyone even without a finish request",()=>{
  const running = transitionTimer(ready,"start",1000)!;
  assert.equal(visibleTimer(running,900999).status,"running");
  assert.deepEqual(visibleTimer(running,901000),{status:"finished",remainingMs:0,deadline:null});
  for(const action of ["start","pause","resume","finish"] as const) {
    assert.equal(transitionTimer(running,action,901000),null);
  }
});

test("an early finish preserves remaining time and cannot be restarted",()=>{
  assert.equal(transitionTimer(ready,"finish",1000),null);
  const early=transitionTimer(transitionTimer(ready,"start",1000)!,"finish",6000)!;
  assert.equal(early.remainingMs,895000);
  assert.equal(transitionTimer(early,"start",6500),null);
});

test("group plans are bounded text, reject common contact details and links", async () => {
  const {cleanCanopyPlanText}=await import("../src/lib/canopy");
  assert.equal(cleanCanopyPlanText("  Compare   methods  ",120,2),"Compare methods");
  for(const input of ["https://example.com","go to example.co.uk","name@example.org","call 07700 900123","line\nnext","hello".repeat(30)])
    assert.equal(cleanCanopyPlanText(input,120,2),undefined,input);
  assert.equal(cleanCanopyPlanText("",160),"");
  assert.equal(cleanCanopyPlanText("",120,2),undefined);
});

test("departures allow reuse of a free seat without taking the host seat", async () => {
  const {freeCanopySeat}=await import("../src/lib/canopy");
  assert.equal(freeCanopySeat([1,2,4].map(seat=>({seat}))),3);
  assert.equal(freeCanopySeat([1,2,3,4,5,6,7,8].map(seat=>({seat}))),undefined);
});
