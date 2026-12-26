"use client";

import { CircleCheck, Droplets, Pause, Play, SkipForward, Square, Timer } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { durationFor, finishFocus, initialClock, parseFocusClock, pauseFocus, resumeFocus, skipRest, sprintMinutes, startFocus, timeLeft, type FocusClock } from "@/lib/focusClock";
import { cleanFocusDetails, focusTasks } from "@/lib/focusDetails";
import { formatStudyTime, weeklyFocusBreakdown } from "@/lib/hubActivity";
import type { StudySubject } from "@/lib/studyWorkspace";
import { useStudy } from "@/components/study/studyStorage";
import { saveHubActivity, useHubActivity } from "./hubActivityStorage";
import { readPlannedStudy } from "./plannedStudyStorage";
import {getTimer} from "@/components/studyTimer/studyTimerStore";

const storageKey=(id:string)=>"elevateu:focus:v2:"+id;
const legacyKey=(id:string)=>"elevateu:focus:v1:"+id;
const event="elevateu:focus-clock";
const cache=new Map<string,{raw:string|null;legacy:string|null;clock:FocusClock}>();
const fallback=new Map<string,FocusClock>();
function subscribe(callback:()=>void) {
  const onStorage=(e:StorageEvent)=>{if(!e.key||e.key.startsWith("elevateu:focus:")||e.key.startsWith("elevateu:focus-dock:"))callback();};
  window.addEventListener("storage",onStorage);
  window.addEventListener(event,callback);
  return ()=>{window.removeEventListener("storage",onStorage);window.removeEventListener(event,callback);};
}
function read(id:string) {
  const memory=fallback.get(id);
  if(memory)return memory;
  try {
    const raw=localStorage.getItem(storageKey(id)), legacy=raw?null:localStorage.getItem(legacyKey(id));
    const previous=cache.get(id);
    if(previous?.raw===raw&&previous.legacy===legacy)return previous.clock;
    const clock=parseFocusClock(raw,legacy);
    cache.set(id,{raw,legacy,clock});return clock;
  }catch{return initialClock;}
}
function write(id:string, clock:FocusClock) {
  try {
    localStorage.setItem(storageKey(id),JSON.stringify(clock));
    fallback.delete(id);
  }catch{fallback.set(id,clock);}
  window.dispatchEvent(new Event(event));
}

export function quickFocus(userId:string,minutes:10|25|45,start=false) {
  const saved=read(userId);
  if(readPlannedStudy(userId)) return "busy";
  if(saved.run && (saved.run.deadline===null || timeLeft(saved.run,Date.now())>0)) return "busy";
  if(!start)return "ready";
  if(getTimer(userId).session)return "busy";
  const now=Date.now();
  const expired=finishFocus(saved,now);
  if(expired.activity&&!saveHubActivity(expired.activity,userId))return "unavailable";
  try {
    const next=startFocus({...expired.state,mode:"sprint",sprint:minutes},"focus:"+crypto.randomUUID(),now);
    localStorage.setItem(storageKey(userId),JSON.stringify(next));
    fallback.delete(userId);
    window.dispatchEvent(new Event(event));
    return "started";
  } catch {return "unavailable";}
}

/** True while a run from the older focus timer is still going on this browser. */
export function useLegacyFocusRun(userId: string) {
  const snapshot=useCallback(()=>read(userId),[userId]);
  const clock=useSyncExternalStore(subscribe,snapshot,()=>initialClock);
  return Boolean(clock.run);
}

