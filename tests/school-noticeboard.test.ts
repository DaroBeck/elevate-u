import assert from "node:assert/strict";
import test from "node:test";
import {
  boardItems, emptyNoticeboard, manualNoticeKey, noticeIsDue, noticeMatches, noticeSnoozeUntil, parseNoticeboard, quietHoursActive, reminderInstant, type NoticeDraft,
} from "../src/lib/schoolNoticeboard";
import { addSchoolReminder, deleteSchoolNotice, readSchoolNoticeboard, saveNoticePreferences, saveSchoolNotice, schoolNoticeboardKey, undoSchoolNoticeStatus, updateSchoolNoticeStatus } from "../src/lib/schoolNoticeboardStorage";
import { makeAssignment } from "../src/lib/studentAssignments";
import type { SchoolAssessment } from "../src/lib/schoolAssessments";
import type { PlannerEntry } from "../src/lib/studyPlanner";

const now=+new Date(2026,11,23,16,0),course="/gcse/biology/aqa";
function storage(){
  const values=new Map<string,string>();return {values,getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};
}
const notice:NoticeDraft={kind:"reminder",source:"personal",title:"Pack lab coat",body:"For class",date:"2026-12-24",time:"09:00",reminderLead:1440,subjectPath:course};
test("records private personal notice with exact date and safe links; rejects invalid date/time/link",()=>{
  const s=storage(),a=saveSchoolNotice("one",{...notice,href:"https://school.example/lesson"},undefined,s,now,()=>"notice-1");
  assert.ok(a.ok);
  assert.equal(readSchoolNoticeboard("one",s).state.notices.length,1);
  assert.equal(readSchoolNoticeboard("two",s).state.notices.length,0);
  assert.equal(saveSchoolNotice("one",{...notice,date:"2026-02-30"},undefined,s,now,()=>"bad").ok,false);
  assert.equal(saveSchoolNotice("one",{...notice,time:"25:00"},undefined,s,now,()=>"bad").ok,false);
  for(const href of ["javascript:alert(1)","http://school.example","https://teacher:password@school.example","//school.example"]){
    assert.equal(saveSchoolNotice("one",{...notice,href},undefined,s,now,()=>"bad").ok,false);
  }
  assert.equal(saveSchoolNotice("one",{...notice,date:undefined,time:undefined,reminderLead:undefined},undefined,s,now,()=>"bad").ok,false);
  assert.equal(saveSchoolNotice("one",{...notice,reminderLead:undefined},undefined,s,now,()=>"bad").ok,false);
  assert.equal(readSchoolNoticeboard("one",s).state.notices.length,1);
});

test("assistant action uses same storage and deduplicates an active personal reminder",()=>{
  const s=storage();
  assert.equal(addSchoolReminder("one",{title:"Revise   maths",date:"2026-12-24",time:""},s,now),true);
  assert.equal(addSchoolReminder("one",{title:"Revise maths",date:"2026-12-24"},s,now),true);
  const loaded=readSchoolNoticeboard("one",s).state;
  assert.equal(loaded.notices.length,1);
  assert.equal(loaded.notices[0].source,"personal");
  assert.equal(loaded.notices[0].reminderLead,0);
  assert.equal(boardItems(loaded,{now})[0].reminderAt,+new Date(2026,11,24,9,0));
  assert.equal(addSchoolReminder("one",{title:"bad",date:"2026-02-30"},s,now),false);
});

