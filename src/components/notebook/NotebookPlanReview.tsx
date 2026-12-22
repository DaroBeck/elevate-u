"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { addPrepSessions } from "@/components/hub/StudyPlanner";
import { addStudyInboxTask } from "@/lib/studyInboxStorage";
import { notebookReviewSlot, notebookReviewTask, notebookReviewTitle } from "@/lib/notebookPlanReview";
import { isNotebookId } from "@/lib/notebookContext";

const field="min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary px-2 text-base";
const button="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent hover:border-accent";
export function NotebookPlanReview({scope,noteId}:{scope:string;noteId:string}) {
  const [title,setTitle]=useState(notebookReviewTitle);
  const [date,setDate]=useState("");
  const [time,setTime]=useState("");
  const [minutes,setMinutes]=useState("25");
  const [calendar,setCalendar]=useState(false);
  const [result,setResult]=useState<{message:string;href?:string}>();
  if(!isNotebookId(noteId))return null;
  function addToInbox() {
    const checked=notebookReviewTask(noteId,title,minutes);
    if(!checked.ok){setResult(checked);return;}
    const added=addStudyInboxTask(scope,checked.task);
    setResult(added.ok?{message:"Added to your Study Inbox.",href:"/hub?view=plan"}:added);
  }
  function schedule(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!calendar)return;
    const now=Date.now();
    const checked=notebookReviewSlot(noteId,title,minutes,date,time,now);
    if(!checked.ok){setResult(checked);return;}
    const added=addPrepSessions(scope,[checked.draft],now);
    setResult(added===1 ? {message:"Added to your Study Plan.",href:"/hub?view=plan&day="+date}
      : {message:added===0?"This overlaps a study session, Usual Week block or linked calendar event. Choose another slot.":"Couldn’t save to this browser. Your plan hasn’t changed."});
  }
  return <details className="w-full rounded-xl border border-[var(--surface-border)] p-3">
    <summary className="min-h-11 content-center cursor-pointer text-sm font-semibold">Plan a review</summary>
    <p className="mb-2 text-xs text-secondary">Only the task name and a link to this page are added. The note’s content stays in My Notebook.</p>
    <form className="space-y-3" onSubmit={schedule}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-2">
        <label className="text-sm">Task name <input className={field} maxLength={100} autoComplete="off" required value={title} onChange={e=>setTitle(e.target.value)}/></label>
        <label className="text-sm">Minutes <input className={field} type="number" min={5} max={480} step={1} required value={minutes} onChange={e=>setMinutes(e.target.value)}/></label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={addToInbox}>Add to Study Inbox</button>
        <button type="button" aria-expanded={calendar} className={button} onClick={()=>{setCalendar(!calendar);setResult(undefined);}}>Put on calendar</button>
      </div>
      {calendar&&<div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2">
        <label className="text-sm">Day <input type="date" required className={field} value={date} onChange={e=>setDate(e.target.value)}/></label>
        <label className="text-sm">Time <input type="time" required className={field} value={time} onChange={e=>setTime(e.target.value)}/></label>
        <button type="submit" className={button+" self-end"}>Schedule review</button>
      </div>}
      {result&&<p role="status" className="text-sm text-secondary">{result.message}{result.href&&<> <Link className="font-semibold text-accent underline" href={result.href}>Open Study Plan</Link></>}</p>}
    </form>
  </details>;
}
