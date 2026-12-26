import { assignmentClosed, assignmentHref, validAssignmentDate, validAssignmentTime, type StudentAssignment } from "./studentAssignments";
import { assessmentRecordState, internalExamType, type SchoolAssessment } from "./schoolAssessments";
import { projectUsualWeek, type UsualWeek } from "./usualWeek";
import type { SchoolEvent } from "./schoolDay";
import { dateKey, type PlannerEntry } from "./studyPlanner";
import type { RunwayEntry } from "./examRunway";
import { planCoursePattern } from "./planResourceLinks";

export const noticeKinds={notice:"Notice",event:"Event",reminder:"Reminder"} as const;
export const noticeSources={personal:"Personally recorded",school:"School / tutor (recorded by me)",classroom:"Google Classroom (recorded by me)",teams:"Teams (recorded by me)",satchel:"Satchel One (recorded by me)",other:"Other source (recorded by me)"} as const;
export const reminderLeads=[0,15,30,60,1440,10080] as const;
export type NoticeKind=keyof typeof noticeKinds;
export type NoticeSource=keyof typeof noticeSources;
export type ReminderLead=typeof reminderLeads[number];
export type NoticeDraft={kind:NoticeKind;source:NoticeSource;title:string;body:string;subjectPath?:string;date?:string;time?:string;reminderLead?:ReminderLead;href?:string};
export type SchoolNotice=NoticeDraft&{id:string;createdAt:number;updatedAt:number};
export type NoticeStatus={readAt?:number;dismissedAt?:number;snoozeUntil?:number};
export type BoardPreferences={quietEnabled:boolean;quietStart:string;quietEnd:string;assignmentAlerts:boolean;assessmentAlerts:boolean;plannerAlerts:boolean;calendarAlerts:boolean;timetableAlerts:boolean;officialExamAlerts:boolean};
export type NoticeboardState={notices:SchoolNotice[];status:Record<string,NoticeStatus>;preferences:BoardPreferences};
export type NoticeOrigin="manual"|"assignment"|"assessment"|"planner"|"calendar"|"timetable"|"exam";
export type BoardItem={id:string;origin:NoticeOrigin;kind:NoticeKind;title:string;body:string;sourceLabel:string;subjectPath?:string;date?:string;time?:string;targetAt?:number;reminderAt?:number;createdAt:number;href?:string;manualId?:string;duration?:number};
export type NoticeFilter="all"|"unread"|"due"|"upcoming"|"snoozed"|"dismissed";
export const noticeFilters:NoticeFilter[]=["all","unread","due","upcoming","snoozed","dismissed"];
export const defaultNoticePreferences:BoardPreferences={quietEnabled:false,quietStart:"22:00",quietEnd:"07:00",assignmentAlerts:true,assessmentAlerts:true,plannerAlerts:true,calendarAlerts:true,timetableAlerts:true,officialExamAlerts:true};
export const emptyNoticeboard=():NoticeboardState=>({notices:[],status:{},preferences:{...defaultNoticePreferences}});
export const emptyNoticeDraft=():NoticeDraft=>({kind:"notice",source:"personal",title:"",body:""});
export const noticeLimit=350;
const statusLimit=2500;
const validId=(value:unknown):value is string=>typeof value==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(value);
const validStatusId=(value:unknown):value is string=>typeof value==="string"&&/^(manual|assignment|assessment|planner|calendar|timetable|exam)-[a-zA-Z0-9_-]{1,150}$/.test(value);
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);
const stamp=(value:unknown):value is number=>typeof value==="number"&&Number.isSafeInteger(value)&&value>=0&&value<=8.64e15;
const titleText=(value:unknown,max:number)=>typeof value==="string"?value.trim().replace(/[\u0000-\u001f\u007f]/gu," ").replace(/\s+/gu," ").slice(0,max):"";
const bodyText=(value:unknown,max:number)=>typeof value==="string"?value.replace(/\u0000/g,"").slice(0,max):"";
const subjectPath=(value:unknown)=>typeof value==="string"&&value.length<=210&&planCoursePattern.test(value)?value:undefined;
const localTime=(date:string,time="09:00")=>+new Date(date+"T"+time+":00");
const safeLink=(value:unknown)=>{
  if(typeof value!=="string"||!value.trim()||value.length>1500||/[\s\\\u0000-\u001f]/.test(value))return;
  try{
    const url=new URL(value);
    if(url.protocol==="https:"&&!url.username&&!url.password&&url.hostname)return url.href;
  }catch{/* Reject malformed or executable URLs. */}
};
export function cleanSchoolNotice(value:unknown):SchoolNotice|undefined{
  if(!record(value)||!validId(value.id)||!stamp(value.createdAt)||!stamp(value.updatedAt)||value.updatedAt<value.createdAt)return;
  const title=titleText(value.title,120);if(!title)return;
  if(typeof value.kind!=="string"||!Object.hasOwn(noticeKinds,value.kind)||typeof value.source!=="string"||!Object.hasOwn(noticeSources,value.source))return;
  const date=validAssignmentDate(value.date)?value.date:undefined,time=date&&validAssignmentTime(value.time)?value.time:undefined;
  const reminderLead=date&&reminderLeads.includes(value.reminderLead as ReminderLead)?value.reminderLead as ReminderLead:undefined;
  const href=safeLink(value.href),subject=subjectPath(value.subjectPath);
  // Invalid dates/links must be corrected by the user, not silently dropped.
  if(value.date&&!date||value.time&&!time||value.href&&!href||value.subjectPath&&!subject||
    value.reminderLead!==undefined&&reminderLead===undefined)return;
  if(value.kind==="reminder"&&(!date||reminderLead===undefined))return;
  return {id:value.id,title,kind:value.kind as NoticeKind,source:value.source as NoticeSource,body:bodyText(value.body,5000),
    ...(date&&{date}),...(time&&{time}),...(reminderLead!==undefined&&{reminderLead}),...(href&&{href}),...(subject&&{subjectPath:subject}),createdAt:value.createdAt,updatedAt:value.updatedAt};
}
export function cleanNoticeStatus(value:unknown):NoticeStatus|undefined{
  if(!record(value)||Object.keys(value).some(key=>!["readAt","dismissedAt","snoozeUntil"].includes(key)))return;
  if(Object.values(value).some(v=>!stamp(v)))return;
  return {...(stamp(value.readAt)&&{readAt:value.readAt}),...(stamp(value.dismissedAt)&&{dismissedAt:value.dismissedAt}),...(stamp(value.snoozeUntil)&&{snoozeUntil:value.snoozeUntil})};
}
export function cleanNoticePreferences(value:unknown):BoardPreferences|undefined{
  if(!record(value)||typeof value.quietEnabled!=="boolean"||!validAssignmentTime(value.quietStart)||!validAssignmentTime(value.quietEnd)||
    value.quietEnabled&&value.quietStart===value.quietEnd||
    typeof value.assignmentAlerts!=="boolean"||typeof value.assessmentAlerts!=="boolean"||typeof value.plannerAlerts!=="boolean"||typeof value.calendarAlerts!=="boolean"||(value.timetableAlerts!==undefined&&typeof value.timetableAlerts!=="boolean")||(value.officialExamAlerts!==undefined&&typeof value.officialExamAlerts!=="boolean"))return;
  return {quietEnabled:value.quietEnabled,quietStart:value.quietStart,quietEnd:value.quietEnd,assignmentAlerts:value.assignmentAlerts,
    assessmentAlerts:value.assessmentAlerts,plannerAlerts:value.plannerAlerts,calendarAlerts:value.calendarAlerts,timetableAlerts:value.timetableAlerts!==false,officialExamAlerts:value.officialExamAlerts!==false};
}
export function parseNoticeboard(raw:string|null):NoticeboardState|null {
  if(raw===null)return emptyNoticeboard();
  if(raw.length>2_500_000)return null;
  try{
    const data:unknown=JSON.parse(raw);if(!record(data)||!Array.isArray(data.notices)||data.notices.length>noticeLimit||!record(data.status))return null;
    const preferences=cleanNoticePreferences(data.preferences);if(!preferences)return null;
    const notices:SchoolNotice[]=[],seen=new Set<string>();
    for(const input of data.notices){const row=cleanSchoolNotice(input);if(!row||seen.has(row.id))return null;seen.add(row.id);notices.push(row);}
    const status:Record<string,NoticeStatus>={};const rows=Object.entries(data.status);if(rows.length>statusLimit)return null;
    for(const [id,value] of rows){if(!validStatusId(id))return null;const state=cleanNoticeStatus(value);if(!state)return null;status[id]=state;}
    return {notices,status,preferences};
  }catch{return null;}
}
const dayOffset=(now:number,days:number)=>{const date=new Date(now);date.setDate(date.getDate()+days);return dateKey(date);};
export const manualNoticeKey=(noticeId:string)=>"manual-"+noticeId;
function stableKey(origin:NoticeOrigin,parts:unknown[]){
  // The identifier contains no raw calendar UID, so even imported email-like
  // UIDs are never copied into the state map or a link.
  const text=JSON.stringify(parts);let a=2166136261,b=2246822519;
  for(const char of text){const n=char.codePointAt(0)!;a=Math.imul(a^n,16777619);b=Math.imul(b^n,3266489917);}
  return origin+"-"+(a>>>0).toString(36)+"-"+(b>>>0).toString(36);
}
export function reminderInstant(date:string|undefined,time:string|undefined,lead:ReminderLead|undefined){
  if(!date||lead===undefined)return;
  const at=localTime(date,time);
  return Number.isFinite(at)?at-lead*60000:undefined;
}
const derived=(origin:Exclude<NoticeOrigin,"manual">,fields:Omit<BoardItem,"origin"|"id">,key:unknown[]):BoardItem=>({origin,id:stableKey(origin,key),...fields});
type SavedCalendar={id:string;name:string;hidden?:boolean;events:readonly {uid:string;title:string;date:string;time:string;allDay:boolean;location?:string;duration?:number}[]};
export function boardItems(state:NoticeboardState, input:{
  assignments?:readonly StudentAssignment[];assessments?:readonly SchoolAssessment[];planned?:readonly PlannerEntry[];calendars?:readonly SavedCalendar[];timetable?:UsualWeek;schoolEvents?:readonly SchoolEvent[];runway?:readonly RunwayEntry[];now:number;
}):BoardItem[]{
  const now=input.now,today=dayOffset(now,0),horizon=dayOffset(now,14),recent=dayOffset(now,-30);
  const rows:BoardItem[]=state.notices.map(notice=>({id:manualNoticeKey(notice.id),manualId:notice.id,origin:"manual",kind:notice.kind,title:notice.title,body:notice.body,sourceLabel:noticeSources[notice.source],subjectPath:notice.subjectPath,date:notice.date,time:notice.time,
    reminderAt:reminderInstant(notice.date,notice.time,notice.reminderLead),createdAt:notice.createdAt,href:notice.href}));
  const prefs=state.preferences;
  const eventKeys=new Set<string>();
  const signature=(title:string,date:string,time:string|undefined,duration:number|undefined)=>JSON.stringify([title.trim().toLocaleLowerCase().replace(/\s+/gu," "),date,time??"date-only",duration??null]);
  const addEvent=(item:BoardItem)=>{
    if(!item.date||!item.title)return;
    const key=signature(item.title,item.date,item.time,item.duration);
    if(eventKeys.has(key))return;
    eventKeys.add(key);rows.push(item);
  };
  const instantClock=(at:number)=>{const local=new Date(at);return String(local.getHours()).padStart(2,"0")+":"+String(local.getMinutes()).padStart(2,"0");};
  if(prefs.officialExamAlerts)for(const {exam,official} of input.runway??[]){
    if(!official||exam.detailsEdited||!validAssignmentDate(official.date)||official.date<today||official.date>horizon)continue;
    const time=validAssignmentTime(official.publishedStart)?official.publishedStart:undefined;
    const title=titleText(official.title,120);
    if(!title)continue;
    addEvent(derived("exam",{kind:"reminder",title,body:time?"Published start time. Check the official timetable and your school’s arrangements before the exam.":"Published "+official.session+" session; exact start time not published. Check your school’s arrangements.",sourceLabel:"Official exam board",date:official.date,time,subjectPath:subjectPath(official.subjectPath),reminderAt:reminderInstant(official.date,time,1440),createdAt:localTime(official.date,time),href:"/hub?view=exams"},[official.id,official.date,time]));
  }
  if(prefs.assignmentAlerts)for(const a of input.assignments??[]){
    if(assignmentClosed(a)||!a.dueDate||!validAssignmentDate(a.dueDate))continue;
    const exact=stamp(a.dueAt)?a.dueAt:undefined;
    const date=exact!==undefined?dateKey(new Date(exact)):a.dueDate;
    const time=exact!==undefined?instantClock(exact):validAssignmentTime(a.dueTime)?a.dueTime:undefined;
    if(!validAssignmentDate(date)||date<recent||date>horizon)continue;
    rows.push(derived("assignment",{kind:"reminder",title:titleText(a.title,120),body:"Open assignment deadline. The underlying deadline is not changed when you snooze or dismiss this reminder."+(exact!==undefined?" The saved exact deadline instant is shown in your browser’s timezone.":""),sourceLabel:"My Assignments · due date",date,time,targetAt:exact,subjectPath:subjectPath(a.subjectPath),
      reminderAt:exact!==undefined?exact-1440*60000:reminderInstant(date,time,1440),createdAt:a.createdAt,href:assignmentHref(a.id)},[a.id,exact??date,exact===undefined?time:undefined]));
  }
  if(prefs.assignmentAlerts)for(const a of input.assignments??[]){
    const work=a.task;
    if(assignmentClosed(a)||!work?.workDate||work.reminderLead===undefined||!validAssignmentDate(work.workDate)||work.workDate<recent||work.workDate>horizon)continue;
    const time=validAssignmentTime(work.workTime)?work.workTime:undefined;
    rows.push(derived("assignment",{kind:"reminder",title:titleText(a.title,120),body:"Your intended work date, not the hard deadline. Moving it does not change your hand-in deadline.",sourceLabel:"Task Desk · planned work",date:work.workDate,time,subjectPath:subjectPath(a.subjectPath),reminderAt:reminderInstant(work.workDate,time,work.reminderLead),createdAt:a.createdAt,href:"/hub?view=tasks&taskId="+encodeURIComponent(a.id)},[a.id,"work-date",work.workDate,time,work.reminderLead]));
  }
  if(prefs.assessmentAlerts)for(const a of input.assessments??[]){
    if(assessmentRecordState(a,today)==="completed")continue;
    const internal=internalExamType(a.type)&&assessmentRecordState(a,today)==="scheduled";
    const date=internal?a.date:a.dueDate;
    if(!date||!validAssignmentDate(date)||date<today||date>horizon)continue;
    // An assessment linked to the very same assignment deadline must not
    // create a duplicate deadline; an actual scheduled school exam remains distinct.
    if(!internal&&prefs.assignmentAlerts&&a.assignmentId&&input.assignments?.some(task=>task.id===a.assignmentId&&!assignmentClosed(task)&&task.dueDate===date))continue;
    const time=internal&&validAssignmentTime(a.scheduledTime)?a.scheduledTime:undefined;
    const item=derived("assessment",{kind:"reminder",title:titleText(a.title,120),body:"Date from your own school assessment log; not an official exam-board or school notification.",sourceLabel:internal?"School Assessments · recorded assessment date":"School Assessments · recorded due date",date,time,duration:internal?a.durationMinutes:undefined,subjectPath:subjectPath(a.coursePath),
      reminderAt:reminderInstant(date,time,1440),createdAt:a.createdAt,href:"/hub?view=assessments"},[a.id,date,time]);
    if(internal&&time&&a.durationMinutes)addEvent(item);else rows.push(item);
  }
  if(prefs.timetableAlerts){
    const dates=Array.from({length:15},(_,i)=>dayOffset(now,i));
    for(const event of input.schoolEvents??[]){
      if(!validAssignmentDate(event.date)||!validAssignmentTime(event.time)||event.date<today||event.date>horizon||localTime(event.date,event.time)+event.duration*60000<now)continue;
      const title=titleText(event.title,120),lead=event.kind==="class"?15:30;
      if(!title)continue;
      addEvent(derived("timetable",{kind:"event",title,body:[event.kind==="class"?"Class":"Activity",event.duration+" min",titleText(event.room,100)].filter(Boolean).join(" · "),sourceLabel:"School planner · recorded one-off",date:event.date,time:event.time,duration:event.duration,subjectPath:subjectPath(event.subjectPath),
        reminderAt:reminderInstant(event.date,event.time,lead),createdAt:localTime(event.date,event.time),href:"/hub?view=school-day"},[title.toLocaleLowerCase(),event.date,event.time,event.duration]));
    }
    for(const event of input.timetable?projectUsualWeek(input.timetable,dates):[]){
      if(event.kind==="free"||localTime(event.date,event.start)+event.duration*60000<now)continue;
      const title=titleText(event.title,120),lead=event.kind==="lesson"?15:30;
      if(!title)continue;
      addEvent(derived("timetable",{kind:"event",title,body:[event.kind==="lesson"?"Lesson":"Activity or commitment",event.duration+" min",titleText(event.room,100)].filter(Boolean).join(" · "),sourceLabel:"My usual week · recurring timetable",date:event.date,time:event.start,duration:event.duration,subjectPath:subjectPath(event.subjectPath),
        reminderAt:reminderInstant(event.date,event.start,lead),createdAt:localTime(event.date,event.start),href:"/hub?view=school-day"},[title.toLocaleLowerCase(),event.date,event.start,event.duration]));
    }
  }
  if(prefs.plannerAlerts)for(const p of input.planned??[]){
    if(p.status==="done"||p.status==="skipped"||!validAssignmentDate(p.date)||!validAssignmentTime(p.time)||p.date<today||p.date>horizon||localTime(p.date,p.time)+p.duration*60000<now)continue;
    addEvent(derived("planner",{kind:"event",title:titleText(p.title,120),body:"Planned study session • "+p.duration+" min",sourceLabel:"My Planner · planned block",date:p.date,time:p.time,duration:p.duration,
      subjectPath:subjectPath(p.subjectKey),reminderAt:reminderInstant(p.date,p.time,15),createdAt:localTime(p.date,p.time),href:"/hub?view=plan&day="+encodeURIComponent(p.date)+"#plan-entry-"+encodeURIComponent(p.id)},[p.id,p.date,p.time]));
  }
  if(prefs.calendarAlerts)for(const calendar of input.calendars??[]){
    if(calendar.hidden||!Array.isArray(calendar.events))continue;
    for(const event of calendar.events){
      if(!validAssignmentDate(event.date)||event.date<today||event.date>horizon||!event.allDay&&!validAssignmentTime(event.time))continue;
      const title=titleText(event.title,120),time=event.allDay?undefined:event.time;
      if(!title||time&&event.duration!==undefined&&localTime(event.date,time)+event.duration*60000<now)continue;
      addEvent(derived("calendar",{kind:"event",title,body:event.location?titleText(event.location,350):"From a calendar already saved on this device.",sourceLabel:"Saved calendar · "+titleText(calendar.name,60),date:event.date,time,duration:event.duration,
        reminderAt:reminderInstant(event.date,time,event.allDay?0:30),createdAt:localTime(event.date,time),href:"/hub?view=plan&day="+encodeURIComponent(event.date)},[calendar.id,event.uid,event.date,time]));
    }
  }
  return [...new Map(rows.filter(r=>r.title).map(row=>[row.id,row])).values()];
}
export function noticeIsSnoozed(status:NoticeStatus|undefined,now:number){return !!status?.snoozeUntil&&status.snoozeUntil>now&&status.dismissedAt===undefined;}
export function noticeIsDue(item:BoardItem,status:NoticeStatus|undefined,now:number){
  return status?.dismissedAt===undefined&&!noticeIsSnoozed(status,now)&&item.reminderAt!==undefined&&item.reminderAt<=now;
}
export function noticeMatches(item:BoardItem,status:NoticeStatus|undefined,filter:NoticeFilter,now:number){
  if(filter==="dismissed")return status?.dismissedAt!==undefined;
  if(status?.dismissedAt!==undefined)return false;
  const snoozed=noticeIsSnoozed(status,now);
  if(filter==="snoozed")return snoozed;
  if(snoozed)return false;
  if(filter==="unread")return status?.readAt===undefined;
  if(filter==="due")return noticeIsDue(item,status,now);
  if(filter==="upcoming")return item.date!==undefined&&(item.targetAt!==undefined?item.targetAt>now:item.time?localTime(item.date,item.time)>now:item.date>=dateKey(new Date(now)));
  return true;
}
export function sortBoardItems(items:readonly BoardItem[],statuses:Readonly<Record<string,NoticeStatus>>,now:number){
  return [...items].sort((a,b)=>{
    const as=statuses[a.id],bs=statuses[b.id];
    return Number(noticeIsDue(b,bs,now))-Number(noticeIsDue(a,as,now))||
      Number(as?.readAt!==undefined)-Number(bs?.readAt!==undefined)||
      (a.targetAt??(a.date?localTime(a.date,a.time):Infinity))-(b.targetAt??(b.date?localTime(b.date,b.time):Infinity))||b.createdAt-a.createdAt||a.id.localeCompare(b.id);
  });
}
export function quietHoursActive(prefs:BoardPreferences,now:number){
  if(!prefs.quietEnabled||prefs.quietStart===prefs.quietEnd)return false;
  const d=new Date(now),time=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
  return prefs.quietStart<prefs.quietEnd?time>=prefs.quietStart&&time<prefs.quietEnd:time>=prefs.quietStart||time<prefs.quietEnd;
}
export type SnoozeChoice="15m"|"1h"|"tomorrow";
export function noticeSnoozeUntil(choice:SnoozeChoice,now:number){
  if(choice==="tomorrow"){const next=new Date(now);next.setDate(next.getDate()+1);next.setHours(9,0,0,0);return +next;}
  return now+(choice==="15m"?15:60)*60000;
}
export type NoticeAction={kind:"read"|"unread"|"dismiss"|"restore"|"wake"}|{kind:"snooze";until:number};
export function applyNoticeAction(state:NoticeboardState,id:string,action:NoticeAction,now:number):NoticeboardState|undefined{
  if(!validStatusId(id)||!stamp(now))return;
  if(id.startsWith("manual-")&&!state.notices.some(notice=>manualNoticeKey(notice.id)===id))return;
  const prior=state.status[id]??{},next:NoticeStatus={...prior};
  if(action.kind==="read")next.readAt=now;
  else if(action.kind==="unread")delete next.readAt;
  else if(action.kind==="dismiss"){next.dismissedAt=now;delete next.snoozeUntil;}
  else if(action.kind==="restore")delete next.dismissedAt;
  else if(action.kind==="wake")delete next.snoozeUntil;
  else if(action.kind==="snooze"){
    if(!stamp(action.until)||action.until<=now||action.until>now+3*86400000||next.dismissedAt!==undefined)return;
    next.snoozeUntil=action.until;
  }
  const status={...state.status};
  if(Object.keys(next).length)status[id]=next;else delete status[id];
  if(Object.keys(status).length>statusLimit)return;
  return {...state,status};
}