test("read, snooze, dismiss, restore and undo keep the original date and notice untouched",()=>{
  const s=storage(),created=saveSchoolNotice("one",notice,undefined,s,now,()=>"notice-1");
  assert.ok(created.ok);
  const key=manualNoticeKey(created.notice.id),original=boardItems(readSchoolNoticeboard("one",s).state,{now})[0];
  assert.equal(noticeIsDue(original,undefined,now),true);
  assert.ok(updateSchoolNoticeStatus("one",key,{kind:"read"},s,now).ok);
  let state=readSchoolNoticeboard("one",s).state;
  assert.equal(noticeMatches(original,state.status[key],"unread",now),false);
  const snooze=noticeSnoozeUntil("15m",now);
  assert.ok(updateSchoolNoticeStatus("one",key,{kind:"snooze",until:snooze},s,now).ok);
  state=readSchoolNoticeboard("one",s).state;
  assert.equal(noticeMatches(original,state.status[key],"due",now),false);
  assert.equal(noticeMatches(original,state.status[key],"snoozed",now),true);
  assert.equal(noticeMatches(original,state.status[key],"due",snooze),true);
  const dismiss=updateSchoolNoticeStatus("one",key,{kind:"dismiss"},s,now+1000);assert.ok(dismiss.ok);
  assert.equal(noticeMatches(original,dismiss.after,"dismissed",now+1000),true);
  assert.equal(undoSchoolNoticeStatus("one",key,dismiss.before,dismiss.after,s),true);
  state=readSchoolNoticeboard("one",s).state;
  assert.equal(state.status[key].snoozeUntil,snooze);
  assert.equal(state.notices[0].date,notice.date);
  assert.equal(state.notices[0].time,notice.time);
  assert.equal(state.status[key].readAt,now);
  assert.equal(undoSchoolNoticeStatus("one",key,dismiss.before,dismiss.after,s),false);
  assert.ok(updateSchoolNoticeStatus("one",key,{kind:"dismiss"},s,now+2000).ok);
  assert.ok(updateSchoolNoticeStatus("one",key,{kind:"restore"},s,now+3000).ok);
  assert.equal(noticeMatches(original,readSchoolNoticeboard("one",s).state.status[key],"all",now+3000),true);
});

test("editing schedule makes old dismissal inapplicable, stale revision rejected, deletion only affects manual record",()=>{
  const s=storage(),created=saveSchoolNotice("one",notice,undefined,s,now,()=>"notice-1");
  assert.ok(created.ok);const edit={id:created.notice.id,updatedAt:now};
  const key=manualNoticeKey(created.notice.id);
  assert.ok(updateSchoolNoticeStatus("one",key,{kind:"dismiss"},s,now).ok);
  const changed=saveSchoolNotice("one",{...notice,date:"2026-12-27"},edit,s,now+1);
  assert.ok(changed.ok);
  assert.equal(readSchoolNoticeboard("one",s).state.status[key],undefined);
  assert.equal(saveSchoolNotice("one",notice,edit,s,now+2).ok,false);
  assert.equal(deleteSchoolNotice("one",created.notice.id,now,s),false);
  assert.equal(deleteSchoolNotice("one",created.notice.id,changed.notice.updatedAt,s),true);
  assert.equal(readSchoolNoticeboard("one",s).state.notices.length,0);
});

const task=makeAssignment({title:"Essay",dueDate:"2026-12-24",subjectPath:course},"essay",now)!;
const submitted=makeAssignment({title:"Done",dueDate:"2026-12-24",status:"submitted"},"done",now)!;
const assessment:SchoolAssessment={id:"assessment",title:"Chemistry mock",subject:"Chemistry",type:"mock",date:"2026-12-26",mode:"timed",feedback:"",strengths:"",revisit:"",nextStep:"",createdAt:now,updatedAt:now};
const planner:PlannerEntry={id:"block",title:"Revision",date:"2026-12-23",time:"16:10",duration:25,subjectKey:course};
test("derived dates come only from existing records, with honest sources and no hidden calendar data",()=>{
  const state=emptyNoticeboard(),input={assignments:[task,submitted],assessments:[assessment,{...assessment,id:"past",date:"2026-12-22",marks:{earned:8,available:10}}],
    planned:[planner,{...planner,id:"done-block",status:"done" as const}],calendars:[{id:"calendar",name:"Own calendar",
      events:[{uid:"private@email.example",title:"School day",date:"2026-12-24",time:"00:00",allDay:true}]},
      {id:"hidden",name:"Hidden",hidden:true,events:[{uid:"hidden",title:"Should not show",date:"2026-12-24",time:"10:00",allDay:false}]}],now};
  const items=boardItems(state,input);
  assert.deepEqual(items.map(i=>i.origin),["assignment","assessment","planner","calendar"]);
  assert.equal(items[0].date,task.dueDate);
  assert.equal(items[0].time,undefined);
  assert.equal(items[0].href,"/hub?view=assignments&assignmentId=essay");
  assert.equal(items[2].reminderAt,+new Date(2026,11,23,15,55));
  assert.equal(items[3].time,undefined);
  assert.equal(items[3].id.includes("private"),false);
  const changed=boardItems(state,{...input,assignments:[{...task,dueDate:"2026-12-25"}]});
  assert.notEqual(changed[0].id,items[0].id);
  const same=boardItems(state,input);
  assert.deepEqual(same.map(i=>i.id),items.map(i=>i.id));
  const disabled=boardItems({...state,preferences:{...state.preferences,plannerAlerts:false,calendarAlerts:false}},input);
  assert.deepEqual(disabled.map(i=>i.origin),["assignment","assessment"]);
});

