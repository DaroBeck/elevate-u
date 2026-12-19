import {calendarDays, dateKey, dayAt, type PlannerEntry} from "./studyPlanner";
export type CalendarView = "day" | "three" | "week" | "month" | "agenda";
export const calendarViews: Record<CalendarView,string> = {day:"Day",three:"3 days",week:"Week",month:"Month",agenda:"Schedule"};
export {plannerColors, type PlannerColor} from "./plannerColors";
import {plannerColors} from "./plannerColors";
export const atMinute = (n: number) => [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,"0")).join(":");
export const asMinutes = (s: string) => Number(s.slice(0,2))*60 + Number(s.slice(3));
export function moveDay(iso:string, increment:number) {const date=dayAt(iso);date.setDate(date.getDate()+increment);return dateKey(date);}
export function monday(iso:string) {return moveDay(iso,-((dayAt(iso).getDay()+6)%7));}
export const seriesDays = (from:string,count:number) => Array.from({length:count},(_,i)=>moveDay(from,i));
export function displayDays(view:CalendarView,date:string) {
  if(view==="month")return calendarDays(date.slice(0,7));
  if(view==="agenda"){const t=dayAt(date);return seriesDays(date.slice(0,7)+"-01",new Date(t.getFullYear(),t.getMonth()+1,0).getDate());}
  return seriesDays(view==="week"?monday(date):date,view==="week"?7:view==="three"?3:1);
}
export function moveCalendar(view:CalendarView,iso:string,n:number) {
  if(view!=="month"&&view!=="agenda")return moveDay(iso,n*(view==="week"?7:view==="three"?3:1));
  const date=dayAt(iso);
  const first=new Date(date.getFullYear(),date.getMonth()+n,1,12);
  first.setDate(Math.min(date.getDate(),new Date(first.getFullYear(),first.getMonth()+1,0).getDate()));
  return dateKey(first);
}
export function subjectCalendarColor(key:string) {
  let seed=0;
  for(const char of key)seed=(seed*31+char.charCodeAt(0))>>>0;
  return plannerColors[seed%plannerColors.length];
}
export type CalendarBlock = {id:string;date:string;time:string;duration:number;title:string};
const overlap=(a:CalendarBlock,b:CalendarBlock) => a.date===b.date && asMinutes(a.time)<asMinutes(b.time)+b.duration && asMinutes(b.time)<asMinutes(a.time)+a.duration;

export function copyWeekPlan(sourceDate:string,targetDate:string,existing:readonly PlannerEntry[],blocked:readonly CalendarBlock[]=[],examDays:readonly string[]=[]) {
  const source=monday(sourceDate), target=monday(targetDate);
  const dates=seriesDays(source,7);
  const sourceEntries=existing.filter(entry=>dates.includes(entry.date)&&entry.status!=="skipped"&&entry.reviewStage===undefined);
  const copied:PlannerEntry[]=[];
  let conflicts=0;
  if(source===target)return {copied,conflicts:sourceEntries.length};
  for(const e of sourceEntries){
    const entry:PlannerEntry={
      id:e.id, title:e.title,date:moveDay(target,dates.indexOf(e.date)),time:e.time,duration:e.duration,
      subjectKey:e.subjectKey,color:e.color,sourceHref:e.sourceHref,resourceKind:e.resourceKind,noReview:e.noReview,
    };
    if(asMinutes(entry.time)+entry.duration>1440||examDays.includes(entry.date)||[...existing.filter(x=>x.status!=="skipped"),...blocked,...copied].some(x=>overlap(entry,x))){conflicts++;continue;}
    copied.push(entry);
  }
  return {copied,conflicts};
}

export function layoutCalendarBlocks<T extends CalendarBlock>(items:readonly T[]) {
  const groups: {entry:T;lane:number}[][]=[];
  let lastEnd=-1, lanes:number[]=[];
  for(const e of [...items].sort((a,b)=>a.time.localeCompare(b.time)||b.duration-a.duration||a.id.localeCompare(b.id))){
    const start=asMinutes(e.time),end=start+e.duration;
    if(start>=lastEnd){groups.push([]);lanes=[];lastEnd=-1;}
    let lane=lanes.findIndex(end=>end<=start);
    if(lane<0)lane=lanes.length;
    lanes[lane]=end;lastEnd=Math.max(lastEnd,end);
    groups.at(-1)!.push({entry:e,lane});
  }
  return groups.flatMap(group=>group.map(x=>({...x,columns:Math.max(...group.map(y=>y.lane))+1})));
}
