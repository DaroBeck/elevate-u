import { asMinutes, atMinute, calendarViews, moveDay, type CalendarBlock, type CalendarView } from "./plannerCalendar";
import { dayAt, dateKey, type PlannerEntry } from "./studyPlanner";
import type { Availability } from "./realisticPlan";

export type CalendarStatus = "all"|"open"|"done"|"skipped";
export type StudyCalendarPreferences = { view:CalendarView; compact:boolean; weekdays:boolean; startHour:number; exams:boolean; usual:boolean };
export const calendarDefaults:StudyCalendarPreferences = {view:"week",compact:false,weekdays:false,startHour:6,exams:true,usual:true};
export function parseCalendarPreferences(raw:string|null):StudyCalendarPreferences {
  try {
    const v=JSON.parse(raw??"null");
    if(!v || typeof v!=="object")return calendarDefaults;
    return {
      view:typeof v.view==="string"&&Object.hasOwn(calendarViews,v.view)?v.view:calendarDefaults.view,
      compact:v.compact===true, weekdays:v.weekdays===true,
      startHour:Number.isInteger(v.startHour)&&v.startHour>=0&&v.startHour<=20?v.startHour:calendarDefaults.startHour,
      exams:v.exams!==false, usual:v.usual!==false,
    };
  } catch {return calendarDefaults;}
}
export const validCalendarDate=(value:string)=>/^20\d{2}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(+dayAt(value))&&dateKey(dayAt(value))===value;
export function matchesCalendarStatus(item:PlannerEntry, status:CalendarStatus) {
  return status==="all"||status==="open"&&item.status!=="done"&&item.status!=="skipped"||item.status===status;
}
function searchText(value:string){return value.toLowerCase().normalize("NFKD").replace(/\p{Diacritic}/gu,"").replace(/[^\p{L}\p{N}]+/gu," ");}
export function calendarSearch<T extends {date:string;time?:string;title:string;detail?:string}>(items:readonly T[],query:string,today:string,limit=40) {
  const terms=searchText(query).trim().split(/\s+/).filter(Boolean);
  const compare=(a:T,b:T)=> (a.date+(a.time??"")).localeCompare(b.date+(b.time??""));
  return items.filter(item=>{
    if(!terms.length)return item.date>=today;
    const text=searchText([item.title,item.detail,item.date,item.time].filter(Boolean).join(" "));
    return terms.every(term=>text.includes(term));
  }).sort((a,b)=>a.date<today&&b.date<today?compare(b,a):Number(a.date<today)-Number(b.date<today)||compare(a,b)).slice(0,limit);
}
export type FreeSlot={date:string;time:string;duration:number;preferred:boolean};
type Window={date:string;time:string;duration:number};
export function calendarClash(slot:Window, occupied:readonly CalendarBlock[]) {
  const start=+new Date(slot.date+"T"+slot.time);
  const end=start+slot.duration*60_000;
  return occupied.find(e=>{
    const from=+new Date(e.date+"T"+e.time);
    return start<from+e.duration*60_000&&from<end;
  });
}

export function findOpenStudySlots({from,duration,now,availability,busy,free,examDays}:{
  from:string;duration:number;now:number;availability:Availability;busy:readonly CalendarBlock[];free:readonly Window[];examDays:readonly string[];
}):FreeSlot[] {
  if(!validCalendarDate(from)||!Number.isInteger(duration)||duration<5||duration>480)return [];
  const today=dateKey(new Date(now)),out:FreeSlot[]=[];
  const initial=from<today?today:from;
  for(let i=0;i<7;i++){
    const date=moveDay(initial,i); if(examDays.includes(date))continue;
    const day=dayAt(date).getDay();
    const window=day===0||day===6?availability.weekend:availability.school;
    const possible=free.filter(e=>e.date===date).map(e=>({start:asMinutes(e.time),end:asMinutes(e.time)+e.duration,preferred:true}));
    if(window.enabled)possible.push({start:asMinutes(window.start),end:asMinutes(window.end),preferred:false});
    for(const span of possible){
      // Try a single useful choice per window instead of filling the list with
      // overlapping 5-minute variants of the same option.
      for(let point=span.start;point+duration<=Math.min(1440,span.end);point+=5){
        const time=atMinute(point);
        const clock=new Date(date+"T"+time);
        if(+clock<=now||clock.getHours()*60+clock.getMinutes()!==point)continue;
        const slot={date,time,duration,preferred:span.preferred};
        if(calendarClash(slot,busy)||out.some(other=>other.date===date&&Math.abs(asMinutes(other.time)-point)<duration))continue;
        out.push(slot);
        break;
      }
    }
  }
  return out.sort((a,b)=>Number(b.preferred)-Number(a.preferred)||(a.date+a.time).localeCompare(b.date+b.time)).slice(0,4);
}