export function FocusTimer({ userId, compact = false, savedSubjects }: { userId: string; compact?: boolean; savedSubjects?: readonly StudySubject[] }) {
  const snapshot=useCallback(()=>read(userId),[userId]);
  const clock=useSyncExternalStore(subscribe,snapshot,()=>initialClock);
  const [now,setNow]=useState(0);
  const [note,setNote]=useState("");
  const [watered,setWatered]=useState("");
  const [subject,setSubject]=useState("");
  const [customSubject,setCustomSubject]=useState("");
  const [task,setTask]=useState("");
  const [customTask,setCustomTask]=useState("");
  const {subjects:localSubjects}=useStudy();
  const subjects=savedSubjects??localSubjects;
  const selected=subjects.find(item=>item.path===subject);
  const details=cleanFocusDetails({
    subject:subject==="custom"?customSubject:selected?[selected.name,selected.level,selected.board].filter(Boolean).join(" · "):"",
    subjectKey:selected?.path,
    activity:task==="Other"?customTask:task,
  });
  const [dismissed,setDismissed]=useState<{userId:string; runId:string}>();
  const prefKey = "elevateu:focus-dock:v1:" + userId;
  const compactSnapshot = useCallback(() => {
    if (!compact) return null;
    try { return localStorage.getItem(prefKey); } catch { return null; }
  }, [compact, prefKey]);
  const savedDismissedRun = useSyncExternalStore(subscribe, compactSnapshot, () => null);
  const run=clock.run;
  const finish=useCallback((id:string,at:number)=>{
    const current=read(userId);
    if(!current.run||current.run.id!==id)return;
    const result=finishFocus(current,at);
    const saved=!result.activity||saveHubActivity(result.activity,userId);
    write(userId,result.state);
    setWatered(saved && result.activity && timeLeft(current.run,at)===0 ? id : "");
    setNote(saved?result.note:"This browser couldn’t save the focus time.");
  },[userId]);
  useEffect(()=>{
    if(!run||run.deadline===null)return;
    const update=()=>{
      const stamp=Date.now();
      setNow(stamp);
      const current=read(userId).run;
      if(current?.id===run.id && current.deadline!==null && current.deadline<=stamp)finish(run.id,stamp);
    };
    const frame=requestAnimationFrame(update);
    const interval=window.setInterval(update,250);
    window.addEventListener("focus",update);
    document.addEventListener("visibilitychange",update);
    return ()=>{cancelAnimationFrame(frame);clearInterval(interval);window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",update);};
  },[userId,run,finish]);
  function change(edit:(s:FocusClock)=>FocusClock){
    const current=read(userId);
    const next=edit(current);
    if(next!==current){write(userId,next);setNote("");setWatered("");}
  }
  function startOrResume() {
    if(!read(userId).run && getTimer(userId).session){setNote("Finish the current study timer before starting another.");return;}
    if(!read(userId).run && readPlannedStudy(userId)){setNote("Use the planned study controls to finish or discard your current session first.");return;}
    const t=Date.now();
    setNow(t);
    change(state=>state.run?resumeFocus(state,t):startFocus(state,"focus:"+crypto.randomUUID(),t,details));
  }
  function pause() {
    const t=Date.now(),current=read(userId);
    if(!current.run)return;
    if(timeLeft(current.run,t)===0){finish(current.run.id,t);return;}
    setNow(t);
    change(s=>pauseFocus(s,t));
  }
  const isPomodoro=clock.mode==="pomodoro";
  const resting=isPomodoro&&clock.phase!=="focus";
  const active=Boolean(run&&run.deadline!==null);
  const label=resting?(clock.phase==="long"?"Long break":"Short break"):"Focus";
  const ms=run?timeLeft(run,now):durationFor(clock);
  const total=run?.durationMs??durationFor(clock);
  const seconds=Math.ceil(ms/1000);
  const timerDisplay=`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
  const runDescription=run?.details ? [run.details.subject,run.details.activity].filter(Boolean).join(" · ") : "";
  const completion=note && watered ? <Watered key={watered} /> : null;
  if (compact) {
    if (!run && !note) return null;
    const collapsed = !!run && (dismissed?.userId === userId ? dismissed.runId === run.id : savedDismissedRun === run.id);
    function toggleDock() {
      const runId = run?.id;
      if (!runId) { setNote(""); return; }
      const next = collapsed ? "" : runId;
      setDismissed({ userId, runId: next });
      try { localStorage.setItem(prefKey, next); } catch { /* This tab still remembers the display choice. */ }
      window.dispatchEvent(new Event(event));
    }
    return <section aria-label="Focus timer across the Hub" className="sticky top-[7.25rem] z-20 mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-[var(--surface-border)] bg-primary-light p-1.5 shadow-sm">
      {!collapsed && <div id="focus-dock-controls" className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 px-1">
        <span className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold"><Timer className="size-4 shrink-0 text-accent" aria-hidden="true"/>{label}{run?.deadline===null ? " · Paused" : ""}</span>
        {run ? <>
          <span role="timer" aria-label={label + " time remaining"} className="font-bold tabular-nums">{timerDisplay}</span>
          <button type="button" className="hub-soft min-h-11" onClick={active ? pause : startOrResume}>{active ? "Pause" : "Resume"}</button>
          <Link href="/hub#focus-sprint" className="hub-link min-h-11 px-1">Full timer</Link>
          {runDescription&&<span className="w-full break-words pb-1 text-xs text-secondary">{runDescription}</span>}
        </> : <span role="status" className="flex items-center gap-1.5 text-xs text-secondary">{completion}{note}</span>}
      </div>}
      <button type="button" aria-expanded={run ? !collapsed : undefined} aria-controls={run && !collapsed ? "focus-dock-controls" : undefined}
        className="hub-soft min-h-11" onClick={toggleDock}>{run ? collapsed ? "Show focus timer" : "Hide timer" : "Dismiss"}</button>
    </section>;
  }
  return <section id="focus-sprint" className="hub-card scroll-mt-32 p-4 sm:p-5" aria-labelledby="focus-heading">
    <div className="flex items-center gap-2"><Timer className="size-4 text-accent" aria-hidden="true"/><h2 id="focus-heading" className="text-sm font-bold">Focus timer</h2></div>
    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Focus mode">
      {([["pomodoro","Pomodoro"],["sprint","Single sprint"]] as const).map(([mode,name])=>
        <button key={mode} type="button" className={"hub-soft"+(clock.mode===mode?" !border-accent text-accent":"")} aria-pressed={clock.mode===mode}
          disabled={Boolean(run)} onClick={()=>change(s=>s.run?s:{...s,mode})}>{name}</button>)}
    </div>
    {!run&&!resting&&<div className="mt-3 grid gap-2 sm:grid-cols-2">
      <div className="grid min-w-0 gap-1 text-sm text-secondary">
        <label className="grid gap-1">Subject
        <select className={focusField} value={selected || subject==="custom" ? subject : ""} onChange={e=>setSubject(e.target.value)}>
          <option value="">No subject</option>
          {subjects.map(item=><option key={item.path} value={item.path}>{[item.name,item.level,item.board].filter(Boolean).join(" · ")}</option>)}
          <option value="custom">Custom subject</option>
        </select>
        </label>
        {subject==="custom"&&<input aria-label="Custom subject name" className={focusField} placeholder="e.g. UCAT" maxLength={72} value={customSubject} onChange={e=>setCustomSubject(e.target.value)} />}
      </div>
      <div className="grid min-w-0 gap-1 text-sm text-secondary">
        <label className="grid gap-1">Activity
        <select className={focusField} value={task} onChange={e=>setTask(e.target.value)}>
          <option value="">No activity</option>
          {focusTasks.map(option=><option key={option}>{option}</option>)}
        </select>
        </label>
        {task==="Other"&&<input aria-label="Custom activity name" className={focusField} placeholder="e.g. Go over my mistakes" maxLength={72} value={customTask} onChange={e=>setCustomTask(e.target.value)} />}
      </div>
    </div>}
    <div className="mt-3 rounded-2xl bg-[var(--surface-strong)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs font-semibold text-secondary">
        <span>{label}{run?.deadline===null?" · Paused":""}</span>
        {isPomodoro&&<span>Rounds: {clock.rounds}/4</span>}
      </div>
      {runDescription&&<p className="mt-1 break-words text-xs text-secondary">{runDescription}</p>}
      <p role="timer" aria-label={label+" time remaining"} className="py-1 text-4xl font-extrabold tracking-tight tabular-nums">{timerDisplay}</p>
      <progress value={total-ms} max={total} aria-label={label+" progress"} className="block h-2 w-full accent-accent"/>
    </div>
    {!run&&!isPomodoro&&<label className="mt-3 flex flex-wrap items-center gap-2 text-sm text-secondary">Focus duration
      <select className="min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-2 text-base" aria-label="Focus duration" value={clock.sprint}
        onChange={e=>change(s=>s.run?s:{...s,sprint:Number(e.target.value)})}>
        {sprintMinutes.map(min=> <option key={min} value={min}>{min} min</option>)}
      </select>
    </label>}
    <div className="mt-3 flex flex-wrap gap-2">
      {active?<button type="button" className="hub-primary" onClick={pause}><Pause className="size-4" aria-hidden="true"/> Pause</button>
        :<button type="button" className="hub-primary" onClick={startOrResume}><Play className="size-4" aria-hidden="true"/>{run?"Resume":resting?"Start break":"Start focus"}</button>}
      {run&&<button type="button" className="hub-soft" onClick={()=>finish(run.id,Date.now())}><Square className="size-4" aria-hidden="true"/> Stop</button>}
      {!run&&resting&&<button type="button" className="hub-soft" onClick={()=>change(skipRest)}><SkipForward className="size-4" aria-hidden="true"/> Skip break</button>}
    </div>
    {isPomodoro&&<p className="mt-3 text-xs text-secondary">25 min focus, 5 min break. Take 15 min after four rounds.</p>}
    <p role="status" className={note?"mt-2 flex items-center gap-1.5 text-xs text-secondary":"sr-only"}>{completion || (note&&<CircleCheck className="size-4 shrink-0 text-accent" aria-hidden="true"/>)}{note}</p>
    <WeeklyFocus />
  </section>;
}

const focusField = "min-h-11 min-w-0 w-full rounded-xl border border-[var(--surface-border)] bg-primary px-2 text-base text-foreground";

function Watered() {
  return <span className="inline-flex shrink-0 items-center gap-1 text-emerald-500">
    <Droplets className="size-4 motion-safe:animate-[bounce_0.65s_ease-out_2]" aria-hidden="true" />
    <span className="sr-only">Study day recorded. </span>
  </span>;
}

const currentTimestamp = () => Date.now();

function WeeklyFocus() {
  const rows=useHubActivity();
  const {total,subjects,tasks}=weeklyFocusBreakdown(rows,currentTimestamp());
  return <details className="mt-3 border-t border-[var(--surface-border)] pt-2">
    <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 text-sm font-semibold">
      This week’s focus <span className="font-normal text-secondary">{formatStudyTime(total)}</span>
    </summary>
    {!total ? <p className="text-sm text-secondary">Your focus sessions will show here after you log time.</p>
      : <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="min-w-0"><h3 className="font-semibold">By subject</h3>
          <ul className="mt-1 divide-y divide-[var(--surface-border)]">{subjects.map(({subject,seconds},i)=><li key={i} className="flex justify-between gap-2 py-1"><span className="min-w-0 break-words">{subject}</span><span className="shrink-0 text-secondary">{formatStudyTime(seconds)}</span></li>)}</ul>
        </div>
        <div className="min-w-0"><h3 className="font-semibold">By activity</h3>
          <ul className="mt-1 divide-y divide-[var(--surface-border)]">{tasks.map(({activity,seconds})=><li key={activity} className="flex justify-between gap-2 py-1"><span className="min-w-0 break-words">{activity}</span><span className="shrink-0 text-secondary">{formatStudyTime(seconds)}</span></li>)}</ul>
        </div>
      </div>}
  </details>;
}
