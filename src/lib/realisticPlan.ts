import type { mergeRunway } from "./examRunway";
export type PlanExam = ReturnType<typeof mergeRunway>[number];
import { slotsOverlap } from "./revisionGuide";
import { dateKey, dayAt, type PlannerEntry, type PlannerSubject } from "./studyPlanner";

export type Window = { start: string; end: string; enabled: boolean };
export type Availability = { school: Window; weekend: Window };
export const defaultAvailability: Availability = {
  school: { start: "17:00", end: "19:00", enabled: true },
  weekend: { start: "10:00", end: "12:00", enabled: true },
};
export type PreviewAdjustment = "shorter"|"protect"|"retry"|"starter"|"specific";
export type Suggestion = Omit<PlannerEntry,"id"> & { reason:string };
export const validTime = (s:string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const minutes = (s:string) => Number(s.slice(0,2))*60+Number(s.slice(3));
const clock = (n:number) => [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,"0")).join(":");
export function allowedSlot(slot: Pick<PlannerEntry,"date"|"time"|"duration">, availability:Availability, exams: readonly PlanExam[], existing:readonly PlannerEntry[], now:number) {
  const weekday = dayAt(slot.date).getDay();
  const window = weekday===0 || weekday===6 ? availability.weekend : availability.school;
  // Runway supplies starts, not necessarily durations: protect the whole exam day.
  return window.enabled && slot.time>=window.start && minutes(slot.time)+slot.duration<=minutes(window.end)
    && +new Date(slot.date+"T"+slot.time)>now && !exams.some(x=>x.exam.date===slot.date)
    && !existing.some(e=>e.status!=="skipped"&&slotsOverlap({...slot,title:"Revision"},e));
}
export function realisticPlan({subjects,existing,exams,now,availability,duration,limit,before,adjustment,exclude=[],keep=[],blocked=[]}:{
  subjects:readonly PlannerSubject[]; existing:readonly PlannerEntry[]; exams:readonly PlanExam[]; now:number;
  availability:Availability;duration:number;limit:number;before?:string;adjustment?:PreviewAdjustment;
  exclude?:readonly string[];keep?:readonly Suggestion[];blocked?:readonly PlannerEntry[];
}):Suggestion[] {
  const start=new Date(now), today=dateKey(start), occupied=[...existing,...blocked];
  const counts=new Map(subjects.map(s=>[s.key,existing.filter(e=>e.subjectKey===s.key&&e.status!=="skipped"&&e.date>=today&&e.date<=dateKey(new Date(start.getFullYear(),start.getMonth(),start.getDate()+6))).length+keep.filter(e=>e.subjectKey===s.key).length]));
  const upcoming=exams.filter(x=>x.official&&!x.exam.detailsEdited&&x.exam.subjectPath&&x.exam.date>=today)
    .sort((a,b)=>a.exam.date.localeCompare(b.exam.date));
  const out: Suggestion[]=[];
  const lastWorked=adjustment==="retry"||adjustment==="protect" ? existing.filter(e=>e.status==="done"&&e.date<=today)
    .sort((a,b)=>(b.completedOn??b.date).localeCompare(a.completedOn??a.date))[0]?.time : undefined;
  const oneSlot=adjustment==="shorter"||adjustment==="starter"||adjustment==="protect";
  for(let i=0;i<7&&out.length<Math.min(limit,oneSlot?1:3);i++){
    const date=dateKey(new Date(start.getFullYear(),start.getMonth(),start.getDate()+i));
    if(before&&date>=before)break;
    if(keep.some(row=>row.date===date))continue;
    const day=dayAt(date).getDay(), window=day===0||day===6?availability.weekend:availability.school;
    const times=Array.from({length:Math.max(0,Math.ceil((minutes(window.end)-minutes(window.start))/15))},(_,i)=>minutes(window.start)+15*i);
    if(lastWorked&&validTime(lastWorked)&&lastWorked>=window.start&&lastWorked<window.end&&out.length===0)times.unshift(minutes(lastWorked));
    for(const t of times){
      const time=clock(t), size=oneSlot?Math.min(15,duration):duration;
      const slot={date,time,duration:size};
      if(exclude.includes(date+time)||!allowedSlot(slot,availability,exams,occupied,now))continue;
      const nextFor=(key:string)=>upcoming.find(x=>x.exam.subjectPath===key&&x.exam.date>date);
      const subject=[...subjects].sort((a,b)=>{
        const aa=nextFor(a.key)?.exam.date??"9999", bb=nextFor(b.key)?.exam.date??"9999";
        const near=(d:string)=>d<dateKey(new Date(start.getFullYear(),start.getMonth(),start.getDate()+22));
        return Number(near(bb))-Number(near(aa)) || (counts.get(a.key)??0)-(counts.get(b.key)??0) || aa.localeCompare(bb);
      })[0];
      if(!subject)break;
      const paper=nextFor(subject.key);
      const title=adjustment==="retry"&&!out.length?`${subject.label}: retry a tricky question`:adjustment==="specific"&&!out.length?`${subject.label}: pick one question before you start`:`${subject.label} revision`;
      const reason=paper?`Verified exam: ${paper.exam.title} on ${dayAt(paper.exam.date).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}.`:
        "Keeps your active subjects in rotation. No verified upcoming paper used for this suggestion.";
      out.push({...slot,title:title.slice(0,100),subjectKey:subject.key,reason});
      counts.set(subject.key,(counts.get(subject.key)??0)+1);
      break;
    }
  }
  return out;
}
