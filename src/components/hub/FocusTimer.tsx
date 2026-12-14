"use client";

import { CircleCheck, Pause, Play, SkipForward, Square, Timer } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { durationFor, finishFocus, initialClock, parseFocusClock, pauseFocus, resumeFocus, skipRest, sprintMinutes, startFocus, timeLeft, type FocusClock } from "@/lib/focusClock";
import { saveHubActivity } from "./hubActivityStorage";

const storageKey=(id:string)=>"elevateu:focus:v2:"+id;
const legacyKey=(id:string)=>"elevateu:focus:v1:"+id;
const event="elevateu:focus-clock";
const cache=new Map<string,{raw:string|null;legacy:string|null;clock:FocusClock}>();
const fallback=new Map<string,FocusClock>();
function subscribe(callback:()=>void) {
  const onStorage=(e:StorageEvent)=>{if(!e.key||e.key.startsWith("elevateu:focus:"))callback();};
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
  if(saved.run && (saved.run.deadline===null || timeLeft(saved.run,Date.now())>0)) return "busy";
  if(!start)return "ready";
  const now=Date.now();
  const expired=finishFocus(saved,now);
  if(expired.activity&&!saveHubActivity(expired.activity))return "unavailable";
  try {
    const next=startFocus({...expired.state,mode:"sprint",sprint:minutes},"focus:"+crypto.randomUUID(),now);
    localStorage.setItem(storageKey(userId),JSON.stringify(next));
    fallback.delete(userId);
    window.dispatchEvent(new Event(event));
    return "started";
  } catch {return "unavailable";}
}

export function FocusTimer({userId}:{userId:string}) {
  const snapshot=useCallback(()=>read(userId),[userId]);
  const clock=useSyncExternalStore(subscribe,snapshot,()=>initialClock);
  const [now,setNow]=useState(0);
  const [note,setNote]=useState("");
  const run=clock.run;
  const finish=useCallback((id:string,at:number)=>{
    const current=read(userId);
    if(!current.run||current.run.id!==id)return;
    const result=finishFocus(current,at);
    const saved=!result.activity||saveHubActivity(result.activity);
    write(userId,result.state);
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
    if(next!==current){write(userId,next);setNote("");}
  }
  function startOrResume() {
    const t=Date.now();
    setNow(t);
    change(state=>state.run?resumeFocus(state,t):startFocus(state,"focus:"+crypto.randomUUID(),t));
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
  return <section id="focus-sprint" className="hub-card scroll-mt-32 p-4 sm:p-5" aria-labelledby="focus-heading">
    <div className="flex items-center gap-2"><Timer className="size-4 text-accent" aria-hidden="true"/><h2 id="focus-heading" className="text-sm font-bold">Focus timer</h2></div>
    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Focus mode">
      {([["pomodoro","Pomodoro"],["sprint","Single sprint"]] as const).map(([mode,name])=>
        <button key={mode} type="button" className={"hub-soft"+(clock.mode===mode?" !border-accent text-accent":"")} aria-pressed={clock.mode===mode}
          disabled={Boolean(run)} onClick={()=>change(s=>s.run?s:{...s,mode})}>{name}</button>)}
    </div>
    <div className="mt-3 rounded-2xl bg-[var(--surface-strong)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs font-semibold text-secondary">
        <span>{label}{run?.deadline===null?" · Paused":""}</span>
        {isPomodoro&&<span>Rounds: {clock.rounds}/4</span>}
      </div>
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
    <p role="status" className={note?"mt-2 flex items-center gap-1.5 text-xs text-secondary":"sr-only"}>{note&&<CircleCheck className="size-4 shrink-0 text-accent" aria-hidden="true"/>}{note}</p>
  </section>;
}