test("quiet hours wrap midnight and do not change reminder timing or underlying date",()=>{
  const state=emptyNoticeboard(),prefs={...state.preferences,quietEnabled:true,quietStart:"22:00",quietEnd:"07:00"};
  assert.equal(quietHoursActive(prefs,+new Date(2026,11,23,23,0)),true);
  assert.equal(quietHoursActive(prefs,+new Date(2026,11,24,6,59)),true);
  assert.equal(quietHoursActive(prefs,+new Date(2026,11,24,7,0)),false);
  assert.equal(quietHoursActive(prefs,now),false);
  assert.equal(reminderInstant("2026-12-24",undefined,1440),+new Date(2026,11,23,9,0));
  assert.equal(noticeSnoozeUntil("tomorrow",now),+new Date(2026,11,24,9,0));
  const s=storage();
  assert.equal(saveNoticePreferences("one",{...prefs,quietStart:"07:00"},s),false);
  assert.equal(saveNoticePreferences("one",prefs,s),true);
});

test("corrupt storage is preserved instead of clearing or replacing notices",()=>{
  const s=storage(),key=schoolNoticeboardKey("one");
  s.setItem(key,"saved-but-unreadable");
  assert.equal(readSchoolNoticeboard("one",s).corrupt,true);
  assert.equal(parseNoticeboard("saved-but-unreadable"),null);
  assert.equal(saveSchoolNotice("one",notice,undefined,s,now,()=>"id").ok,false);
  assert.equal(addSchoolReminder("one",{title:"Try again",date:"2026-12-24"},s,now),false);
  assert.equal(s.getItem(key),"saved-but-unreadable");
});

test("assignment alert keeps exact imported deadline instant even if stored date/time differ in another timezone",()=>{
  const exact=+new Date(2026,11,24,17,45);
  const row=makeAssignment({title:"Imported",dueDate:"2026-12-24",dueTime:"09:00",dueAt:exact},"import",now)!;
  const item=boardItems(emptyNoticeboard(),{assignments:[row],now})[0];
  assert.equal(item.targetAt,exact);
  assert.equal(item.time,"17:45");
  assert.equal(item.reminderAt,exact-1440*60000);
  assert.match(item.body,/exact deadline instant/);
});

