import { parseConfidence, type Ratings } from "./topicReadiness";
import { dateKey, dayAt, type PlannerEntry } from "./studyPlanner";

export const examPrep = [
  ["topics","Check the topics and paper format"],
  ["practice","Sit a timed practice paper"],
  ["mistakes","Review mistakes and weak topics"],
  ["kit","Check your start time, venue and equipment"],
] as const;
export type SchoolExamDetails = { venue?:string; seat?:string; arrival?:string };
export type Exam = { school?:SchoolExamDetails; id:string; title:string; date:string; time?:string; subjectPath?:string; done:string[]; detailsEdited?:boolean };
export type BoardExam = { id:string; title:string; date:string; session:"AM"|"PM"; subjectPath:string; codes:string[]; source:string; optional?:boolean; publishedStart?:string; publishedEnd?:string; publishedEndApprox?:boolean; sourcePage?:number; sessionLabel?:string };
export type Runway = { manual:Exam[]; overrides:Exam[]; hidden:string[]; selected:string[]; auto:boolean; confidence:Ratings };
export const emptyRunway:Runway = {manual:[],overrides:[],hidden:[],selected:[],auto:true,confidence:{}};
const timePattern=/^([01]\d|2[0-3]):[0-5]\d$/;
const subjectPattern=/^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
const idPattern=/^[a-zA-Z0-9-]{1,120}$/;
export function validExamDate(date:string) {
  return /^20\d{2}-\d{2}-\d{2}$/.test(date) && Number.isFinite(+dayAt(date)) && dateKey(dayAt(date))===date;
}
function cleanSchool(value: unknown): SchoolExamDetails | undefined {
  if (!value || typeof value!=="object") return;
  const v=value as Partial<SchoolExamDetails>;
  const trim=(v:unknown,size:number)=>typeof v==="string"?v.trim().slice(0,size)||undefined:undefined;
  const venue=trim(v.venue,80),seat=trim(v.seat,24);
  const arrival=typeof v.arrival==="string"&&timePattern.test(v.arrival)?v.arrival:undefined;
  if(venue||seat||arrival)return {venue,seat,arrival};
}
export function cleanExam(value: unknown): Exam | undefined {
  if(!value || typeof value!=="object") return;
  const v=value as Partial<Exam>;
  if(typeof v.id!=="string" || !idPattern.test(v.id) || typeof v.title!=="string" || !v.title.trim() || v.title.length>100 ||
     typeof v.date!=="string" || !validExamDate(v.date) || (v.time && !timePattern.test(v.time))) return;
  const school=cleanSchool(v.school);
  return {...(school?{school}:{}),id:v.id,title:v.title.trim(),date:v.date,time:v.time||undefined,subjectPath:typeof v.subjectPath==="string"&&subjectPattern.test(v.subjectPath)?v.subjectPath:undefined,
    detailsEdited:v.detailsEdited===true,done:examPrep.flatMap(([key])=>Array.isArray(v.done)&&v.done.includes(key)?[key]:[])};
}
export function parseRunway(raw:string|null):Runway {
  try{
    const v=JSON.parse(raw??"null");
    if(!v || typeof v!=="object") return emptyRunway;
    const exams=(list:unknown)=>Array.isArray(list)?list.slice(0,250).flatMap(x=>{const exam=cleanExam(x);return exam?[exam]:[]}):[];
    const ids=(list:unknown)=>Array.isArray(list)?list.slice(0,400).filter((s:unknown)=>typeof s==="string"&&idPattern.test(s)):[];
    return {manual:exams(v.manual),overrides:exams(v.overrides),hidden:ids(v.hidden),selected:ids(v.selected),auto:v.auto!==false,confidence:parseConfidence(v.confidence)};
  }catch{return emptyRunway;}
}
export function nominalBoardTime(exam:BoardExam) {
  return exam.publishedStart ?? (exam.session==="AM"?"09:00":"13:30");
}
export function mergeRunway(state:Runway, rows:readonly BoardExam[], savedPaths:readonly string[]) {
  const paths=new Set(savedPaths), hidden=new Set(state.hidden), selected=new Set(state.selected), overrides=new Map(state.overrides.map(x=>[x.id,x]));
  const manual=state.manual.map(exam=>({exam,official:undefined as BoardExam|undefined}));
  const automatic=state.auto?rows.filter(row=>paths.has(row.subjectPath)&&!hidden.has(row.id)&&(!row.optional||selected.has(row.id))).map(row=>{
    const edit=overrides.get(row.id);
    return {exam:edit?.detailsEdited?edit:{id:row.id,title:row.title,date:row.date,subjectPath:row.subjectPath,done:edit?.done??[],...(edit?.school?{school:edit.school}:{})},official:row};
  }):[];
  return [...manual,...automatic].sort((a,b)=>(a.exam.date+(a.exam.time??(a.official?nominalBoardTime(a.official):""))).localeCompare(b.exam.date+(b.exam.time??(b.official?nominalBoardTime(b.official):""))) || a.exam.title.localeCompare(b.exam.title));
}
export type RunwayEntry = ReturnType<typeof mergeRunway>[number];
export function runwayOrigin({exam,official}:RunwayEntry) {
  return !official ? "manual" : exam.detailsEdited ? "adjusted" : "board";
}
export function personalTimingChanged(exam:Exam, official:BoardExam | undefined) {
  if (!official) return true;
  return exam.title!==official.title || exam.date!==official.date || Boolean(exam.time);
}
export function restoreBoardExam(state:Runway,id:string):Runway {
  const overrides=state.overrides.flatMap(exam=>exam.id!==id?[exam]:(exam.done.length||exam.school)?[{
    ...exam,detailsEdited:false,
  }]:[]);
  return {...state,overrides,hidden:state.hidden.filter(value=>value!==id)};
}

function dayNumber(iso:string){return Date.parse(iso+"T12:00:00Z") / 86_400_000;}
export function examDaysLeft(date:string,today:string){return dayNumber(date)-dayNumber(today);}
export function finalWeek(exam:Exam,today:string,time="17:00", priorityTopic?:string) {
  if(!validExamDate(exam.date)||!validExamDate(today)||!timePattern.test(time))return [];
  const last=dayAt(exam.date);
  const tasks=[[7,priorityTopic?`Review ${priorityTopic}`:"Check the paper format and write down your priorities",25],[5,priorityTopic?`Try timed questions on ${priorityTopic}`:"Try timed past-paper questions",45],[3,"Mark your work and retry mistakes",30],[1,"Do light recall and check your exam kit",20]] as const;
  return tasks.flatMap(([days,task,duration]):Omit<PlannerEntry,"id">[]=>{
    const date=dateKey(new Date(last.getFullYear(),last.getMonth(),last.getDate()-days));
    return date<today?[]:[{date,time,duration,title:`${task} · ${exam.title}`.slice(0,100),subjectKey:exam.subjectPath}];
  });
}
