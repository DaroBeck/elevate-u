import assert from "node:assert/strict";
import test from "node:test";
import { buildCoursePlan, canAcceptCoursePlan, coursePlanKey, parseCoursePlanRequest, type CoursePlanRequest } from "../src/lib/coursePlan";
import { defaultAvailability, type PlanExam } from "../src/lib/realisticPlan";
import { parsePlanner, type PlannerEntry } from "../src/lib/studyPlanner";

const request:CoursePlanRequest={course:{path:"/level-3/additional-maths/ocr",name:"Additional Maths",board:"OCR",level:"Level 3"},
  title:"Algebra",units:[
    {key:"lesson-1",title:"Simplifying algebraic fractions",item:"fsmq-algebraic-fractions"},
    {key:"lesson-2",title:"Surds and indices",item:"fsmq-surds-and-indices"},
    {key:"lesson-3",title:"Polynomials"},
    {key:"lesson-4",title:"Quadratic inequalities"},
  ]};
const now=+new Date(2027,4,17,16,0);
const exam:PlanExam={exam:{id:"mock-verified",date:"2027-05-18",title:"Additional Mathematics",subjectPath:request.course.path,done:[]},
  official:{id:"mock-verified",title:"Additional Mathematics",date:"2027-05-18",session:"PM",subjectPath:request.course.path,codes:["6993"],source:"OCR"}};
const office:PlannerEntry={id:"same-time",title:"Existing session",date:"2027-05-17",time:"17:00",duration:30};
const input={request,existing:[office],exams:[exam],now,availability:defaultAvailability,busy:false,pausedPaths:[],duration:25,limit:3};

test("course request retains the exact course and accepts only bounded local routes, unique nonempty units",()=>{
  const parsed=parseCoursePlanRequest(JSON.stringify({...request,units:[...request.units,request.units[0],{key:"",title:"bad"}]}));
  assert.deepEqual(parsed,request);
  for(const path of ["https://example.com","//example.com","/gcse/biology/aqa/full-course","/gcse/biology/aqa?x=1"]) {
    assert.equal(parseCoursePlanRequest(JSON.stringify({...request,course:{...request.course,path}})),undefined);
  }
});
test("course preview uses named content, exact exam dates and availability, but never persists",()=>{
  const draft=buildCoursePlan(input);
  assert.equal(draft.length,3);
  assert.deepEqual(draft.map(row=>row.title),request.units.slice(0,3).map(unit=>unit.title));
  assert.deepEqual(draft.map(row=>row.date),["2027-05-17","2027-05-19","2027-05-20"]);
  assert.equal(draft[0].time,"17:30");
  assert.match(draft[0].reason,/Verified exam: Additional Mathematics/);
  assert.equal(draft[0].sourceHref,"/level-3/additional-maths/ocr/full-course?item=fsmq-algebraic-fractions");
  assert.equal(input.existing.length,1);
});
test("skip, move and recalculation avoid duplicates and honour changed settings",()=>{
  const preview=buildCoursePlan(input);
  const [first,second,third]=preview;
  assert.ok(canAcceptCoursePlan(input,preview));
  assert.ok(!canAcceptCoursePlan(input,[first,first]));
  assert.ok(!canAcceptCoursePlan({...input,existing:[office,{id:"conflict",...second}]},preview));
  const [moved]=buildCoursePlan({...input,keep:[second,third],exclude:[first.date+first.time],only:first.planKey});
  assert.ok(moved);
  assert.equal(moved.planKey,first.planKey);
  assert.notEqual(moved.date+moved.time,first.date+first.time);
  const redraft=buildCoursePlan({...input,skip:[first.planKey],existing:[{id:"done",status:"done",...second}]});
  assert.ok(!redraft.some(row=>row.planKey===first.planKey||row.planKey===second.planKey));
  assert.deepEqual(buildCoursePlan({...input,pausedPaths:[request.course.path]}),[]);
  assert.ok(!canAcceptCoursePlan({...input,pausedPaths:[request.course.path]},preview));
});
test("Busy week and Weekly Review adjustment retain their existing caps",()=>{
  const busy=buildCoursePlan({...input,busy:true});
  assert.equal(busy.length,1);
  assert.equal(busy[0].duration,15);
  assert.equal(buildCoursePlan({...input,adjustment:"shorter"}).length,1);
  assert.ok(!canAcceptCoursePlan({...input,busy:true},buildCoursePlan(input)));
});
test("saved column survives planner reload and only a real course URL can reopen a topic",()=>{
  const [first]=buildCoursePlan(input);
  const [stored]=parsePlanner(JSON.stringify([{id:"draft",...first}]));
  assert.equal(stored.planKey,coursePlanKey(request,request.units[0]));
  assert.equal(stored.sourceHref,first.sourceHref);
  assert.equal(parsePlanner(JSON.stringify([{id:"draft",...first,sourceHref:"//evil.example"}]))[0].sourceHref,undefined);
});
