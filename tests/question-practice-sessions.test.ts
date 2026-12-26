import assert from "node:assert/strict";
import test from "node:test";
import { beginQuestionFocus, checkpointQuestionFocus, setQuestionConfidence, lockQuestionConfidence, parsePracticeSession, pausePractice, practiceElapsed, practiceTotals, resumePractice, movePractice, submitPractice, readPracticeSessions, writePracticeSession, type PracticeSession } from "../src/lib/questionPracticeSessions";

class MemoryStorage {
  readonly data = new Map<string,string>();
  fail = false;
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k:string) {return this.data.get(k) ?? null;}
  setItem(k:string,v:string) {if(this.fail) throw new Error("quota"); this.data.set(k,v);}
}
const course="/a-level/biology/ocr-a";
function draft(attemptId="try-first", mode: PracticeSession["mode"]="practice"): PracticeSession {
  return { ids:["q1","q2","q3"], maxMarks:{q1:2,q2:4,q3:4}, at:0, mode, attemptId, startedAt:1000, savedAt:1000, runStartedAt:1000, elapsedMs:0, marks:{},prior:{},visited:["q1"], ...(mode==="exam" ? {deadline:61000,allowedMinutes:1}: {}) };
}

test("multiple unfinished sessions and submitted scorecards remain independently available under one account", () => {
  const storage = new MemoryStorage();
  const first = movePractice(draft(), 1, 4000);
  assert.ok(writePracticeSession(storage,"user_a",course,pausePractice(first,5000)));
  assert.ok(writePracticeSession(storage,"user_a",course,draft("try-second")));
  assert.ok(writePracticeSession(storage,"user_a",course,submitPractice(draft("try-third"),6000,["q1"],{q1:{awarded:2,max:2,method:"self"}})));
  const saved=readPracticeSessions(storage,"user_a",course);
  assert.equal(saved.length,3);
  assert.equal(saved.filter(s=>s.submittedAt===undefined).length,2);
  const paused=saved.find(s=>s.attemptId==="try-first")!;
  assert.equal(paused.at,1);
  assert.equal(paused.elapsedMs,4000);
  assert.deepEqual(paused.visited,["q1","q2"]);
  assert.deepEqual(readPracticeSessions(storage,"user_b",course),[]);
  assert.deepEqual(readPracticeSessions(storage,"visitor",course),[]);
  // Unattributed legacy browser sessions are untouched and never adopted into a different account.
  storage.setItem("eu-qbank-practice:"+course,JSON.stringify(first));
  assert.equal(readPracticeSessions(storage,"user_b",course).length,0);
  assert.ok(storage.getItem("eu-qbank-practice:"+course));
});

test("a quota failure cannot delete old attempts and a stale active tab cannot reopen a submitted exam", () => {
  const storage = new MemoryStorage();
  const old=draft("try-timed","exam");
  assert.ok(writePracticeSession(storage,"user_a",course,old));
  storage.fail=true;
  assert.equal(writePracticeSession(storage,"user_a",course,draft("try-new")),false);
  assert.equal(readPracticeSessions(storage,"user_a",course).length,1);
  storage.fail=false;
  const submitted=submitPractice(old,61000,[],{});
  assert.ok(writePracticeSession(storage,"user_a",course,submitted));
  assert.equal(writePracticeSession(storage,"user_a",course,{...old,savedAt:70000}),false);
  assert.equal(writePracticeSession(storage,"user_a",course,{...submitted,submittedAt:70000,savedAt:70000}),false);
  assert.equal(readPracticeSessions(storage,"user_a",course)[0].submittedAt,61000);
});

test("exam time continues during an interrupted session, actual elapsed time cannot exceed the allowed interval", () => {
  const timed=draft("try-timed","exam");
  const paused=pausePractice(timed,11000);
  const resumed=resumePractice(paused,41000);
  assert.equal(practiceElapsed(resumed,41000),40000);
  assert.equal(practiceElapsed(resumed,91000),60000);
  assert.equal(submitPractice(resumed,91000,[],{}).elapsedMs,60000);
});

test("untimed resumption excludes time spent closed since its last checkpoint", () => {
  const interrupted={...draft(),savedAt:11000};
  const resumed=resumePractice(interrupted,91000);
  assert.equal(practiceElapsed(resumed,96000),15000);
  const paused=pausePractice(resumed,96000);
  assert.equal(practiceElapsed(paused,100000),15000);
});

test("scorecard distinguishes awarded maximum for marked questions from all-test maximum and skipped questions", () => {
  const result=submitPractice(movePractice(draft(),1,2000),6000,["q1","q2"],{q1:{awarded:2,max:2,method:"self"}});
  const totals=practiceTotals(result,id=>result.maxMarks?.[id]);
  assert.equal(totals.markedPercent,100);
  assert.equal(totals.fullPercent,20);
  assert.equal(totals.markedMax,2);
  assert.equal(totals.allMax,10);
  assert.equal(totals.skipped,1);
  assert.equal(totals.unvisited,1);
  const changed=practiceTotals(result,id=>id==="q3"?undefined:result.maxMarks?.[id]);
  assert.equal(changed.unavailable,1);
  assert.equal(changed.fullPercent,20,"retain the original exam maximum after a source is withdrawn");
});

