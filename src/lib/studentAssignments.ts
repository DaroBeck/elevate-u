import { dateKey, dayAt, type PlannerEntry } from "./studyPlanner";
import type { Availability } from "./realisticPlan";
import {cleanTaskMeta,type TaskMeta} from "./taskDeskMeta";
import { planCoursePattern } from "./planResourceLinks";

export const assignmentStatuses = {
  "not-started":"Not started", working:"In progress", ready:"Ready to submit", submitted:"Submitted",
  returned:"Feedback received", completed:"Completed",
} as const;
export type AssignmentStatus=keyof typeof assignmentStatuses;
export const assignmentPriorities={low:"Low",normal:"Normal",high:"High"} as const;
export type AssignmentPriority=keyof typeof assignmentPriorities;
export const assignmentKinds={homework:"Homework",worksheet:"Worksheet",coursework:"Coursework",examPrep:"Exam preparation",testPrep:"Test preparation",quiz:"Quiz",presentation:"Presentation",practical:"Practical / lab",research:"Research",groupwork:"Group project",admin:"School admin",personal:"Personal task",essay:"Essay",project:"Project",reading:"Reading",revision:"Revision",other:"Other"} as const;
export type AssignmentKind=keyof typeof assignmentKinds;
export type AssignmentSubtask={id:string;label:string;done:boolean};
export type AssignmentLink={id:string;label:string;href:string};
export const assignmentSubmissionStates={unrecorded:"Not recorded",notSubmitted:"Not submitted",submitted:"Submitted externally",returned:"Returned / marked"} as const;
export type AssignmentSubmission=keyof typeof assignmentSubmissionStates;
export type AssignmentLogEntry={id:string;kind:"note"|"draft"|"feedback"|"submission";text:string;createdAt:number};
export type StudentAssignment={
  id:string;title:string;subjectPath?:string;dueDate?:string;dueTime?:string;dueAt?:number;estimateMinutes:number;remainingMinutes?:number;
  priority:AssignmentPriority;kind:AssignmentKind;status:AssignmentStatus;
  progressPercent?:number;submissionState?:AssignmentSubmission;receiptLink?:string;receiptNote?:string;examContext?:string;
  history?:AssignmentLogEntry[];seriesId?:string;task?:TaskMeta;completedAt?:number;
  instructions:string;draft:string;feedback:string;finalWork:string;submissionLink?:string;notebookId?:string;
  subtasks:AssignmentSubtask[];links:AssignmentLink[];
  source?:string;externalId?:string;createdAt:number;updatedAt:number;submittedAt?:number;
};
export type SchoolAssignmentDraft={externalId:string;source:string;title:string;dueDate?:string;dueTime?:string;dueAt?:number;subjectPath?:string;instructions?:string;link?:string;estimateMinutes?:number};
export const assignmentLimit=1500;
const idPattern=/^[a-zA-Z0-9_-]{1,128}$/;
export const validAssignmentId=(id:unknown):id is string=>typeof id==="string"&&idPattern.test(id);
export const assignmentPlanKey=(id:string)=>"assignment:"+id;
export const assignmentHref=(id:string)=>"/hub?view=assignments&assignmentId="+encodeURIComponent(id);
export const assignmentClosed=(a:StudentAssignment)=>["submitted","returned","completed"].includes(a.status);
const dateRE=/^20\d{2}-\d{2}-\d{2}$/;
export function validAssignmentDate(date:unknown):date is string {
  return typeof date==="string"&&dateRE.test(date)&&Number.isFinite(+dayAt(date))&&dateKey(dayAt(date))===date;
}
export const validAssignmentTime=(time:unknown):time is string=>typeof time==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time);
const idText=(v:unknown,max:number)=>typeof v==="string"?v.trim().replace(/[\u0000-\u001f\u007f]/g,"").slice(0,max):"";
const bodyText=(v:unknown,max:number)=>typeof v==="string"?v.replace(/\u0000/g,"").slice(0,max):"";
const stamp=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=8.64e15;
const mins=(v:unknown,min=5)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=min&&v<=6000?v:undefined;
const isRecord=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
export function safeAssignmentLink(value:unknown){
  if(typeof value!=="string"||value.length>2048||/[\u0000-\u0020\u007f\\]/.test(value))return;
  // Local links are exact course pages/resources or Notebook documents; no redirects.
  if(value.startsWith("/")&&!value.startsWith("//")){
    try {const url=new URL(value,"https://elevateu.local");if(url.origin!=="https://elevateu.local")return;
      if(/^\/(gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(url.pathname))return url.pathname+url.search;
      if(url.pathname==="/hub"&&url.searchParams.get("view")==="notebook"&&validAssignmentId(url.searchParams.get("noteId")))return "/hub?view=notebook&noteId="+url.searchParams.get("noteId");
    }catch{return;}
  }
  try{const url=new URL(value);if((url.protocol==="https:"||url.protocol==="http:")&&!url.username&&!url.password&&url.hostname)return url.href;}catch{/* no malformed URL */}
}
function cleanRows<T>(value:unknown,limit:number,clean:(row:Record<string,unknown>)=>T|undefined):T[]{
  if(!Array.isArray(value))return [];
  const out:T[]=[];const seen=new Set<string>();
  for(const row of value.slice(0,limit)){if(!isRecord(row)||!validAssignmentId(row.id)||seen.has(row.id))continue;const item=clean(row);if(item){seen.add(row.id);out.push(item);}}
  return out;
}
export function cleanAssignment(value:unknown):StudentAssignment|undefined{
  if(!isRecord(value)||!validAssignmentId(value.id)||!stamp(value.createdAt)||!stamp(value.updatedAt))return;
  const title=idText(value.title,100);if(!title)return;
  const subjectPath=typeof value.subjectPath==="string"&&planCoursePattern.test(value.subjectPath)&&value.subjectPath.length<=210?value.subjectPath:undefined;
  const dueDate=validAssignmentDate(value.dueDate)?value.dueDate:undefined;
  const dueTime=dueDate&&validAssignmentTime(value.dueTime)?value.dueTime:undefined;
  const dueAt=dueDate&&stamp(value.dueAt)?value.dueAt:undefined;
  const priority=typeof value.priority==="string"&&Object.hasOwn(assignmentPriorities,value.priority)?value.priority as AssignmentPriority:"normal";
  const kind=typeof value.kind==="string"&&Object.hasOwn(assignmentKinds,value.kind)?value.kind as AssignmentKind:"homework";
  const status=typeof value.status==="string"&&Object.hasOwn(assignmentStatuses,value.status)?value.status as AssignmentStatus:"not-started";
  return {id:value.id,title,subjectPath,dueDate,dueTime,dueAt,estimateMinutes:mins(value.estimateMinutes)??60,remainingMinutes:mins(value.remainingMinutes,0),
    priority,kind,status,task:cleanTaskMeta(value.task),
    completedAt:stamp(value.completedAt)?value.completedAt:undefined,
    progressPercent:typeof value.progressPercent==="number"&&Number.isInteger(value.progressPercent)&&value.progressPercent>=0&&value.progressPercent<=100?value.progressPercent:undefined,
    submissionState:typeof value.submissionState==="string"&&Object.hasOwn(assignmentSubmissionStates,value.submissionState)?value.submissionState as AssignmentSubmission:status==="submitted"?"submitted":status==="returned"?"returned":undefined,
    receiptLink:safeAssignmentLink(value.receiptLink),receiptNote:bodyText(value.receiptNote,4000),examContext:idText(value.examContext,160)||undefined,
    history:cleanRows(value.history,40,row=>{const text=bodyText(row.text,5000);return text&&stamp(row.createdAt)&&["note","draft","feedback","submission"].includes(String(row.kind))?{id:String(row.id),kind:row.kind as AssignmentLogEntry["kind"],text,createdAt:row.createdAt}:undefined;}),
    seriesId:validAssignmentId(value.seriesId)?value.seriesId:undefined,
    instructions:bodyText(value.instructions,12000),draft:bodyText(value.draft,25000),
    finalWork:bodyText(value.finalWork,25000),feedback:bodyText(value.feedback,12000),submissionLink:safeAssignmentLink(value.submissionLink),
    notebookId:validAssignmentId(value.notebookId)?value.notebookId:undefined,
    subtasks:cleanRows(value.subtasks,100,row=>{const label=idText(row.label,180);return label?{id:String(row.id),label,done:row.done===true}:undefined;}),
    links:cleanRows(value.links,40,row=>{const label=idText(row.label,160),href=safeAssignmentLink(row.href);return label&&href?{id:String(row.id),label,href}:undefined;}),
    source:idText(value.source,100)||undefined,externalId:idText(value.externalId,512)||undefined,
    createdAt:value.createdAt,updatedAt:value.updatedAt,submittedAt:stamp(value.submittedAt)?value.submittedAt:undefined,
  };
}
export function parseAssignments(raw:string|null):StudentAssignment[]|null {
  if(raw===null)return [];
  if(raw.length>4_000_000)return null;
  try{const rows=JSON.parse(raw);if(!Array.isArray(rows)||rows.length>assignmentLimit)return null;
    const out:StudentAssignment[]=[];const ids=new Set<string>();
    for(const r of rows){const next=cleanAssignment(r);if(!next||ids.has(next.id))return null;ids.add(next.id);out.push(next);}
    return out;
  }catch{return null;}
}
export function makeAssignment(input:Partial<StudentAssignment>,id:string,now=Date.now()):StudentAssignment|undefined{
  return cleanAssignment({...input,id,createdAt:now,updatedAt:now});
}
export type AssignmentSort="deadline"|"priority"|"recent"|"title"|"progress";
export function assignmentProgress(a:StudentAssignment){return assignmentClosed(a)?100:a.progressPercent??(a.subtasks.length?Math.round(a.subtasks.filter(t=>t.done).length*100/a.subtasks.length):0);}
export function sortedAssignments(items:readonly StudentAssignment[],today:string,sort:AssignmentSort="deadline"){
  const priorities={high:0,normal:1,low:2};
  return [...items].sort((a,b)=>(sort==="priority"?priorities[a.priority]-priorities[b.priority]:sort==="recent"?b.updatedAt-a.updatedAt:sort==="title"?a.title.localeCompare(b.title):sort==="progress"?assignmentProgress(a)-assignmentProgress(b):0)||Number(assignmentClosed(a))-Number(assignmentClosed(b))||
    Number(Boolean(b.dueDate&&b.dueDate<today))-Number(Boolean(a.dueDate&&a.dueDate<today))||
    (a.dueDate??"9999").localeCompare(b.dueDate??"9999")||priorities[a.priority]-priorities[b.priority]||
    b.updatedAt-a.updatedAt);
}
export type AssignmentView="all"|"todo"|"upcoming"|"past"|"today"|"week"|"overdue"|"no-date"|"completed";
export function assignmentViewMatches(a:StudentAssignment,view:AssignmentView,today:string,weekEnd:string,now?:number){
  const closed=assignmentClosed(a);if(view==="all")return true;
  if(view==="todo")return !closed;
  if(view==="past")return closed||Boolean(a.dueDate&&a.dueDate<today);
  if(view==="upcoming")return !closed&&Boolean(a.dueDate&&a.dueDate>=today&&(now===undefined||!a.dueTime&&a.dueAt===undefined||assignmentDeadline(a)>=now));
  if(view==="completed")return closed;
  if(closed)return false;
  if(view==="no-date")return !a.dueDate;
  if(!a.dueDate)return false;
  return view==="today"?a.dueDate===today:view==="overdue"?a.dueDate<today||(now!==undefined&&(a.dueTime!==undefined||a.dueAt!==undefined)&&assignmentDeadline(a)<now):a.dueDate>=today&&a.dueDate<=weekEnd;
}
export function assignmentDeadline(a:StudentAssignment){
  return a.dueAt??(a.dueDate?+new Date(a.dueDate+"T"+(a.dueTime??"00:00")):Infinity);
}
const timeMinutes=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
const clock=(n:number)=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,"0")).join(":");
const dayOffset=(now:number,n:number)=>{const d=new Date(now);d.setDate(d.getDate()+n);return dateKey(d);};
type Busy={date:string;time:string;duration:number};
function span(b:Busy){const s=+new Date(b.date+"T"+b.time);return {start:s,end:s+b.duration*60_000};}
function overlaps(a:Busy,b:Busy,gap=0){const x=span(a),y=span(b);return x.start<y.end+gap*60_000&&y.start<x.end+gap*60_000;}
export type AssignmentPlanOptions={
  now:number;availability:Availability;entries:readonly PlannerEntry[];busy?:readonly Busy[];free?:readonly Busy[];
  examDates?:readonly string[];busyDays?:readonly string[];pausedSubjects?:Readonly<Record<string,readonly string[]>>;
  blockMinutes:25|45|60;dailyMinutes:number;horizonDays?:number;
};
export type AssignmentPlanRow={assignmentId:string;requested:number;completed:number;alreadyPlanned:number;scheduled:number;shortfall:number;reason?:"no-deadline"|"deadline-passed"|"time-unavailable"|"outside-preview"|"closed"};
export type AssignmentPlanResult={drafts:Omit<PlannerEntry,"id">[];rows:AssignmentPlanRow[];horizonEnd:string};
/** Uses the existing planner as the only source of scheduled sessions. No hidden calendar tasks. */
export function assignmentWorkload(items:readonly StudentAssignment[],options:AssignmentPlanOptions):AssignmentPlanResult {
  const horizon=Math.max(1,Math.min(56,options.horizonDays??28));
  const horizonEnd=dayOffset(options.now,horizon-1),today=dayOffset(options.now,0);
  const output:AssignmentPlanResult={drafts:[],rows:[],horizonEnd};
  const reserved:Busy[]=[...options.entries.filter(e=>e.status!=="skipped"),...(options.busy??[])];
  const reservedStudy=options.entries.filter(e=>e.status!=="skipped");
  const priority={high:0,normal:1,low:2};
  const ordered=[...items].sort((a,b)=>assignmentDeadline(a)-assignmentDeadline(b)||Number(b.task?.urgent===true)-Number(a.task?.urgent===true)||priority[a.priority]-priority[b.priority]||a.id.localeCompare(b.id));
  for(const a of ordered){
    const matching=options.entries.filter(e=>e.planKey===assignmentPlanKey(a.id));
    const completed=matching.filter(e=>e.status==="done").reduce((sum,e)=>sum+e.duration,0);
    const deadline=assignmentDeadline(a);
    const active=matching.filter(e=>e.status!=="done"&&e.status!=="skipped"&&span(e).start>=options.now&&span(e).end<=deadline);
    const alreadyPlanned=active.reduce((sum,e)=>sum+e.duration,0);
    const requested=Math.max(0,a.remainingMinutes??Math.max(0,a.estimateMinutes-completed));
    let left=Math.max(0,requested-alreadyPlanned);
    const row:AssignmentPlanRow={assignmentId:a.id,requested,completed,alreadyPlanned,scheduled:0,shortfall:left};
    output.rows.push(row);
    if(assignmentClosed(a)){row.reason="closed";row.shortfall=0;continue;}
    if(!a.dueDate){row.reason="no-deadline";continue;}
    if(!left)continue;
    if(deadline<=options.now){row.reason="deadline-passed";continue;}
    // No date-only deadline is assumed to be later than the morning hand-in.
    for(let i=0;i<horizon&&left>=5;i++){
      const date=dayOffset(options.now,i);
      if(date>a.dueDate||options.examDates?.includes(date)||a.subjectPath&&options.pausedSubjects?.[date]?.includes(a.subjectPath))continue;
      const weekday=dayAt(date).getDay(),window=weekday===0||weekday===6?options.availability.weekend:options.availability.school;
      const windows=(options.free??[]).filter(e=>e.date===date).map(e=>({start:timeMinutes(e.time),end:timeMinutes(e.time)+e.duration}));
      if(window.enabled)windows.push({start:timeMinutes(window.start),end:timeMinutes(window.end)});
      // Busy week limits planned study rather than silently filling every free minute.
      const dailyLimit=options.busyDays?.includes(date)?Math.min(45,options.dailyMinutes):options.dailyMinutes;
      const scheduledToday=()=>reservedStudy.filter(e=>e.date===date).reduce((sum,e)=>sum+e.duration,0)+output.drafts.filter(e=>e.date===date).reduce((sum,e)=>sum+e.duration,0);
      const orderedWindows=windows.sort((x,y)=>x.start-y.start);
      let blocksToday=0;
      for(const w of orderedWindows)for(let t=w.start;t+5<=Math.min(1440,w.end)&&left>=5&&blocksToday<3;t+=5){
        const budget=dailyLimit-scheduledToday();
        if(budget<5)break;
        // Work down from preferred length; reserve five-minute breathing room between new blocks.
        const maximum=Math.min(options.blockMinutes,left,budget,Math.floor((w.end-t)/5)*5);
        const desired=Math.min(options.blockMinutes,left);
        let chosen:number|undefined;
        for(let size=maximum;size>=5;size-=5){
          if(size<Math.min(desired,15))break;
          const candidate={date,time:clock(t),duration:size};
          if(span(candidate).start<=options.now||span(candidate).end>deadline||reserved.some(b=>overlaps(candidate,b)))continue;
          if(output.drafts.some(b=>overlaps(candidate,b,5)))continue;
          chosen=size;break;
        }
        if(chosen){
          const block={title:("Assignment: "+a.title).slice(0,100),date,time:clock(t),duration:chosen,subjectKey:a.subjectPath,planKey:assignmentPlanKey(a.id),sourceHref:assignmentHref(a.id),noReview:true as const};
          output.drafts.push(block);left-=chosen;row.scheduled+=chosen;blocksToday++;t+=chosen;
        }
      }
    }
    row.shortfall=left;
    if(left>0)row.reason=a.dueDate>horizonEnd&&a.dueDate>today?"outside-preview":"time-unavailable";
  }
  return output;
}

/** A reviewed finite series rather than automatically creating endless deadlines. */
export function repeatAssignmentDates(first:string,frequency:"daily"|"weekly"|"fortnightly"|"monthly",count:number){
  if(!validAssignmentDate(first)||!Number.isInteger(count)||count<1||count>24)return [];
  const original=dayAt(first);
  return Array.from({length:count},(_,i)=>{
    const date=new Date(original);
    if(frequency==="monthly"){date.setDate(1);date.setMonth(original.getMonth()+i);const last=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();date.setDate(Math.min(original.getDate(),last));}
    else date.setDate(original.getDate()+i*(frequency==="daily"?1:frequency==="weekly"?7:14));
    return dateKey(date);
  }).filter(validAssignmentDate);
}
