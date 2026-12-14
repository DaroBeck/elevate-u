import assert from "node:assert/strict";
import { test } from "node:test";
import { durationFor, finishFocus, initialClock, parseFocusClock, pauseFocus, resumeFocus, skipRest, startFocus, timeLeft } from "../src/lib/focusClock";

const minute=60_000;
const t=1_800_000_000_000;
const id="focus:test";

test("Pomodoro alternates 25-minute focus with 5-minute breaks and a 15-minute fourth break",()=>{
  let state=initialClock;
  for(let round=1;round<=4;round++){
    assert.equal(durationFor(state),25*minute);
    const focus=finishFocus(startFocus(state,id,t),t+26*minute);
    assert.equal(focus.activity?.seconds,1500);
    assert.equal(focus.activity?.endedAt,t+25*minute);
    assert.equal(focus.state.rounds,round);
    assert.equal(focus.state.phase,round===4?"long":"short");
    const rest=durationFor(focus.state);
    assert.equal(rest,(round===4?15:5)*minute);
    assert.equal(focus.state.run,null);
    const finished=finishFocus(startFocus(focus.state,id,t),t+rest);
    assert.equal(finished.activity,undefined);
    assert.equal(finished.state.phase,"focus");
    state=finished.state;
  }
  assert.equal(state.rounds,0);
});

test("pause, resume and a reload exclude time paused",()=>{
  const active=startFocus(initialClock,id,t);
  const paused=pauseFocus(active,t+10*minute);
  assert.equal(timeLeft(paused.run!,t+60*minute),15*minute);
  const rehydrated=parseFocusClock(JSON.stringify(paused),null);
  const resumed=resumeFocus(rehydrated,t+60*minute);
  const done=finishFocus(resumed,t+75*minute);
  assert.equal(done.activity?.seconds,1500);
  assert.equal(done.state.rounds,1);
});

test("stopping early logs actual focus without moving the round, and skipping a break starts nothing",()=>{
  const early=finishFocus(pauseFocus(startFocus(initialClock,id,t),t+7*minute),t+50*minute);
  assert.equal(early.activity?.seconds,420);
  assert.equal(early.state.rounds,0);
  assert.equal(early.state.phase,"focus");
  assert.equal(skipRest({...initialClock,rounds:4,phase:"long"}).rounds,0);
  assert.equal(skipRest({...initialClock,rounds:2,phase:"short"}).rounds,2);
  assert.equal(skipRest({...initialClock,rounds:2,phase:"short"}).run,null);
});

test("existing single sprints migrate without losing elapsed time",()=>{
  const legacy=parseFocusClock(null,JSON.stringify({id,start:t,end:t+45*minute}));
  assert.equal(legacy.mode,"sprint");
  assert.equal(legacy.sprint,45);
  assert.equal(timeLeft(legacy.run!,t+20*minute),25*minute);
  const done=finishFocus(legacy,t+48*minute);
  assert.equal(done.activity?.seconds,2700);
  assert.equal(done.state.phase,"focus");
  assert.equal(done.state.run,null);
});

test("malformed state cannot create an active or indefinite timer",()=>{
  assert.deepEqual(parseFocusClock("malformed",null),initialClock);
  assert.deepEqual(parseFocusClock('{"run":{"id":"bad","durationMs":60000,"remainingMs":100000,"deadline":null}}',null),initialClock);
});
