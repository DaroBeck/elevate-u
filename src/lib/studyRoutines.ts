import type { PlannerEntry } from "./studyPlanner";

export type RoutinePattern = { kind:"every-days"; interval:number } | { kind:"weekly"; interval:number; weekdays:number[] };
export type StudyRoutine = { id:string; title:string; subjectPath?:string; minutes:number; time:string; startDate:string; pattern:RoutinePattern; paused:boolean };
export type RoutineCompletion = { routineId:string; date:string; at:number };
export type StudyRoutinesState = { routines:StudyRoutine[]; weeklyRest:number[]; restDates:string[]; completions:RoutineCompletion[] };
export const EMPTY_STUDY_ROUTINES:StudyRoutinesState={routines:[],weeklyRest:[],restDates:[],completions:[]};
const dayMs=86_400_000;
const isObject=(value:unknown):value is Record<string,unknown>=>Boolean(value)&&typeof value==="object"&&!Array.isArray(value);
const isId=(value:unknown):value is string=>typeof value==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(value);
const isPath=(value:unknown):value is string=>typeof value==="string"&&value.length<=210&&/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(value);
const words=(value:unknown,max:number)=>typeof value==="string"?value.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,max):"";
export function validRoutineDate(value:unknown):value is string {
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+"T00:00:00Z");return Number.isFinite(+date)&&date.toISOString().slice(0,10)===value;
}
export function routineDate(now:number|Date=new Date()) {
  const d=new Date(now);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}
