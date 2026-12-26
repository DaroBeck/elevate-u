"use client";

import {useEffect,useState} from "react";
import {Coffee,Play,Square} from "lucide-react";

const breaks=[1,3,5] as const;
export function MindfulPause(){
  const [minutes,setMinutes]=useState<number>(1),[deadline,setDeadline]=useState<number|null>(null),[now,setNow]=useState(0);
  useEffect(()=>{
    if(deadline===null)return;
    const id=window.setInterval(()=>{const at=Date.now();setNow(at);if(at>=deadline)window.clearInterval(id);},500);
    return()=>window.clearInterval(id);
  },[deadline]);
  const left=deadline===null?0:Math.max(0,Math.ceil((deadline-now)/1000)),running=deadline!==null&&left>0;
  return <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 sm:p-4 text-left" aria-label="Mindful pause">
    <div className="flex gap-2 items-center"><Coffee size={20} aria-hidden className="text-emerald-600"/><h3 className="font-semibold">Mindful pause</h3></div>
    <p className="mt-1 text-xs text-secondary">A short reset for your eyes and attention. Rest does not count as study and does not earn XP.</p>
    {running?<div className="p-3 text-center"><div aria-hidden className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-500/10 motion-safe:animate-pulse"><div className="size-10 rounded-full bg-emerald-500/20"/></div><p className="mt-2 font-semibold text-2xl tabular-nums" role="timer" aria-label="Mindful pause remaining">{Math.floor(left/60)}:{String(left%60).padStart(2,"0")}</p><p className="text-sm text-secondary">Look away from the screen. Relax your shoulders. Breathe normally and at your own pace.</p><button className="hub-soft mt-2" type="button" onClick={()=>setDeadline(null)}><Square size={16}/>End pause</button></div>:<div className="mt-3 flex flex-wrap items-center gap-2">{deadline!==null&&<p className="w-full text-xs font-semibold" role="status">Pause complete. Take longer if you need it.</p>}{breaks.map(m=><button className="hub-soft" aria-pressed={minutes===m} type="button" key={m} onClick={()=>setMinutes(m)}>{m} min</button>)}<button type="button" className="hub-primary" onClick={()=>{const at=Date.now();setNow(at);setDeadline(at+minutes*60000);}}><Play size={16}/>Take a pause</button></div>}
  </section>;
}
