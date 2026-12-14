import assert from "node:assert/strict";
import { test } from "node:test";
import { dailyDate, dailyLanes, dailyPoints, dailyQuestion, dailyStats, emptyLedger, gradeDaily, isDailySupported, readDailyLedger, recordDaily } from "../src/lib/dailyChallenge";
const route="/gcse/mathematics/aqa";
const day="2026-12-14";
test("UK-midnight reset is independent of a viewer’s time zone, including BST",()=>{
  assert.equal(dailyDate(Date.parse("2026-07-10T22:59:59Z")),"2026-07-10");
  assert.equal(dailyDate(Date.parse("2026-07-10T23:00:00Z")),"2026-07-11");
  assert.equal(dailyDate(Date.parse("2026-12-14T00:00:00Z")),"2026-12-14");
});
test("same course and date yields an identical pair and option order, two distinct levels, then rotates",()=>{
  assert.ok(isDailySupported(route));
  assert.equal(isDailySupported("/gcse/not-offered/example"),false);
  assert.deepEqual(dailyQuestion(day,route,"warm-up"),dailyQuestion(day,route,"warm-up"));
  const warm=dailyQuestion(day,route,"warm-up")!, stretch=dailyQuestion(day,route,"stretch")!;
  assert.notEqual(warm.id,stretch.id);
  assert.notEqual(warm.id,dailyQuestion("2026-12-15",route,"warm-up")!.id);
  assert.equal(dailyQuestion(day,route,"warm-up")!.kind,"original");
});
test("standardized past-paper pointers never embed copies, retain exact question and scheme pages",()=>{
  const biology="/a-level/biology/ocr-a";
  const refs=Array.from({length:25},(_,i)=>`2026-12-${String(i+1).padStart(2,"0")}`).flatMap(d=>dailyLanes.map(([lane])=>dailyQuestion(d,biology,lane))).filter(r=>r?.kind==="source");
  assert.ok(refs.length>0);
  for(const q of refs){assert.match(q.question,/^https:\/\/.+#page=\d+$/);assert.match(q.scheme,/^https:\/\/.+#page=\d+$/);}
  assert.equal(gradeDaily({kind:"source",id:"linked",max:3,question:"",scheme:"",prompt:""}, "4"),undefined);
  assert.equal(dailyPoints("stretch",gradeDaily({kind:"source",id:"linked",max:4,question:"",scheme:"",prompt:""},"3")!),15);
});
test("locks each day, course and difficulty once, awards bonus exactly once and counts a daily streak",()=>{
  const a=dailyQuestion(day,route,"warm-up")!;
  const b=dailyQuestion(day,route,"stretch")!;
  assert.ok(a.kind==="original"&&b.kind==="original");
  const good=gradeDaily(a,[a.correct])!,stretch=gradeDaily(b,[b.correct])!;
  const one=recordDaily(emptyLedger,day,route,"warm-up",good);
  assert.equal(recordDaily(one,day,route,"warm-up",{...good,awarded:0}),one);
  const two=recordDaily(one,day,route,"stretch",stretch);
  assert.deepEqual(dailyStats(two,day),{today:35,points:35,done:2,streak:1});
  const next=recordDaily(two,"2026-12-15",route,"warm-up",good);
  assert.equal(dailyStats(next,"2026-12-15").streak,2);
  assert.equal(dailyStats(next,"2026-12-15").today,10);
  assert.equal(dailyStats(next,"2026-12-17").streak,0);
  assert.deepEqual(readDailyLedger(JSON.stringify(next)),next);
});