test("recurring timetable respects holidays and rotation; exact duplicate one-off and calendar event appear once",()=>{
  const timetable={mode:"alternating" as const,anchor:"2026-12-21",cycleLength:2,slots:[
    {id:"lesson",title:"Biology class",day:2,start:"16:10",duration:50,kind:"lesson" as const,color:"mint" as const,week:"A" as const,subjectPath:course},
    {id:"free",title:"Free period",day:2,start:"16:10",duration:50,kind:"free" as const,color:"mint" as const,week:"A" as const},
    {id:"night",title:"Chess club",day:3,start:"16:30",duration:45,kind:"club" as const,color:"mint" as const,week:"both" as const,termOnly:true},
  ],holidays:[{id:"closure",title:"School holiday",startDate:"2026-12-24",endDate:"2026-12-30"}]};
  const schoolEvents=[{id:"one-off",kind:"class" as const,title:"Biology class",date:"2026-12-23",time:"16:10",duration:50,subjectPath:course}];
  const calendars=[{id:"cal",name:"Imported",events:[{uid:"uid",title:"Biology class",date:"2026-12-23",time:"16:10",duration:50,allDay:false}]}];
  const items=boardItems(emptyNoticeboard(),{timetable,schoolEvents,calendars,now});
  const today=items.filter(i=>i.date==="2026-12-23");
  assert.equal(today.length,1);
  assert.equal(today[0].origin,"timetable");
  assert.equal(today[0].reminderAt,+new Date(2026,11,23,15,55));
  assert.match(today[0].sourceLabel,/one-off/);
  assert.ok(!items.some(i=>i.title==="Free period"||i.date==="2026-12-24"||i.date==="2026-12-30"));
  const resumed=boardItems(emptyNoticeboard(),{timetable,now:+new Date(2026,11,31,12,0)});
  const nextClub=resumed.find(i=>i.title==="Chess club");assert.ok(nextClub);
  assert.equal(nextClub.reminderAt,+new Date(2026,11,31,16,0));
  const later=boardItems(emptyNoticeboard(),{schoolEvents,now:+new Date(2026,11,23,18,0)});
  assert.equal(later.length,0);
});

test("assessment uses explicit school start time and does not repeat a linked assignment deadline or completed record",()=>{
  const linked:SchoolAssessment={...assessment,id:"linked",type:"project",dueDate:"2026-12-24",assignmentId:task.id};
  const timed:SchoolAssessment={...assessment,id:"timed",scheduledTime:"10:15",durationMinutes:90,status:"scheduled"};
  const completed:SchoolAssessment={...assessment,id:"completed",status:"completed",dueDate:"2026-12-24"};
  const rows=boardItems(emptyNoticeboard(),{assignments:[task],assessments:[linked,timed,completed],now});
  assert.equal(rows.length,2);
  const exam=rows.find(item=>item.origin==="assessment");assert.ok(exam);
  assert.equal(exam.time,"10:15");
  assert.equal(exam.reminderAt,+new Date(2026,11,25,10,15));
  assert.match(exam.sourceLabel,/recorded assessment/);
});

test("older notice preferences migrate to enabled timetable reminders without losing stored fields",()=>{
  const state=emptyNoticeboard(),old={...state,preferences:{...state.preferences,timetableAlerts:undefined,calendarAlerts:false}};
  const parsed=parseNoticeboard(JSON.stringify(old));assert.ok(parsed);
  assert.equal(parsed.preferences.timetableAlerts,true);
  assert.equal(parsed.preferences.calendarAlerts,false);
});

test("official exams exclude manual and adjusted entries and never invent an exact start",()=>{
  const exam={id:"official-1",title:"Biology Paper 1",date:"2026-12-24",subjectPath:"/gcse/biology/aqa",done:[]};
  const official={...exam,session:"AM" as const,codes:["8461/1H"],source:"https://www.aqa.org.uk"};
  const rows=boardItems(emptyNoticeboard(),{now,runway:[
    {exam,official},
    {exam:{...exam,id:"official-2",title:"Biology Paper 2"},official:{...official,id:"official-2",title:"Biology Paper 2",publishedStart:"10:30"}},
    {exam:{...exam,id:"adjusted",detailsEdited:true},official:{...official,id:"adjusted"}},
    {exam:{...exam,id:"manual"},official:undefined},
    {exam,official},
  ]});
  assert.equal(rows.length,2);
  assert.equal(rows[0].sourceLabel,"Official exam board");
  assert.equal(rows[0].time,undefined);
  assert.match(rows[0].body,/exact start time not published/);
  assert.equal(rows[1].time,"10:30");
  assert.equal(rows[1].reminderAt,+new Date(2026,11,23,10,30));
  const parsed=parseNoticeboard(JSON.stringify({...emptyNoticeboard(),status:{[rows[0].id]:{readAt:now}}}));
  assert.ok(parsed);
});
