import test from "node:test";
import assert from "node:assert/strict";
import {assignmentWorkload,assignmentPlanKey,makeAssignment,parseAssignments,assignmentViewMatches,safeAssignmentLink,assignmentHref,type StudentAssignment} from "../src/lib/studentAssignments";
import {addAssignment,readAssignments,updateAssignment,importSchoolAssignments,readSchoolAssignmentExternalIds,removeAssignment} from "../src/lib/studentAssignmentsStorage";
import {parsePlanner,type PlannerEntry} from "../src/lib/studyPlanner";

const store=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);}}};
const a=(patch:Partial<StudentAssignment>={})=>makeAssignment({title:"Essay",dueDate:"2027-01-07",estimateMinutes:180,subjectPath:"/a-level/biology/ocr-a",...patch},"essay",1)!;
const now=+new Date("2027-01-04T09:00");
const availability={school:{enabled:true,start:"17:00",end:"19:00"},weekend:{enabled:true,start:"10:00",end:"12:00"}};
test("assignment storage validates data and does not leak between profile owners",()=>{
  const s=store();assert.equal(addAssignment("first",{title:"Private task",dueDate:"2027-01-06"},s,1,()=>"task").ok,true);
  assert.equal(readAssignments("other",s).length,0);
  assert.equal(readAssignments("first",s)[0].title,"Private task");
  assert.equal(updateAssignment("other","task",{title:"Leaked"},undefined,s,2).ok,false);
  assert.equal(addAssignment("first",{title:"Invalid",dueDate:"2027-02-30"},s,3,()=>"bad").ok,false);
  assert.equal(readAssignments("first",s).length,1);
});
test("stale workspace edits and removal cannot overwrite a newer edit",()=>{
  const s=store();addAssignment("first",{title:"Task",draft:"original"},s,1,()=>"task");
  assert.equal(updateAssignment("first","task",{draft:"new version"},1,s,2).ok,true);
  assert.equal(updateAssignment("first","task",{draft:"old overwrite"},1,s,3).ok,false);
  assert.equal(removeAssignment("first","task",1,s),false);
  assert.equal(readAssignments("first",s)[0].draft,"new version");
  assert.equal(updateAssignment("first","task",{status:"submitted"},2,s,4).ok,true);
  assert.equal(readAssignments("first",s)[0].submittedAt,4);
});
test("explicit school imports deduplicate by source and external identifier without modifying prior records",()=>{
  const s=store();const base={title:"School homework",dueDate:"2027-01-10",externalId:"123",source:"Classroom"};
  let counter=0;const id=()=>"import-"+(++counter);
  assert.deepEqual(importSchoolAssignments("a",[base,base,{...base,source:"Teams"}],s,1,id),{added:2,skipped:1});
  assert.deepEqual(importSchoolAssignments("a",[{...base,title:"Renamed from school"}],s,2,id),{added:0,skipped:1});
  assert.equal(readAssignments("a",s)[0].title,base.title);
  assert.equal(readSchoolAssignmentExternalIds("a",s).length,2);
  assert.equal(readSchoolAssignmentExternalIds("b",s).length,0);
});
test("malformed stored lists are rejected instead of silently overwritten; unsafe links are not accepted",()=>{
  const s=store();s.setItem("elevateu:student-assignments:v1:a","{damaged");
  assert.equal(addAssignment("a",{title:"Do not replace"},s,1,()=>"id").ok,false);
  assert.equal(s.getItem("elevateu:student-assignments:v1:a"),"{damaged");
  assert.equal(parseAssignments("[]")?.length,0);
  assert.equal(safeAssignmentLink("javascript:alert(1)"),undefined);
  assert.equal(safeAssignmentLink("//external.example"),undefined);
  assert.equal(safeAssignmentLink("https://u:p@example.org/x"),undefined);
  assert.equal(safeAssignmentLink("/gcse/biology/aqa/past-papers"),"/gcse/biology/aqa/past-papers");
});
test("due views separate school deadlines from submitted assignments",()=>{
  assert.equal(assignmentViewMatches(a({dueDate:"2027-01-04"}),"today","2027-01-04","2027-01-10"),true);
  assert.equal(assignmentViewMatches(a({dueDate:"2027-01-03"}),"overdue","2027-01-04","2027-01-10"),true);
  assert.equal(assignmentViewMatches(a({status:"submitted",dueDate:"2027-01-03"}),"overdue","2027-01-04","2027-01-10"),false);
  assert.equal(assignmentViewMatches(a({status:"returned"}),"completed","2027-01-04","2027-01-10"),true);
});
test("workload schedules selected exact assignments around lessons, existing calendar, exams and explicit time windows",()=>{
  const entries:PlannerEntry[]=[{id:"existing",title:"Other study",date:"2027-01-04",time:"17:00",duration:30},{id:"done",title:"Earlier work",date:"2027-01-03",time:"17:00",duration:30,status:"done",planKey:assignmentPlanKey("essay")},{id:"own",title:"Already scheduled",date:"2027-01-06",time:"18:15",duration:45,planKey:assignmentPlanKey("essay")}];
  const result=assignmentWorkload([a()],{entries,now,availability,examDates:["2027-01-05"],busy:[{date:"2027-01-04",time:"17:30",duration:30}],blockMinutes:45,dailyMinutes:120});
  assert.equal(result.rows[0].requested,150);assert.equal(result.rows[0].alreadyPlanned,45);assert.equal(result.rows[0].scheduled,105);assert.equal(result.rows[0].shortfall,0);
  for(const b of result.drafts){assert.ok(b.date<"2027-01-07");assert.notEqual(b.date,"2027-01-05");if(b.date==="2027-01-04")assert.ok(b.time>="18:00");assert.equal(b.planKey,assignmentPlanKey("essay"));assert.equal(b.sourceHref,assignmentHref("essay"));assert.equal(b.noReview,true);}
  const parsed=parsePlanner(JSON.stringify(result.drafts.map((v,i)=>({...v,id:"p"+i}))));
  assert.equal(parsed.length,result.drafts.length);assert.ok(parsed.every(b=>b.sourceHref===assignmentHref("essay")));
});
test("explicit deadline time and busy week cap protect workload and expose shortfall",()=>{
  const due=a({dueDate:"2027-01-04",dueTime:"18:00",estimateMinutes:120});
  const result=assignmentWorkload([due],{entries:[],now,availability,blockMinutes:45,dailyMinutes:120,busyDays:["2027-01-04"]});
  assert.equal(result.rows[0].scheduled,45);assert.equal(result.rows[0].shortfall,75);assert.equal(result.rows[0].reason,"time-unavailable");
  assert.ok(result.drafts.every(b=>b.date==="2027-01-04"));
});
test("existing open blocks are only counted within deadline and after current time; pause and overdue never schedule",()=>{
  const entries=[{id:"missed",title:"Stale",date:"2027-01-03",time:"17:00",duration:30,planKey:assignmentPlanKey("essay")}];
  const result=assignmentWorkload([a({dueDate:"2027-01-05",estimateMinutes:60})],{entries,now,availability,blockMinutes:45,dailyMinutes:120,pausedSubjects:{"2027-01-04":["/a-level/biology/ocr-a"]}});
  assert.equal(result.rows[0].scheduled,0);assert.equal(result.rows[0].alreadyPlanned,0);assert.equal(result.rows[0].shortfall,60);
  const past=assignmentWorkload([a({dueDate:"2027-01-03"})],{entries:[],now,availability,blockMinutes:25,dailyMinutes:120});
  assert.equal(past.drafts.length,0);assert.equal(past.rows[0].reason,"deadline-passed");
});

