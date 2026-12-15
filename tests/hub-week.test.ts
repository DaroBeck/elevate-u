import { test } from "node:test";
import assert from "node:assert/strict";
import { weekReview, weekStart } from "../src/lib/hubWeek";
import { parsePlanner, studyCalendarFile, type PlannerEntry } from "../src/lib/studyPlanner";

const row: PlannerEntry={id:"one",title:"Biology",date:"2027-05-10",time:"17:00",duration:20};
test("review separates plans, statuses and tracked time",()=>{
  assert.equal(weekStart("2027-05-16"),"2027-05-10");
  const entries:PlannerEntry[]=[{...row,status:"done"},{...row,id:"skip",status:"skipped"},{...row,id:"move",status:"moved",date:"2027-05-19",movedFrom:"2027-05-11"},{...row,id:"outside",date:"2027-05-18"}];
  const {suggestion,...totals}=weekReview(entries,"2027-05-16",1800);
  assert.deepEqual(totals,{planned:3,plannedMinutes:60,done:1,skipped:1,moved:1,loggedMinutes:30});
  assert.match(suggestion,/one tricky question/);
});
test("status persists across reload and skipped or done sessions are excluded from exports",()=>{
  const entries:PlannerEntry[]=[{...row,status:"done"},{...row,id:"skip",status:"skipped"},{...row,id:"move",status:"moved",movedFrom:"2027-05-08"}];
  assert.deepEqual(parsePlanner(JSON.stringify(entries)).map(e=>[e.id,e.status,e.movedFrom]),[["move","moved","2027-05-08"],["one","done",undefined],["skip","skipped",undefined]]);
  const exported=studyCalendarFile(entries);
  assert.equal((exported.match(/BEGIN:VEVENT/g)??[]).length,1);
  assert.match(exported,/UID:move@elevateu-planner/);
});
