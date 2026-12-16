import { test } from "node:test";
import assert from "node:assert/strict";
import { busyWeekSlots, weekReview, weekStart, weeklyTrackedSeconds } from "../src/lib/hubWeek";
import { draftRevisionWeek } from "../src/lib/revisionGuide";
import { parsePlanner, studyCalendarFile, type PlannerEntry } from "../src/lib/studyPlanner";

const row: PlannerEntry={id:"one",title:"Biology",date:"2027-05-10",time:"17:00",duration:20};
test("review separates plans, statuses and tracked time",()=>{
  assert.equal(weekStart("2027-05-16"),"2027-05-10");
  const entries:PlannerEntry[]=[{...row,status:"done"},{...row,id:"skip",status:"skipped"},{...row,id:"move",status:"moved",date:"2027-05-19",movedFrom:"2027-05-11"},{...row,id:"outside",date:"2027-05-18"}];
  const {suggestion,adjustment,...totals}=weekReview(entries,"2027-05-16",1800);
  assert.deepEqual(totals,{planned:3,plannedMinutes:60,done:1,skipped:1,moved:1,loggedMinutes:30});
  assert.match(suggestion,/one tricky question/);
  assert.equal(adjustment,"retry");
});
test("status persists across reload and skipped or done sessions are excluded from exports",()=>{
  const entries:PlannerEntry[]=[{...row,status:"done"},{...row,id:"skip",status:"skipped"},{...row,id:"move",status:"moved",movedFrom:"2027-05-08"}];
  assert.deepEqual(parsePlanner(JSON.stringify(entries)).map(e=>[e.id,e.status,e.movedFrom]),[["move","moved","2027-05-08"],["one","done",undefined],["skip","skipped",undefined]]);
  const exported=studyCalendarFile(entries);
  assert.equal((exported.match(/BEGIN:VEVENT/g)??[]).length,1);
  assert.match(exported,/UID:move@elevateu-planner/);
});

test("moving a session keeps its original commitment and counts its completion only in the actual week", () => {
  const done={...row,status:"done" as const,movedFrom:"2027-05-10",date:"2027-05-19",completedOn:"2027-05-20",duration:15,originalDuration:20};
  const [saved]=parsePlanner(JSON.stringify([done]));
  assert.deepEqual(saved, {...done,subjectKey:undefined});
  const original=weekReview([saved],"2027-05-10",0,"2027-05-20");
  assert.deepEqual([original.planned,original.plannedMinutes,original.moved,original.done],[1,20,1,0]);
  const following=weekReview([saved],"2027-05-20",0);
  assert.deepEqual([following.planned,following.moved,following.done],[0,0,1]);
});
test("busy weeks have at most two slots and never spill into Monday", () => {
  assert.deepEqual(busyWeekSlots([{...row,date:"2027-05-12",status:"skipped"}],"2027-05-16"),{remaining:1,before:"2027-05-17"});
  const input={subjects:[{key:"/gcse/biology/aqa",label:"Biology"}],existing:[],time:"17:00",duration:15,limit:1,before:"2027-05-17"};
  const now=new Date("2027-05-16T16:00:00").getTime();
  assert.deepEqual(draftRevisionWeek({...input,now}).map(s=>s.date),["2027-05-16"]);
  assert.deepEqual(draftRevisionWeek({...input,now:now+2*60*60*1000}),[]);
  assert.equal(busyWeekSlots([{...row,date:"2027-05-11"},{...row,id:"two",date:"2027-05-12"}],"2027-05-16").remaining,0);
});
test("last week's tracked time is separate from this week and from future entries", () => {
  const at=(date:string)=>+new Date(date+"T12:00:00");
  const days=[{id:"a",endedAt:at("2027-05-16"),seconds:900,kind:"focus" as const},{id:"b",endedAt:at("2027-05-17"),seconds:1800,kind:"focus" as const}];
  assert.equal(weeklyTrackedSeconds(days,"2027-05-16",at("2027-05-17")),900);
  assert.equal(weeklyTrackedSeconds(days,"2027-05-17",at("2027-05-17")-1),0);
});
