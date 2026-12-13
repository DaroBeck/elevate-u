"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Download, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import { useCallback, useId, useState, useSyncExternalStore, type FormEvent } from "react";
import { calendarDays, dateKey, dayAt, googleCalendarUrl, parsePlanner, studyCalendarFile, type PlannerEntry, type PlannerSubject } from "@/lib/studyPlanner";

const changed="elevateu:study-planner";
const storageKey=(id:string)=>"elevateu:study-planner:v1:"+id;
const empty:PlannerEntry[]=[];
function subscribe(listener:()=>void) {
  window.addEventListener("storage",listener);
  window.addEventListener(changed,listener);
  return () => {window.removeEventListener("storage",listener);window.removeEventListener(changed,listener);};
}
const cache=new Map<string,{raw:string;entries:PlannerEntry[]}>();
function snapshot(key:string) {
  let raw:string;
  try {raw=localStorage.getItem(key)||"[]";} catch {return empty;}
  const existing=cache.get(key);
  if(existing?.raw===raw) return existing.entries;
  const entries=parsePlanner(raw);
  cache.set(key,{raw,entries});
  return entries;
}
export function usePlannerEntries(userId:string) {
  const key=storageKey(userId);
  const read=useCallback(()=>snapshot(key),[key]);
  return useSyncExternalStore(subscribe,read,()=>empty);
}
const frame="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]";
const control="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)]";
const primary="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-semibold text-white hover:bg-accent/90";
const input="block w-full min-w-0 rounded-xl border border-[var(--surface-border-strong)] bg-[var(--surface)] px-3 py-2 text-base text-foreground";
function format(value:string, opts:Intl.DateTimeFormatOptions) {
  return dayAt(value).toLocaleDateString("en-GB",opts);
}
function download(entries:PlannerEntry[],subjects:PlannerSubject[],name:string) {
  const blob = new Blob([studyCalendarFile(entries,subjects)], {type:"text/calendar;charset=utf-8"});
  const href=URL.createObjectURL(blob);
  const anchor=document.createElement("a");
  anchor.href=href;
  anchor.download=name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(()=>URL.revokeObjectURL(href),1000);
}
export function StudyPlanner({userId,subjects=[],initialDay,todayIso}:{userId:string;subjects?:PlannerSubject[];initialDay?:string;todayIso?:string}) {
  const entries=usePlannerEntries(userId);
  const [selected,setSelected]=useState(()=>initialDay ?? todayIso ?? dateKey(new Date()));
  const [month,setMonth]=useState(()=>selected.slice(0,7));
  const [view,setView]=useState<"month"|"agenda">("month");
  const [draft,setDraft]=useState<PlannerEntry|null>(null);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [remove,setRemove]=useState<string|null>(null);
  const heading=useId();
  const formId=useId();
  const today=todayIso ?? dateKey(new Date());
  const monthName=format(month+"-01",{month:"long",year:"numeric"});
  const dateName=format(selected,{weekday:"long",day:"numeric",month:"long"});
  const visible=entries.filter(e=>view==="month"?e.date===selected:e.date.startsWith(month));
  function newSession() {
    setDraft({id:crypto.randomUUID(),title:"",date:selected,time:"16:00",duration:45});
    setError("");
    setRemove(null);
  }
  function moveMonth(increment:number) {
    const first=dayAt(month+"-01");
    const chosen=dateKey(new Date(first.getFullYear(),first.getMonth()+increment,1));
    setMonth(chosen.slice(0,7));
    setSelected(chosen);
  }
  function update(patch:Partial<PlannerEntry>) {
    setDraft(value=>value?{...value,...patch}:value);
  }
  function persist(next:PlannerEntry[],message:string) {
    try {
      localStorage.setItem(storageKey(userId),JSON.stringify(next));
      window.dispatchEvent(new Event(changed));
      setNotice(message);
      setError("");
      return true;
    } catch {
      setError("Couldn’t save to this browser. Check that browser storage is allowed.");
      return false;
    }
  }
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!draft)return;
    const [valid]=parsePlanner(JSON.stringify([{...draft,title:draft.title.trim()}]));
    if(!valid) {setError("Enter a session name, valid date and time, and a duration from 5 to 480 minutes.");return;}
    if(persist([...snapshot(storageKey(userId)).filter(e=>e.id!==valid.id),valid],"Study session saved.")) {
      setSelected(valid.date);
      setMonth(valid.date.slice(0,7));
      setDraft(null);
    }
  }
  return <section aria-labelledby={heading} className="space-y-4">
    <div className={frame+" flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"}>
      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-secondary"><CalendarDays size={14} aria-hidden /> Study plan</p>
        <h2 id={heading} className="mt-1 text-xl font-bold text-foreground">Make time for what matters</h2>
        <p className="mt-1 text-sm text-secondary">Schedule study sessions and add them to your own calendar.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {entries.length>0 && <button type="button" onClick={()=>download(entries,subjects,"elevateu-study-plan.ics")} className={control}><Download size={15} aria-hidden /> Export plan (.ics)</button>}
        <button type="button" onClick={newSession} className={primary}><Plus size={16} aria-hidden /> New session</button>
      </div>
      <p className="basis-full text-xs text-secondary">Saved in this browser. Google Calendar links and .ics files for Apple Calendar make copies, not a live sync.</p>
    </div>
    <p className="sr-only" role="status">{notice}</p>
    {error&&!draft&&<p role="alert" className="text-sm text-red-400">{error}</p>}
    {draft && <form onSubmit={save} className={frame+" space-y-3 p-4 sm:p-5"} aria-labelledby={formId}>
      <div className="flex items-center justify-between">
        <h3 id={formId} className="font-semibold">{entries.some(e=>e.id===draft.id)?"Edit session":"New study session"}</h3>
        <button type="button" className={control} onClick={()=>{setDraft(null);setError("");}} aria-label="Close session editor"><X size={15} aria-hidden /></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-medium">Session name<input autoFocus required maxLength={100} className={input} value={draft.title} placeholder="e.g. Biology: cell structure" onChange={e=>update({title:e.target.value})} /></label>
        <label className="space-y-1 text-sm font-medium">Subject<select className={input} value={draft.subjectKey??""} onChange={e=>update({subjectKey:e.target.value||undefined})}>
          <option value="">No subject</option>
          {draft.subjectKey&&!subjects.some(s=>s.key===draft.subjectKey)&&<option value={draft.subjectKey}>Previously saved subject</option>}
          {subjects.map(s=><option value={s.key} key={s.key}>{s.label}</option>)}
        </select></label>
        <label className="space-y-1 text-sm font-medium">Date<input type="date" required className={input} value={draft.date} onChange={e=>update({date:e.target.value})} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0 space-y-1 text-sm font-medium">Start time<input type="time" required className={input} value={draft.time} onChange={e=>update({time:e.target.value})} /></label>
          <label className="min-w-0 space-y-1 text-sm font-medium">Minutes<input type="number" min={5} max={480} required className={input} value={draft.duration||""} onChange={e=>update({duration:e.target.valueAsNumber||0})} /></label>
        </div>
      </div>
      {error&&<p role="alert" className="text-sm text-red-400">{error}</p>}
      <button type="submit" className={primary}>Save session</button>
    </form>}
    <div className={"grid gap-4 "+(view==="month"?"xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]":"")}>
      <div className={frame+" min-w-0 p-3 sm:p-4"}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 aria-live="polite" className="text-base font-bold">{monthName}</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <button className={control} type="button" aria-label="Previous month" onClick={()=>moveMonth(-1)}><ChevronLeft size={15} aria-hidden /></button>
            <button className={control} type="button" onClick={()=>{setSelected(today);setMonth(today.slice(0,7));}}>Today</button>
            <button className={control} type="button" aria-label="Next month" onClick={()=>moveMonth(1)}><ChevronRight size={15} aria-hidden /></button>
          </div>
          <div aria-label="Planner view" className="flex flex-wrap gap-1.5">
            <button className={control+(view==="month"?" text-accent!":"")} aria-pressed={view==="month"} type="button" onClick={()=>setView("month")}>Month</button>
            <button className={control+(view==="agenda"?" text-accent!":"")} aria-pressed={view==="agenda"} type="button" onClick={()=>setView("agenda")}>Agenda</button>
          </div>
        </div>
        {view==="month" && <>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-secondary">{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=><span key={d}>{d}</span>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {calendarDays(month).map(date=>{
              const count=entries.filter(e=>e.date===date).length;
              const active=date===selected;
              const current=date.startsWith(month);
              return <button key={date} type="button" aria-label={format(date,{weekday:"long",day:"numeric",month:"long",year:"numeric"})+(count?", "+count+(count===1?" session":" sessions"):"")} aria-pressed={active} aria-current={date===today?"date":undefined} onClick={()=>{setSelected(date);if(!current)setMonth(date.slice(0,7));}} className={"flex min-h-10 min-w-0 flex-col items-center justify-center rounded-lg border px-0.5 text-xs sm:min-h-14 sm:text-sm "+(active?"border-accent bg-accent/15 font-bold text-foreground":current?"border-[var(--surface-border)] text-foreground hover:bg-[var(--surface-strong)]":"border-transparent text-secondary opacity-65 hover:opacity-100")}>
                {Number(date.slice(-2))}{count>0&&<span className="mt-0.5 rounded-full bg-accent/20 px-1 text-[10px] font-semibold text-foreground">{count}</span>}
              </button>;
            })}
          </div>
        </>}
      </div>
      <div className={frame+" min-w-0 p-4"}>
        <h3 aria-live="polite" className="font-bold">{view==="month"?dateName:monthName+" agenda"}</h3>
        {visible.length===0 ? <div className="mt-4 space-y-2 rounded-xl border border-dashed border-[var(--surface-border-strong)] p-4 text-sm text-secondary">
          <p>No sessions planned {view==="month"?"for this day":"this month"}.</p><button type="button" onClick={newSession} className="min-h-9 font-semibold text-accent hover:underline">Add a session</button>
        </div> : <ul className="mt-3 space-y-2">
          {visible.map(entry=>{
            const subject=subjects.find(s=>s.key===entry.subjectKey)?.label;
            return <li key={entry.id} className="space-y-2 rounded-xl border border-[var(--surface-border)] p-3">
              <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="break-words font-semibold">{entry.title}</h4>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-secondary"><Clock3 size={13} aria-hidden />{view==="agenda"&&format(entry.date,{day:"numeric",month:"short"})+" · "}{entry.time} · {entry.duration} min{subject&&" · "+subject}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button className={control} type="button" aria-label={"Edit "+entry.title} onClick={()=>{setDraft(entry);setError("");setRemove(null);}}><Pencil size={14} aria-hidden /></button>
                  <button className={control} type="button" aria-label={"Delete "+entry.title} onClick={()=>setRemove(entry.id)}><Trash2 size={14} aria-hidden /></button>
                </div>
              </div>
              {remove===entry.id ? <div className="flex flex-wrap items-center gap-2"><p className="basis-full text-sm">Delete this study session?</p><button className={control} type="button" onClick={()=>{if(persist(snapshot(storageKey(userId)).filter(e=>e.id!==entry.id),"Study session deleted.")){setRemove(null);if(draft?.id===entry.id)setDraft(null);}}}>Delete session</button><button className={control} type="button" onClick={()=>setRemove(null)}>Keep session</button></div> :
                <div className="flex flex-wrap gap-2"><a className={control} target="_blank" rel="noopener noreferrer" href={googleCalendarUrl(entry,subject)}>Google Calendar <ExternalLink size={12} aria-hidden /></a><button className={control} type="button" onClick={()=>download([entry],subjects,"elevateu-study-session.ics")}>Apple / .ics <Download size={13} aria-hidden /></button></div>}
            </li>;
          })}
        </ul>}
      </div>
    </div>
  </section>;
}
