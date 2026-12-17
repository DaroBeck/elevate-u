"use client";

import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { buildCoursePlan, coursePlanIdPattern, coursePlanRequestKey, parseCoursePlanRequest, type CoursePlanRequest, type CoursePlanSuggestion } from "@/lib/coursePlan";
import { dateKey, dayAt, type PlannerEntry } from "@/lib/studyPlanner";
import type { PlanExam } from "@/lib/realisticPlan";
import { busyWeekSlots } from "@/lib/hubWeek";
import { readPlanPreferences } from "./PlanPreferences";

const eventName="elevateu:course-plan-request";
function subscribe(fn:()=>void) {
  window.addEventListener(eventName,fn);
  return ()=>window.removeEventListener(eventName,fn);
}

export function useCoursePlanRequest(id?:string) {
  const read=useCallback(()=>{
    if(!id||!coursePlanIdPattern.test(id))return null;
    try{return sessionStorage.getItem(coursePlanRequestKey(id));}catch{return null;}
  },[id]);
  const raw=useSyncExternalStore(subscribe,read,()=>null);
  return parseCoursePlanRequest(raw);
}

const frame="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5";
const control="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent";
const primary=control+" bg-accent text-white";
const selectStyle="min-h-11 rounded-xl border border-[var(--surface-border-strong)] bg-primary px-3";

export function CoursePlanPreview({request,userId,entries,runway,busy,pausedPaths,accept}:{
  request:CoursePlanRequest; userId:string; entries:readonly PlannerEntry[];
  runway:readonly PlanExam[]; busy:boolean; pausedPaths:readonly string[];
  accept:(chosen:readonly CoursePlanSuggestion[],duration:number,limit:number)=>boolean;
}) {
  const [duration,setDuration]=useState(25);
  const [limit,setLimit]=useState(3);
  const [draft,setDraft]=useState<CoursePlanSuggestion[]|null>(null);
  const [notice,setNotice]=useState("");
  const [rejected,setRejected]=useState<string[]>([]);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    if(window.location.hash!=="#course-plan-draft")return;
    heading.current?.focus();
  },[]);
  const paused=pausedPaths.includes(request.course.path);
  const length=busy?Math.min(duration,15):duration;
  function makeDraft(event:FormEvent) {
    event.preventDefault();
    const now=Date.now(), prefs=readPlanPreferences(userId);
    const suggestions=buildCoursePlan({request,existing:entries,exams:runway,now,availability:prefs.availability,busy,pausedPaths,duration,limit,adjustment:prefs.adjustment});
    setDraft(suggestions);
    setRejected([]);
    setNotice(suggestions.length?"Review these sessions. Nothing has been added yet.":paused?
      "This subject is paused. Unpause it in My Subjects before planning more study.":
      busy&&busyWeekSlots(entries,dateKey(new Date(now))).remaining===0?
        "You’ve already planned two sessions this week. Busy week keeps those and adds nothing.":
        "There are no unscheduled topics that fit your available slots in the next seven days.");
  }
  function move(row:CoursePlanSuggestion) {
    const now=Date.now(), prefs=readPlanPreferences(userId);
    const keep=draft?.filter(other=>other!==row)??[];
    const exclude=[...rejected,row.date+row.time];
    const [replacement]=buildCoursePlan({request,existing:entries,exams:runway,now,availability:prefs.availability,busy,pausedPaths,duration,limit,adjustment:prefs.adjustment,exclude,keep,only:row.planKey});
    if(!replacement){setNotice("There’s no other free slot for that session. Its original time is unchanged.");return;}
    setRejected(exclude);
    setDraft([...keep,replacement].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)));
    setNotice("Moved in preview. Nothing has been added to your plan.");
  }
  function add(rows:readonly CoursePlanSuggestion[]){
    if(!accept(rows,duration,limit)){
      setNotice("Couldn’t add those sessions. Your schedule or settings may have changed. Make a new preview.");
      setDraft(null);
      return;
    }
    setDraft(draft?.filter(row=>!rows.includes(row))??[]);
    setNotice(rows.length===1?"Added to your study plan.":`Added ${rows.length} sessions to your study plan.`);
  }
  return <section id="course-plan-draft" className={frame+" scroll-mt-24 space-y-3"} aria-labelledby="course-plan-draft-title">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 id="course-plan-draft-title" ref={heading} tabIndex={-1} className="flex items-center gap-2 text-base font-bold"><CalendarPlus className="size-4 text-accent" aria-hidden/> Add to My Plan</h3>
        <p className="mt-1 break-words text-sm font-semibold">{request.title}</p>
        <p className="mt-0.5 text-xs text-secondary">{request.course.name} · {request.course.board}</p>
      </div>
      <Link className="hub-link" href={request.course.path+"/full-course"}>Back to course</Link>
    </div>
    <p className="text-sm text-secondary">Get up to three short sessions based on your planner, the selected topics and the exams in Exam Runway. Edit your free times under “Build my revision week”.</p>
    {paused ? <p className="text-sm text-secondary">This subject is paused this week. <Link className="hub-link" href="/hub?view=subjects">Open My Subjects</Link></p> :
      <form onSubmit={makeDraft} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-medium">Session length
          <select className={selectStyle} value={length} disabled={busy} onChange={event=>{setDuration(Number(event.target.value));setDraft(null);setNotice("");}}>
            {[15,25,45].map(n=><option key={n} value={n}>{n} min</option>)}
          </select>
        </label>
        {!busy && <label className="grid gap-1 text-sm font-medium">Sessions
          <select className={selectStyle} value={limit} onChange={event=>{setLimit(Number(event.target.value));setDraft(null);setNotice("");}}>
            {[2,3].map(n=><option key={n} value={n}>{n}</option>)}
          </select>
        </label>}
        <button className={primary} type="submit">Preview sessions</button>
      </form>}
    {notice && <p role="status" className="text-sm text-secondary">{notice}</p>}
    {!!draft?.length && <>
      <ul aria-label="Course session preview" className="divide-y divide-[var(--surface-border)]">
        {draft.map(row=><li key={row.planKey} className="space-y-1.5 py-3 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-1.5">
            <strong className="min-w-0 break-words">{row.title}</strong>
            <span className="text-xs text-secondary">{dayAt(row.date).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})} · {row.time} · {row.duration} min</span>
          </div>
          <p className="text-xs text-secondary">{row.reason}</p>
          <div className="flex flex-wrap gap-2">
            <button className={control} type="button" onClick={()=>add([row])}>Accept</button>
            <button className={control} type="button" onClick={()=>move(row)}>Move preview</button>
            <button className={control} type="button" onClick={()=>{setDraft(draft.filter(other=>other!==row));setNotice("Skipped this suggestion. No session was saved.");}}>Skip</button>
          </div>
        </li>)}
      </ul>
      <button className={primary} type="button" onClick={()=>add(draft)}>Add remaining sessions</button>
    </>}
  </section>;
}
