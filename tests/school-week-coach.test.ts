import test from "node:test";
import assert from "node:assert/strict";
import {schoolWeekSummary,assignmentCoverage,schoolCommitmentStage} from "../src/lib/schoolWeekCoach";
import {makeAssignment} from "../src/lib/studentAssignments";
const today="2027-01-21",now=+new Date(today+"T12:00"),dates=[today,"2027-01-22"];
test("current and next class use actual event end rather than a date alone",()=>{
 const row={id:"lesson",title:"Chemistry",kind:"Lesson" as const,date:today,time:"11:45",duration:45};
 assert.equal(schoolCommitmentStage(row,now,today),"current");assert.equal(schoolCommitmentStage({...row,duration:10},now,today),"past");
 const s=schoolWeekSummary([row,{...row,id:"next",time:"13:00"}],[],[],dates,today,now);
 assert.equal(s.current?.id,"lesson");assert.equal(s.next?.id,"next");
});
test("deadline forecast uses real linked future blocks, not completion percentages",()=>{
 const a=makeAssignment({title:"Homework",dueDate:today,dueTime:"18:30",estimateMinutes:90,progressPercent:50},"a",now)!;
 const linked={id:"one",title:"Homework",date:today,time:"16:00",duration:30,planKey:"assignment:a"};
 const late={...linked,id:"late",time:"19:00",duration:25};
 assert.deepEqual(assignmentCoverage(a,[linked,late],now),{outstanding:90,planned:30,afterDeadline:25,completed:0,unplanned:60});
 const s=schoolWeekSummary([],[a],[linked,late],dates,today,now);
 assert.equal(s.dayRows[0].unplanned,60);assert.equal(s.actionable[0].a.id,"a");
});
test("late and undated deadlines remain distinct and completed tasks are excluded",()=>{
 const a=makeAssignment({title:"Late",dueDate:today,dueTime:"10:00",estimateMinutes:30},"a",now)!;
 const b=makeAssignment({title:"No date",estimateMinutes:20},"b",now)!;
 const c=makeAssignment({title:"Done",dueDate:today,status:"completed"},"c",now)!;
 const s=schoolWeekSummary([],[a,b,c],[],dates,today,now);
 assert.equal(s.overdue.length,1);assert.equal(s.undated.length,1);assert.equal(s.actionable.length,2);
});
