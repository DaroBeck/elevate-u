import test from "node:test";
import assert from "node:assert/strict";
import {parseQuickTask,matchesTaskDesk,taskMatrix,taskWorkPreview,taskPriority,taskStats} from "../src/lib/taskDesk";
import {makeAssignment,assignmentDeadline} from "../src/lib/studentAssignments";
import {addTaskWorkSeries,readAssignments,updateTaskBatch,updateAssignment,addAssignment} from "../src/lib/studentAssignmentsStorage";
import {parseTaskDesk,defaultTaskFilter} from "../src/lib/taskDeskMeta";
import {readTaskDesk,updateTaskDesk} from "../src/lib/taskDeskStorage";
const today="2027-01-21",now=+new Date(today+"T12:00");
test("natural capture separates intended work from an actual hard deadline",()=>{
 const q=parseQuickTask('Read biology tomorrow 17:00 45m {Monday 18:30} #School @reading !p1',today)!;
 assert.equal(q.title,"Read biology");assert.equal(q.task.workDate,"2027-01-22");assert.equal(q.task.workTime,"17:00");assert.equal(q.dueDate,"2027-01-25");assert.equal(q.dueTime,"18:30");assert.equal(q.estimateMinutes,45);assert.equal(q.task.urgent,true);assert.deepEqual(q.task.labels,["reading"]);
});
test("saved filters distinguish work dates, deadlines, priorities and labels",()=>{
 const a=makeAssignment({title:"Essay",dueDate:"2027-01-25",priority:"high",task:{workDate:today,labels:["Reading"],urgent:false}},"a",now)!;
 assert.equal(matchesTaskDesk(a,{view:"today",sort:"smart",label:"reading"},today,now),true);
 assert.equal(matchesTaskDesk(a,{view:"deadlines",sort:"smart",priority:"urgent"},today,now),false);
 assert.equal(taskMatrix(a,now),"plan");assert.equal(taskPriority(a),"high");
 assert.equal(taskWorkPreview(a,now,"2027-01-26","12:00",30)?.includes("hard deadline"),true);
});
test("work-date recurrence does not invent deadlines and remains owner-scoped",()=>{
 const m=new Map<string,string>(),store={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);}};let n=0;
 const r=addTaskWorkSeries("a",{title:"Read",kind:"personal",task:{workDate:today}},"weekly",3,store,now,()=>String(++n));assert.equal(r.ok,true);
 const rows=readAssignments("a",store);assert.equal(rows.length,3);assert.deepEqual(rows.map(a=>a.task?.workDate),[today,"2027-01-28","2027-02-04"]);assert.ok(rows.every(a=>!a.dueDate));assert.equal(readAssignments("b",store).length,0);
 assert.equal(addTaskWorkSeries("a",{title:"Do",dueDate:today,task:{workDate:today}},"weekly",3,store,now,()=>String(++n)).ok,false);
});
test("bulk moving work date preserves actual deadlines and completion is reversible",()=>{
 const m=new Map<string,string>(),store={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);}};
 const r=addAssignment("a",{title:"Essay",dueDate:"2027-01-25",dueTime:"18:30",task:{workDate:today}},store,now,()=>"a");
 assert.ok(r.ok);const original=assignmentDeadline(r.assignment);
 assert.equal(updateTaskBatch("a",[{id:"a",revision:r.assignment.updatedAt,patch:{task:{workDate:"2027-01-22"}}}],store,now+1),true);
 let a=readAssignments("a",store)[0];assert.equal(assignmentDeadline(a),original);
 assert.equal(updateTaskBatch("a",[{id:"a",revision:a.updatedAt,patch:{status:"completed"}}],store,now+2),true);
 a=readAssignments("a",store)[0];assert.equal(taskStats([a],today,now+3).completedWeek,1);
 assert.equal(updateAssignment("a","a",{status:"not-started"},a.updatedAt,store,now+3).ok,true);assert.equal(readAssignments("a",store)[0].completedAt,undefined);
});
test("private lists and smart views never leak across owners; corruption is not overwritten",()=>{
 const m=new Map<string,string>(),store={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);}};
 assert.equal(updateTaskDesk("a",s=>({...s,lists:[{id:"x",name:"School",color:"blue",favorite:true,archived:false}],views:[{id:"v",name:"Today",filter:{...defaultTaskFilter,view:"today"},layout:"board",favorite:true}]}),store),true);
 assert.equal(readTaskDesk("b",store).state.lists.length,0);assert.equal(readTaskDesk("a",store).state.views[0].layout,"board");assert.equal(parseTaskDesk('{"lists":[null],"views":[],"layout":"list"}'),null);
});
import {boardItems,emptyNoticeboard} from "../src/lib/schoolNoticeboard";
test("planned work reminder is separate from the fixed deadline and does not require a deadline",()=>{
 const a=makeAssignment({title:"Read",task:{workDate:today,workTime:"15:00",reminderLead:30},dueDate:"2027-01-22",dueTime:"18:00"},"a",now)!;
 const items=boardItems(emptyNoticeboard(),{assignments:[a],now});
 assert.equal(items.length,2);assert.notEqual(items[0].id,items[1].id);
 const work=items.find(i=>i.sourceLabel.includes("planned work"))!;
 assert.equal(work.reminderAt,+new Date(today+"T14:30"));assert.equal(work.href,"/hub?view=tasks&taskId=a");
 const r=makeAssignment({title:"Independent routine",task:{workDate:today,reminderLead:0}},"b",now)!;
 assert.equal(boardItems(emptyNoticeboard(),{assignments:[r],now}).length,1);
});
