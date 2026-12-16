import assert from "node:assert/strict";
import { test } from "node:test";
import { nextSpacedReview, openSpacedReviews } from "../src/lib/spacedReview";
import { parsePlanner, studyCalendarFile, type PlannerEntry } from "../src/lib/studyPlanner";

const session:PlannerEntry={id:"source",title:"Cell structure",subjectKey:"/gcse/biology/aqa",date:"2026-12-13",time:"16:00",duration:45};
const input={entry:session,existing:[session],now:new Date(2026,11,16,20),id:"review",enabled:true};
const plan=(overrides:Partial<Parameters<typeof nextSpacedReview>[0]>={})=>nextSpacedReview({...input,...overrides});
function added(result:ReturnType<typeof plan>) {
  assert.equal(result.status,"added");
  return result.entry;
}

test("first review follows actual completion, keeps the topic and subject, and exports to a calendar",()=>{
  const next=added(plan());
  assert.deepEqual(next,{id:"review",title:"Recall: Cell structure",subjectKey:session.subjectKey,date:"2026-12-17",time:"16:00",duration:10,reviewStage:0});
  assert.deepEqual(parsePlanner(JSON.stringify([next])),[next]);
  assert.match(studyCalendarFile([next]),/SUMMARY:Recall: Cell structure/);
});

test("a successful review advances the interval and difficult recall repeats tomorrow",()=>{
  const first=added(plan());
  const later=new Date(2026,11,20,12);
  assert.equal(added(plan({entry:first,now:later})).date,"2026-12-23");
  const repeat=added(plan({entry:first,now:later,needsPractice:true}));
  assert.equal(repeat.date,"2026-12-21");
  assert.equal(repeat.reviewStage,0);
  assert.equal(repeat.title,first.title);
  assert.equal(added(plan({entry:{...first,reviewStage:3}})).date,"2027-01-15");
  assert.equal(plan({entry:{...first,reviewStage:4}}).status,"complete");
  assert.equal(added(plan({entry:{...first,reviewStage:4},needsPractice:true})).reviewStage,4);
});

test("does not clash with a manual session, exam day, or paused subject this week",()=>{
  const occupied={...session,id:"work",date:"2026-12-17",time:"15:55",duration:35};
  assert.equal(added(plan({existing:[occupied]})).time,"17:00");
  assert.equal(added(plan({existing:[occupied],examDates:["2026-12-17"]})).date,"2026-12-18");
  assert.equal(added(plan({paused:true})).date,"2026-12-21");
  assert.equal(added(plan({existing:[{...occupied,status:"skipped"}]})).time,"16:00");
  assert.equal(occupied.time,"15:55");
});

test("limits daily reviews and reports unavailable slots instead of moving other plans",()=>{
  const review=added(plan());
  assert.equal(added(plan({existing:[{...review,title:"Other topic"}],busy:true})).date,"2026-12-18");
  assert.equal(added(plan({existing:[{...review,title:"Other topic"}],busy:false})).time,"17:00");
  const examDates=Array.from({length:15},(_,i)=>new Date(Date.UTC(2026,11,17+i)).toISOString().slice(0,10));
  assert.equal(plan({examDates}).status,"full");
});

test("respects opt-outs and a previously handled completion, and leaves overdue reviews visible",()=>{
  const review=added(plan());
  assert.equal(plan({enabled:false}).status,"off");
  assert.equal(plan({existing:[review]}).status,"pending");
  assert.equal(plan({entry:{...session,noReview:true}}).status,"off");
  assert.equal(plan({entry:{...session,reviewHandled:true}}).status,"off");
  assert.equal(plan({entry:{...session,status:"done"}}).status,"off");
  assert.deepEqual(openSpacedReviews([review,{...review,id:"skipped",status:"skipped"},{...review,id:"done",status:"done"}],"2026-12-18"),{due:[review],next:undefined});
});