test("repeat deadlines clamp months and create separate private tasks atomically",async()=>{
  const {repeatAssignmentDates,assignmentProgress}=await import("../src/lib/studentAssignments");
  const {addAssignmentSeries}=await import("../src/lib/studentAssignmentsStorage");
  const s=store();let n=0;
  assert.deepEqual(repeatAssignmentDates("2027-01-31","monthly",3),["2027-01-31","2027-02-28","2027-03-31"]);
  assert.equal(addAssignmentSeries("student",{title:"Weekly task",dueDate:"2027-01-04",draft:"old",progressPercent:60},"weekly",3,s,1,()=>"r"+(++n)).ok,true);
  const rows=readAssignments("student",s);
  assert.deepEqual(rows.map(r=>r.dueDate),["2027-01-04","2027-01-11","2027-01-18"]);
  assert.equal(rows[1].draft,"");assert.equal(assignmentProgress(rows[1]),0);
  assert.equal(rows[0].seriesId,rows[2].seriesId);assert.equal(readAssignments("other",s).length,0);
});

test("personal progress and actual hand-in record remain independent, timed imports keep exact deadline",async()=>{
  const {assignmentProgress,assignmentDeadline,assignmentClosed}=await import("../src/lib/studentAssignments");
  const s=store(); const importedAt=+new Date("2027-01-05T13:14:00Z");
  assert.equal(importSchoolAssignments("a",[{externalId:"1",source:"Classroom",title:"Maths",dueDate:"2027-01-05",dueTime:"13:14",dueAt:importedAt}],s,1,()=>"task").added,1);
  assert.equal(assignmentDeadline(readAssignments("a",s)[0]),importedAt);
  assert.equal(updateAssignment("a","task",{progressPercent:60,submissionState:"submitted",history:[{id:"n",kind:"note",text:"my own note",createdAt:2}]},1,s,2).ok,true);
  const row=readAssignments("a",s)[0];assert.equal(assignmentClosed(row),false);assert.equal(assignmentProgress(row),60);assert.equal(row.submissionState,"submitted");assert.equal(row.history?.length,1);assert.equal(row.submittedAt,2);
  assert.equal(assignmentViewMatches(row,"overdue","2027-01-05","2027-01-10",importedAt+1),true);
  assert.equal(assignmentViewMatches(row,"upcoming","2027-01-05","2027-01-10",importedAt+1),false);
});