const utcDate=(date:string)=>new Date(date+"T00:00:00Z");
export function moveRoutineDate(date:string,delta:number){
  return new Date(+utcDate(date)+delta*dayMs).toISOString().slice(0,10);
}
export const routineWeekday=(date:string)=> (utcDate(date).getUTCDay()+6)%7;
export const routineWeekStart=(date:string)=>moveRoutineDate(date,-routineWeekday(date));
export const routineWeekDates=(date:string)=>Array.from({length:7},(_,i)=>moveRoutineDate(routineWeekStart(date),i));
export const routineWeekdays=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"] as const;
function weekdays(value:unknown){return Array.isArray(value)?[...new Set(value.filter((row):row is number=>Number.isInteger(row)&&row>=0&&row<=6))].sort((a,b)=>a-b):[];}
export function cleanRoutine(value:unknown):StudyRoutine|undefined {
  if(!isObject(value)||!isId(value.id)||!validRoutineDate(value.startDate)||typeof value.time!=="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(value.time)||!Number.isInteger(value.minutes)||Number(value.minutes)<5||Number(value.minutes)>180||!isObject(value.pattern))return;
  const title=words(value.title,100), interval=Number(value.pattern.interval);
  if(!title||!Number.isInteger(interval)||interval<1||interval>28)return;
  let pattern:RoutinePattern;
  if(value.pattern.kind==="every-days") pattern={kind:"every-days",interval};
  else if(value.pattern.kind==="weekly"){
    const days=weekdays(value.pattern.weekdays);if(!days.length||interval>8)return;
    pattern={kind:"weekly",interval,weekdays:days};
  }else return;
  const subjectPath=isPath(value.subjectPath)?value.subjectPath:undefined;
  return {id:value.id,title,subjectPath,minutes:Number(value.minutes),time:value.time,startDate:value.startDate,pattern,paused:value.paused===true};
}
export function parseStudyRoutines(raw:string|null):StudyRoutinesState {
  if(!raw||raw.length>2_000_000)return EMPTY_STUDY_ROUTINES;
  try {
    const value:unknown=JSON.parse(raw);if(!isObject(value))return EMPTY_STUDY_ROUTINES;
    const routines=[...new Map((Array.isArray(value.routines)?value.routines.slice(0,100).flatMap(row=>{const routine=cleanRoutine(row);return routine?[[routine.id,routine] as const]:[];}):[])).values()];
    const ids=new Set(routines.map(row=>row.id));
    const restDates=Array.isArray(value.restDates)?[...new Set(value.restDates.filter(validRoutineDate))].slice(0,1000):[];
    const completions=new Map<string,RoutineCompletion>();
    for(const entry of Array.isArray(value.completions)?value.completions.slice(0,15_000):[]){
      if(!isObject(entry)||!isId(entry.routineId)||!ids.has(entry.routineId)||!validRoutineDate(entry.date)||typeof entry.at!=="number"||!Number.isFinite(entry.at)||entry.at<=0)continue;
      const row={routineId:entry.routineId,date:entry.date,at:entry.at};completions.set(row.routineId+":"+row.date,row);
    }
    return {routines,weeklyRest:weekdays(value.weeklyRest),restDates,completions:[...completions.values()]};
  }catch{return EMPTY_STUDY_ROUTINES;}
}
export const routineStorageKey=(owner:string)=>"elevateu:study-routines:v1:"+encodeURIComponent(owner);
export const routinePlanKey=(id:string,date:string)=>"routine:"+id+":"+date;
export function routineOccurs(routine:StudyRoutine,date:string){
  if(!validRoutineDate(date)||date<routine.startDate)return false;
  if(routine.pattern.kind==="every-days")return ((+utcDate(date)-+utcDate(routine.startDate))/dayMs)%routine.pattern.interval===0;
  const weeks=(+utcDate(routineWeekStart(date)) - +utcDate(routineWeekStart(routine.startDate)))/(7*dayMs);
  return routine.pattern.weekdays.includes(routineWeekday(date))&&weeks%routine.pattern.interval===0;
}
export function routineIsRest(state:StudyRoutinesState,date:string){return state.weeklyRest.includes(routineWeekday(date))||state.restDates.includes(date);}
export type RoutineOccurrence = {state:"rest"|"off"|"paused"|"scheduled"|"done"|"self-reported"|"upcoming"|"due"|"missed"; entry?:PlannerEntry; completedOn?:string};
export function routineOccurrence(state:StudyRoutinesState,routine:StudyRoutine,date:string,today:string,entries:readonly PlannerEntry[]):RoutineOccurrence{
  const key=routinePlanKey(routine.id,date),matched=entries.filter(row=>row.planKey===key&&row.status!=="skipped");
  const done=matched.find(row=>row.status==="done"&&row.completedOn&&row.completedOn<=today);
  if(done)return {state:"done",entry:done,completedOn:done.completedOn};
  if(state.completions.some(row=>row.routineId===routine.id&&row.date===date)&&date<=today)return {state:"self-reported"};
  if(!routineOccurs(routine,date))return{state:"off"};
  if(routineIsRest(state,date))return{state:"rest"};
  if(routine.paused)return{state:"paused"};
  const entry=matched.find(row=>row.status!=="done");
  return entry?{state:"scheduled",entry}:date>today?{state:"upcoming"}:date===today?{state:"due"}:{state:"missed"};
}
export function routineDrafts(state:StudyRoutinesState,routine:StudyRoutine,dates:readonly string[],entries:readonly PlannerEntry[],now:number,examDates:readonly string[]=[]):Omit<PlannerEntry,"id">[]{
  const today=routineDate(now),drafts:Omit<PlannerEntry,"id">[]=[];
  for(const date of [...new Set(dates)].sort()){
    if(!validRoutineDate(date)||date<today||examDates.includes(date))continue;
    const occurrence=routineOccurrence(state,routine,date,today,entries);
    if(!["due","upcoming"].includes(occurrence.state)||entries.some(row=>row.planKey===routinePlanKey(routine.id,date)&&row.status!=="skipped"))continue;
    if(+new Date(date+"T"+routine.time)<=now)continue;
    // Routine repetition itself is the review schedule; don't auto-create another review.
    drafts.push({title:routine.title,date,time:routine.time,duration:routine.minutes,subjectKey:routine.subjectPath,noReview:true,planKey:routinePlanKey(routine.id,date)});
  }
  return drafts;
}
export function markRoutineSelf(state:StudyRoutinesState,id:string,date:string,now:number,entries:readonly PlannerEntry[]):StudyRoutinesState|undefined{
  const routine=state.routines.find(row=>row.id===id),today=routineDate(now);
  if(!routine||!validRoutineDate(date)||date>today||state.completions.length>=15_000)return;
  const occurrence=routineOccurrence(state,routine,date,today,entries);
  if(!["due","missed","scheduled"].includes(occurrence.state))return;
  // This is a private self-report, NOT an activity receipt or plan completion.
  return {...state,completions:[...state.completions,{routineId:id,date,at:now}]};
}
export function routinePatternLabel(pattern:RoutinePattern){
  if(pattern.kind==="every-days")return pattern.interval===1?"Every day":"Every "+pattern.interval+" days";
  return (pattern.interval===1?"Every week":"Every "+pattern.interval+" weeks")+" · "+pattern.weekdays.map(day=>routineWeekdays[day]).join(", ");
}
