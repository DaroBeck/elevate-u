"use client";

import Link from "next/link";
import {ArrowRight,CalendarDays} from "lucide-react";
import {useCallback,useMemo,useState,useSyncExternalStore} from "react";
import {DocumentLink} from "@/components/shared/DocumentLink";
import data from "@/lib/examRunway2027.json";
import { officialTimetableLink, timetableVerification, publishedSessionLabel } from "@/lib/examTimetableSources";
import {examRouteHref,examRoutePaperCodes,meiCodes,type ExamRoutes} from "@/lib/myExamRoute";
import {useExamRoutes} from "@/lib/myExamRouteBrowser";
import {emptyRunway,examDaysLeft,parseRunway,type BoardExam,type Runway} from "@/lib/examRunway";
import {officialExamEntries} from "@/lib/officialExamSchedule";
import {dayAt} from "@/lib/studyPlanner";
import type {StudySubject} from "@/lib/studyWorkspace";
import {ExamCalendar,type ExamCalendarEvent} from "./ExamCalendar";

const changed="elevateu:runway-changed";
const key=(id:string)=>"elevateu:exam-runway:v1:"+id;
const rows=data.exams as BoardExam[];
const cache=new Map<string,{raw:string|null;value:Runway}>();
const card="hub-card p-4 sm:p-5";
function subscribe(fn:()=>void) {
  window.addEventListener("storage",fn);window.addEventListener(changed,fn);
  return ()=>{window.removeEventListener("storage",fn);window.removeEventListener(changed,fn);};
}
function read(userId:string) {
  try{
    const raw=localStorage.getItem(key(userId)),previous=cache.get(userId);
    if(previous&&previous.raw===raw)return previous.value;
    const value=parseRunway(raw);cache.set(userId,{raw,value});return value;
  }catch{return emptyRunway;}
}
function useRunway(userId:string) {
  const snapshot=useCallback(()=>read(userId),[userId]);
  return useSyncExternalStore(subscribe,snapshot,()=>emptyRunway);
}
function matching(state:Runway,subjects:readonly StudySubject[],preferences:ExamRoutes) {
  return officialExamEntries(state,rows,preferences,subjects.map(s=>s.path));
}
function chooseOptional(userId:string,id:string,checked:boolean) {
  try{
    const previous=read(userId);
    // Do not erase any existing browser data when updating paper choices.
    const raw=JSON.parse(localStorage.getItem(key(userId))??"null");
    const fields=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{};
    const selected=new Set(previous.selected);
    if(checked)selected.add(id);else selected.delete(id);
    localStorage.setItem(key(userId),JSON.stringify({...fields,selected:[...selected]}));
    window.dispatchEvent(new Event(changed));
    return true;
  }catch{return false;}
}
const fullDate=(date:string)=>new Intl.DateTimeFormat("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).formatToParts(dayAt(date)).map(part=>part.type==="literal"?part.value.replaceAll(",",""):part.value).join("");
const countdown=(days:number)=>days===0?"Today":days===1?"Tomorrow":`In ${days} days`;
export function useQuickRunway(userId:string,subjects:readonly StudySubject[]) {
  const state=useRunway(userId);
  const preferences=useExamRoutes(userId);
  const runway=useMemo(()=>matching(state,subjects,preferences),[state,subjects,preferences]);
  return {runway,confidence:state.confidence};
}
export function RunwayTeaser({userId,subjects,today}:{userId:string;subjects:readonly StudySubject[];today:string}) {
  const {runway}=useQuickRunway(userId,subjects);
  const next=runway.find(r=>r.exam.date>=today);
  return <Link className="hub-shortcut" href="/hub?view=exams">
    <CalendarDays className="size-5 shrink-0 text-accent" aria-hidden="true"/>
    <span className="min-w-0 flex-1">
      <strong className="block text-sm">Exam timetable</strong>
      <span className="mt-0.5 block break-words text-xs text-secondary">{next?`${countdown(examDaysLeft(next.exam.date,today))} · ${next.exam.title}`:"See official exam dates in a week or month view."}</span>
    </span>
    <ArrowRight className="size-4 shrink-0" aria-hidden="true"/>
  </Link>;
}
export function ExamRunway({userId,subjects,today,calendarExport}:{
  userId:string; subjects:readonly StudySubject[]; today:string; calendarExport?:React.ReactNode;
}) {
  const state=useRunway(userId);
  const preferences=useExamRoutes(userId);
  const [message,setMessage]=useState("");
  const byPath=new Map(subjects.map(s=>[s.path,s]));
  const exams=useMemo(()=>matching(state,subjects,preferences).map(({official})=>official),[state,subjects,preferences]);
  const upcoming=exams.filter(e=>e.date>=today),earlier=exams.filter(e=>e.date<today);
  const available=rows.filter(e=>e.date>=today&&byPath.has(e.subjectPath));
  const routedPaths=subjects.filter(s=>Object.hasOwn(meiCodes,s.path)&&examRoutePaperCodes(s.path,preferences[s.path]));
  const optional=available.filter(e=>e.optional&&!routedPaths.some(s=>s.path===e.subjectPath));
  const choices=subjects.map(subject=>({subject,exams:optional.filter(e=>e.subjectPath===subject.path)})).filter(group=>group.exams.length>0);
  const unmatched=subjects.filter(s=>!available.some(e=>e.subjectPath===s.path));
  const events:ExamCalendarEvent[]=useMemo(()=>exams.map(e=>({
    id:e.id,title:e.title,date:e.date,source:officialTimetableLink(e),href:e.subjectPath,
  })),[exams]);
  function examCard(exam:BoardExam) {
    const subject=byPath.get(exam.subjectPath);
    const source=officialTimetableLink(exam), verification=timetableVerification(exam.source);
    return <li key={exam.id} className={card+" flex flex-wrap items-center justify-between gap-3"}>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-accent">{subject?.level} · {subject?.board}</p>
        <h4 className="mt-1 break-words text-base font-bold">{exam.title}</h4>
        <time dateTime={exam.date} className="mt-1 block text-sm text-secondary">{fullDate(exam.date)}</time>
        <p className="text-xs text-secondary">{publishedSessionLabel(exam)}</p>
        {verification&&<p className="mt-1 text-xs text-secondary">Source checked <time dateTime={verification.verifiedOn}>{fullDate(verification.verifiedOn)}</time> · {verification.revision}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-x-3">
        {source&&<DocumentLink className="hub-link min-h-11" href={source}>Official timetable{exam.sourcePage ? ` · page ${exam.sourcePage}` : ""}</DocumentLink>}
        <Link className="hub-link min-h-11" href={exam.subjectPath}>Resources <ArrowRight className="size-4" aria-hidden="true"/></Link>
      </div>
    </li>;
  }
  return <div className="space-y-4">
    <header className="hub-hero">
      <h2 className="text-2xl font-extrabold sm:text-3xl">Exam timetable</h2>
      <p className="mt-2 text-sm text-secondary">Published exam board dates for the subjects on your desk. Confirm your entry and exact start time with your school or exam centre.</p>
      {!subjects.length&&<Link className="hub-link mt-2 min-h-11" href="/hub?view=subjects">Add your subjects <ArrowRight className="size-4" aria-hidden="true"/></Link>}
    </header>
    {(choices.length>0||routedPaths.length>0)&&<details className={card+" py-2!"}>
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">Exam options</summary>
      {routedPaths.length>0&&<div className="mb-2 flex flex-wrap gap-x-3 text-sm">
        <span>Using your saved exam routes:</span>
        {routedPaths.map(s=><Link key={s.path} href={examRouteHref(s.path)} className="text-accent underline">{s.name}</Link>)}
      </div>}
      {choices.length>0&&<p className="mb-2 text-sm text-secondary">Choose the optional papers you take. Compulsory papers already appear on your timetable.</p>}
      {choices.map(({subject,exams})=><fieldset key={subject.path} className="mb-2 min-w-0 border-t border-[var(--surface-border)]">
        <legend className="py-2 text-sm font-semibold">{subject.name} · {subject.board}</legend>
        <div className="grid gap-1 sm:grid-cols-2">{exams.map(exam=><label key={exam.id} className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 shrink-0 accent-accent" checked={state.selected.includes(exam.id)}
            onChange={e=>setMessage(chooseOptional(userId,exam.id,e.target.checked)?"":"Couldn’t save this option in this browser.")}/>
          <span>{exam.title.split(" · ").at(-1)} <span className="text-xs text-secondary">· {exam.codes.join(" / ")} · {fullDate(exam.date)}</span></span>
        </label>)}</div>
      </fieldset>)}
      <p role="status" className="text-sm text-secondary">{message}</p>
    </details>}
    <ExamCalendar events={events} today={today}/>
    <section aria-labelledby="official-exams-upcoming">
      <h3 id="official-exams-upcoming" className="mb-2 font-bold">Upcoming exams <span className="text-sm font-normal text-secondary">· {upcoming.length}</span></h3>
      {upcoming.length ? <ul className="grid gap-2">{upcoming.map(examCard)}</ul> :
        <p className={card+" text-sm text-secondary"}>{subjects.length?"No verified upcoming dates for your selected courses.":"Save your subjects to see the board dates here."}</p>}
    </section>
    {earlier.length>0&&<details><summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">Past exams · {earlier.length}</summary><ul className="grid gap-2">{earlier.map(examCard)}</ul></details>}
    {unmatched.length>0&&<details className={card+" py-2!"}><summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">{unmatched.length} {unmatched.length===1?"course has":"courses have"} no verified upcoming dates</summary><ul className="mb-2 grid gap-2 text-sm">{unmatched.map(s=><li key={s.path}><Link className="text-accent underline" href={s.path}>{s.name} · {s.level} · {s.board}</Link></li>)}</ul></details>}
    {calendarExport}
  </div>;
}
