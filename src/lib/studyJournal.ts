import type { HubActivity } from "./hubActivity";
import { parsePlanResource } from "./planResourceLinks";
import { parseNotebookHref, type PlannerEntry } from "./studyPlanner";

export type JournalActivityRef = { id:string; title:string; endedAt:number; seconds:number; kind:"focus"|"paper"; subjectPath?:string; subject?:string };
export type JournalPlanRef = { id:string; title:string; date:string; completedOn?:string; subjectPath?:string; sourceHref?:string; resourceKind?:PlannerEntry["resourceKind"] };
export type JournalAssignmentRef = { id:string; title:string; subjectPath?:string };
export type StudyJournalEntry = { id:string; createdAt:number; updatedAt:number; accomplishment:string; difficulty:string; nextStep:string; subjectPath?:string; topic?:string; activity?:JournalActivityRef; plan?:JournalPlanRef; assignment?:JournalAssignmentRef };
export type JournalDraft={accomplishment:string;difficulty:string;nextStep:string;subjectPath?:string;topic?:string;activityId?:string;planId?:string;assignmentId?:string};
export const EMPTY_JOURNAL:StudyJournalEntry[]=[];
const obj=(value:unknown):value is Record<string,unknown>=>Boolean(value)&&typeof value==="object"&&!Array.isArray(value);
const text=(value:unknown,max:number)=>typeof value==="string"?value.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g," ").trim().slice(0,max):"";
const timestamp=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value)&&value>0&&value<8.64e15;
const id=(value:unknown):value is string=>typeof value==="string"&&value.length>0&&value.length<=300&&!/[\u0000-\u001f\u007f]/.test(value);
const path=(value:unknown):value is string=>typeof value==="string"&&value.length<=210&&/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(value);
const date=(value:unknown):value is string=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(+new Date(value+"T00:00:00Z"))&&new Date(value+"T00:00:00Z").toISOString().slice(0,10)===value;
export const journalStorageKey=(owner:string)=>"elevateu:study-journal:v1:"+encodeURIComponent(owner);
export function journalSessionOptions(rows:readonly HubActivity[],now:number):JournalActivityRef[]{
  return [...new Map(rows.flatMap(row=>{
    const detail=row.kind==="focus"?row.details:row.kind==="paper"?row.paperDetails:undefined;
    if((row.kind!=="focus"&&row.kind!=="paper")||!id(row.id)||!timestamp(row.endedAt)||row.endedAt>now||!Number.isInteger(row.seconds)||row.seconds<1||row.seconds>108_000)return [];
    const ref:JournalActivityRef={id:row.id,title:text(detail?.activity,120)||(row.kind==="paper"?"Past paper":"Focus session"),endedAt:row.endedAt,seconds:row.seconds,kind:row.kind,subjectPath:path(detail?.subjectKey)?detail.subjectKey:undefined,subject:text(detail?.subject,90)||undefined};
    return [[ref.id,ref] as const];
  })).values()].sort((a,b)=>b.endedAt-a.endedAt);
}
function cleanPlan(value:unknown):JournalPlanRef|undefined{
  if(!obj(value)||!id(value.id)||!date(value.date)||!text(value.title,100))return;
  const subjectPath=path(value.subjectPath)?value.subjectPath:undefined, title=text(value.title,100);
  const resource=parsePlanResource({kind:value.resourceKind,label:title,href:value.sourceHref},subjectPath);
  const notebook=resource?undefined:parseNotebookHref(value.sourceHref);
  return {id:value.id,title,date:value.date,completedOn:date(value.completedOn)?value.completedOn:undefined,subjectPath,...(resource?{sourceHref:resource.href,resourceKind:resource.kind}:notebook?{sourceHref:notebook}:{})};
}
export function journalPlanOptions(entries:readonly PlannerEntry[]):JournalPlanRef[]{
  return entries.flatMap(row=>{
    if(row.status==="skipped")return [];
    const ref=cleanPlan({...row,subjectPath:row.subjectKey});return ref?[ref]:[];
  }).sort((a,b)=>b.date.localeCompare(a.date));
}
function cleanActivity(value:unknown):JournalActivityRef|undefined{
  if(!obj(value)||!id(value.id)||!timestamp(value.endedAt)||!Number.isInteger(value.seconds)||Number(value.seconds)<1||Number(value.seconds)>108_000||(value.kind!=="focus"&&value.kind!=="paper")||!text(value.title,120))return;
  return {id:value.id,title:text(value.title,120),endedAt:value.endedAt,seconds:Number(value.seconds),kind:value.kind,subjectPath:path(value.subjectPath)?value.subjectPath:undefined,subject:text(value.subject,90)||undefined};
}
function cleanAssignment(value:unknown):JournalAssignmentRef|undefined{
  if(!obj(value)||!id(value.id)||!text(value.title,160))return;
  return {id:value.id,title:text(value.title,160),subjectPath:path(value.subjectPath)?value.subjectPath:undefined};
}
export function parseStudyJournal(raw:string|null):StudyJournalEntry[]{
  if(!raw||raw.length>3_000_000)return EMPTY_JOURNAL;
  try {
    const rows:unknown=JSON.parse(raw);if(!Array.isArray(rows))return EMPTY_JOURNAL;
    const output=new Map<string,StudyJournalEntry>();
    for(const value of rows.slice(0,1000)){
      if(!obj(value)||!id(value.id)||!timestamp(value.createdAt)||!timestamp(value.updatedAt)||value.updatedAt<value.createdAt)continue;
      const accomplishment=text(value.accomplishment,2000),difficulty=text(value.difficulty,2000),nextStep=text(value.nextStep,1000);
      if(!accomplishment&&!difficulty&&!nextStep)continue;
      output.set(value.id,{id:value.id,createdAt:value.createdAt,updatedAt:value.updatedAt,accomplishment,difficulty,nextStep,topic:text(value.topic,150)||undefined,subjectPath:path(value.subjectPath)?value.subjectPath:undefined,activity:cleanActivity(value.activity),plan:cleanPlan(value.plan),assignment:cleanAssignment(value.assignment)});
    }
    return [...output.values()].sort((a,b)=>b.createdAt-a.createdAt);
  }catch{return EMPTY_JOURNAL;}
}
export function saveJournalEntry(existing:readonly StudyJournalEntry[],draft:JournalDraft,context:{activities:readonly JournalActivityRef[];plans:readonly JournalPlanRef[];assignments:readonly JournalAssignmentRef[]},entryId:string,now:number):StudyJournalEntry[]|undefined {
  if(!id(entryId)||!timestamp(now))return;
  const previous=existing.find(row=>row.id===entryId);
  if(!previous&&existing.length>=1000)return;
  const accomplishment=text(draft.accomplishment,2000),difficulty=text(draft.difficulty,2000),nextStep=text(draft.nextStep,1000);
  if(!accomplishment&&!difficulty&&!nextStep)return;
  // Never attach a guessed or foreign session, plan or assignment. Retain a
  // previously validated snapshot if its bounded activity log has aged away.
  const activity=draft.activityId?(context.activities.find(row=>row.id===draft.activityId)??(previous?.activity?.id===draft.activityId?previous.activity:undefined)):undefined;
  const plan=draft.planId?(context.plans.find(row=>row.id===draft.planId)??(previous?.plan?.id===draft.planId?previous.plan:undefined)):undefined;
  const assignment=draft.assignmentId?(context.assignments.find(row=>row.id===draft.assignmentId)??(previous?.assignment?.id===draft.assignmentId?previous.assignment:undefined)):undefined;
  if((draft.activityId&&!activity)||(draft.planId&&!plan)||(draft.assignmentId&&!assignment))return;
  if(activity&&existing.some(row=>row.id!==entryId&&row.activity?.id===activity.id))return;
  const linkedSubjects=new Set([activity?.subjectPath,plan?.subjectPath,assignment?.subjectPath].filter(Boolean));
  if(linkedSubjects.size>1)return;
  const subjectPath=activity?.subjectPath??plan?.subjectPath??assignment?.subjectPath??(path(draft.subjectPath)?draft.subjectPath:undefined);
  const row:StudyJournalEntry={id:entryId,createdAt:previous?.createdAt??now,updatedAt:Math.max(now,previous?.updatedAt??0),accomplishment,difficulty,nextStep,subjectPath,topic:text(draft.topic,150)||undefined,activity,plan,assignment};
  return [row,...existing.filter(item=>item.id!==entryId)].sort((a,b)=>b.createdAt-a.createdAt);
}
export function journalSearch(entries:readonly StudyJournalEntry[],query:string,subjectPath:string,subjectNames:Readonly<Record<string,string>>={}){
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter(row=>{
    if(subjectPath&&(subjectPath==="none"?Boolean(row.subjectPath):row.subjectPath!==subjectPath))return false;
    const corpus=[row.accomplishment,row.difficulty,row.nextStep,row.topic,row.subjectPath&&subjectNames[row.subjectPath],row.activity?.title,row.activity?.subject,row.plan?.title,row.assignment?.title].join(" ").toLowerCase();
    return terms.every(term=>corpus.includes(term));
  });
}
