import assert from "node:assert/strict";
import test from "node:test";
import { getPracticeResume, practiceCourseLabel, readPracticeResumes, resumeAttemptId } from "../src/lib/questionPracticeResume";
import { parseExactResume, resumeForCourse } from "../src/lib/exactStudyResume";
import { practiceElapsed, resumePractice, submitPractice, writePracticeSession, type PracticeSession } from "../src/lib/questionPracticeSessions";

class MemoryStorage {
  data = new Map<string,string>();
  get length() { return this.data.size; }
  key(i:number) { return [...this.data.keys()][i] ?? null; }
  getItem(k:string) { return this.data.get(k) ?? null; }
  setItem(k:string,v:string) { this.data.set(k,v); }
}
const biology="/a-level/biology/ocr-a", chemistry="/a-level/chemistry/edexcel";
const owner="user:test";
function session(id: string, savedAt: number, mode: PracticeSession["mode"]="practice"): PracticeSession {
  return {attemptId:id,ids:["one","two"],at:1,mode,savedAt,startedAt:1000,elapsedMs:0,runStartedAt:1000,visited:["one","two"],flagged:["two"],marks:{},prior:{},...(mode==="exam"?{deadline:61000,allowedMinutes:1}:{})};
}
test("My Desk lists all unfinished sessions and restores the specific course and attempt",()=>{
  const storage = new MemoryStorage();
  const bio = session("try-bio",8000), chem = session("try-chem",11000,"exam");
  assert.ok(writePracticeSession(storage,owner,biology,bio));
  assert.ok(writePracticeSession(storage,owner,chemistry,chem));
  assert.ok(writePracticeSession(storage,owner,biology,session("try-other",10000)));
  assert.ok(writePracticeSession(storage,owner,biology,submitPractice(session("try-done",12000),12000,[],{})));
  assert.ok(writePracticeSession(storage,"other",biology,session("try-hidden",13000)));
  const links = readPracticeResumes(storage,owner);
  assert.deepEqual(links.map(s=>s.href), [
    chemistry+"/question-bank?resumeSession=try-chem",
    biology+"/question-bank?resumeSession=try-other",
    biology+"/question-bank?resumeSession=try-bio",
  ]);
  assert.equal(resumeForCourse(links[0], biology,links)?.href,links[1].href);
  assert.equal(links[0].deadline,61000);
  assert.equal(links[2].question,2);
  assert.equal(links[2].flags,1);
  assert.equal(practiceCourseLabel(biology),"A Level · Biology · OCR A");
  const restored=getPracticeResume(storage,owner,biology,"try-bio")!;
  assert.equal(restored.at,1);
  assert.deepEqual(restored.ids,["one","two"]);
  assert.deepEqual(restored.flagged,["two"]);
  assert.equal(practiceElapsed(resumePractice(restored,31000),32000),8000);
  assert.equal(practiceElapsed(resumePractice(getPracticeResume(storage,owner,chemistry,"try-chem")!,31000),32000),31000);
  assert.equal(getPracticeResume(storage,"other",biology,"try-bio"),undefined);
  assert.equal(getPracticeResume(storage,owner,chemistry,"try-bio"),undefined);
  assert.equal(readPracticeResumes(storage,"visitor").length,0);
});
test("invalid, forged and completed resume links cannot reopen another attempt",()=>{
  const storage = new MemoryStorage();
  const id="try-bio";
  assert.ok(writePracticeSession(storage,owner,biology,session(id,8000)));
  storage.setItem("elevateu:qbank-local:v3:user%3Atest:practice-session:"+biology+":try-fake", JSON.stringify(session(id,9000)));
  assert.equal(getPracticeResume(storage,owner,biology,"try-fake"),undefined);
  assert.equal(getPracticeResume(storage,owner,"/outside",id),undefined);
  assert.equal(readPracticeResumes(storage,owner).length,1);
  assert.ok(writePracticeSession(storage,owner,biology,submitPractice(session(id,8000),10000,[],{})));
  assert.equal(readPracticeResumes(storage,owner).length,0);
  const raw = (href:string)=>JSON.stringify({kind:"practice",href,label:"Resume"});
  const base = biology+"/question-bank";
  assert.ok(parseExactResume(raw(base+"?resumeSession="+id)));
  for (const href of [base+"?resumeSession=bad",base+"?resumeSession=try-x&resumeSession=try-y",base+"?resumeSession=try-x&item=other", biology+"/past-papers?resumeSession=try-x", "//malicious.test"+base+"?resumeSession=try-x"]) {
    assert.equal(parseExactResume(raw(href)),undefined);
  }
  assert.equal(resumeAttemptId(new URLSearchParams("resumeSession=try-one&resumeSession=try-other")),undefined);
});