test("malformed records never render as a valid practice session", () => {
  assert.equal(parsePracticeSession('{"attemptId":"bad","ids":["q1"]}'),undefined);
  assert.equal(parsePracticeSession(JSON.stringify({...draft(),at:4})),undefined);
  assert.equal(parsePracticeSession(JSON.stringify({...draft("try-timed","exam"),deadline:undefined})),undefined);
  assert.deepEqual(parsePracticeSession(JSON.stringify({...draft(),marks:{q1:{awarded:99,max:2,method:"self"}}}))?.marks,{});
});

test("question flags persist through leave, resume and submission without retaining unknown ids", ()=>{
  const storage=new MemoryStorage();
  const d={...draft(),flagged:["q2","q2","unknown"]};
  const paused=pausePractice(d,4000);
  assert.ok(writePracticeSession(storage,"user_a",course,paused));
  const restored=readPracticeSessions(storage,"user_a",course)[0];
  assert.deepEqual(restored.flagged,["q2"]);
  assert.deepEqual(submitPractice(resumePractice(restored,5000),6000,[],{}).flagged,["q2"]);
});

test("question focus measures repeated visits, stops when hidden, and resumes without counting away time", () => {
  let s = beginQuestionFocus({...draft(),questionTiming:{byId:{}}},1000,true);
  s=checkpointQuestionFocus(s,4000,false); // tab hidden
  s=checkpointQuestionFocus(s,24000,false); // still hidden
  s=checkpointQuestionFocus(s,30000,true);
  s=movePractice(s,1,32000);
  s=beginQuestionFocus(s,32000,true);
  s=movePractice(s,0,36000);
  s=beginQuestionFocus(s,36000,true);
  s=pausePractice(s,37000);
  assert.deepEqual(s.questionTiming?.byId,{q1:6000,q2:4000});
  const stored=parsePracticeSession(JSON.stringify(s))!;
  assert.equal(stored.questionTiming?.focusStartedAt,undefined);
  s=beginQuestionFocus(resumePractice(stored,100000),100000,true);
  s=submitPractice(s,102000,[],{});
  assert.deepEqual(s.questionTiming?.byId,{q1:8000,q2:4000});
  assert.equal(s.questionTiming?.focusStartedAt,undefined);
});
test("exam deadline and foreground question time are separate, including a sleeping tab", () => {
  let s = beginQuestionFocus({...draft("try-time","exam"),questionTiming:{byId:{}}},1000,true);
  s=checkpointQuestionFocus(s,6000,false);
  s=beginQuestionFocus(s,51000,true);
  assert.equal(practiceElapsed(s,51000),50000);
  s=submitPractice(s,70000,[],{});
  assert.equal(s.elapsedMs,60000);
  assert.deepEqual(s.questionTiming?.byId,{q1:15000});
  let sleeping=beginQuestionFocus({...draft(),questionTiming:{byId:{}}},1000,true);
  sleeping=checkpointQuestionFocus(sleeping,3600000,true);
  assert.equal(sleeping.questionTiming?.byId.q1,0);
  assert.equal(sleeping.questionTiming?.partial,true);
});
test("restoring a checkpoint never counts a persisted live anchor", () => {
  const s=checkpointQuestionFocus(beginQuestionFocus({...draft(),questionTiming:{byId:{}}},1000,true),11000,true);
  const stored=parsePracticeSession(JSON.stringify({...s,savedAt:11000}))!;
  assert.equal(stored.questionTiming?.focusStartedAt,undefined);
  const resumed=beginQuestionFocus(resumePractice(stored,91000),91000,true);
  assert.deepEqual(submitPractice(resumed,94000,[],{}).questionTiming?.byId,{q1:13000});
  assert.equal(beginQuestionFocus(draft(),10000,true).questionTiming?.partial,true);
});
test("confidence can be chosen, changed and cleared before checking; revealing or submitting locks it", () => {
  let s=setQuestionConfidence(draft(),"q1","guessed",1100);
  s=setQuestionConfidence(s,"q1","unsure",1200);
  s=setQuestionConfidence(s,"q1",undefined,1300);
  assert.deepEqual(s.confidence,{});
  s=setQuestionConfidence(s,"q1","guessed",1400);
  s=lockQuestionConfidence(s,["q1","q2","unknown"]);
  const restored=parsePracticeSession(JSON.stringify(s))!;
  assert.equal(restored.confidence?.q1,"guessed");
  assert.deepEqual(restored.confidenceLocked,["q1","q2"]);
  assert.equal(setQuestionConfidence(restored,"q1","confident",1500),restored);
  assert.equal(setQuestionConfidence(restored,"q2","confident",1500),restored);
  const card=submitPractice(restored,2000,["q1"],{q1:{awarded:2,max:2,method:"checked"}});
  assert.equal(setQuestionConfidence(card,"q3","confident",3000),card);
  const timed=draft("try-expired","exam");
  assert.equal(setQuestionConfidence(timed,"q1","confident",61000),timed);
});
test("untrusted question timing and confidence are restricted to attempt IDs and valid values",()=>{
  const parsed=parsePracticeSession(JSON.stringify({...draft(),questionTiming:{byId:{q1:3000,q2:-1,q3:"10",unknown:3000},focusStartedAt:1000},confidence:{q1:"guessed",q2:"after",unknown:"confident"},confidenceLocked:["q1","unknown"]}))!;
  assert.deepEqual(parsed.questionTiming,{byId:{q1:3000}});
  assert.deepEqual(parsed.confidence,{q1:"guessed"});
  assert.deepEqual(parsed.confidenceLocked,["q1"]);
});
