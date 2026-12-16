import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultAvailability, realisticPlan, type PlanExam } from "../src/lib/realisticPlan";
import { weekReview } from "../src/lib/hubWeek";
const bio="/gcse/biology/aqa", maths="/gcse/mathematics/edexcel";
const paper:PlanExam={exam:{id:"paper",title:"Biology Paper 1",date:"2027-05-13",subjectPath:bio,done:[]},
  official:{id:"paper",title:"Biology Paper 1",date:"2027-05-13",subjectPath:bio,codes:["8461/1H"],source:"aqa",session:"AM"}};
const now=+new Date(2027,4,11,15);
const subjects=[{key:maths,label:"Maths"},{key:bio,label:"Biology"}];
const existing=[{id:"e",date:"2027-05-11",time:"17:00",duration:45,title:"Already booked"}];
const input={subjects,existing,exams:[paper],now,availability:defaultAvailability,duration:25,limit:3};
test("verified fixed exam drives the first revision and the exam day is blocked",()=>{
  const slots=realisticPlan(input);
  assert.equal(slots.length,3);
  assert.equal(slots[0].subjectKey,bio);
  assert.match(slots[0].reason,/Verified exam: Biology Paper 1/);
  assert.equal(slots[0].time,"17:45");
  assert.ok(slots.every(s=>s.date!=="2027-05-13"));
});
test("school times, weekend times, swaps, and manual exams respect separate constraints",()=>{
  const exams=[{...paper,exam:{...paper.exam,detailsEdited:true,date:"2027-05-15"}}];
  const slots=realisticPlan({...input,exams,availability:{...defaultAvailability,school:{...defaultAvailability.school,enabled:false}},exclude:["2027-05-1610:00"]});
  assert.deepEqual(slots.map(({date,time})=>[date,time]),[["2027-05-16","10:15"]]);
  assert.ok(!slots[0].reason.startsWith("Verified exam:"));
});
test("weekly review adjustment previews one short session without changing existing planner data",()=>{
  const review=weekReview([], "2027-05-11",0);
  const copy=JSON.stringify(existing);
  const slots=realisticPlan({...input,adjustment:review.adjustment});
  assert.equal(review.adjustment,"starter");assert.equal(slots.length,1);assert.equal(slots[0].duration,15);
  assert.equal(JSON.stringify(existing),copy);
});
