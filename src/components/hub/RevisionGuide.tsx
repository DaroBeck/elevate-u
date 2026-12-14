"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, FileText, NotebookPen, Sparkles, Target } from "lucide-react";
import { useSyncExternalStore } from "react";
import { defaultWeeklyGoal, revisionPicks, weeklyGoals } from "@/lib/revisionGuide";
import { formatStudyTime } from "@/lib/hubActivity";

const goalEvent = "elevateu:weekly-goal-change";
const goalKey = (id: string) => "elevateu:weekly-goal:v1:" + id;
function subscribe(callback: () => void) {
  window.addEventListener("storage",callback);
  window.addEventListener(goalEvent,callback);
  return () => { window.removeEventListener("storage",callback); window.removeEventListener(goalEvent,callback); };
}
function readGoal(id: string) {
  try {
    const value = Number(localStorage.getItem(goalKey(id)));
    if (weeklyGoals.some(n=>n===value)) return value;
  } catch { /* Keep the default when storage is disabled. */ }
  return defaultWeeklyGoal;
}

export function WeeklyGoal({userId,seconds}:{userId:string;seconds:number}){
  const value=useSyncExternalStore(subscribe,()=>readGoal(userId),()=>defaultWeeklyGoal);
  const percentage=Math.min(100,Math.floor(seconds/(value*60)*100));
  function setGoal(next: number) {
    if(!weeklyGoals.some(n=>n===next)) return;
    try { localStorage.setItem(goalKey(userId),String(next)); window.dispatchEvent(new Event(goalEvent)); }
    catch { /* Keep the current goal if it cannot be saved. */ }
  }
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="weekly-goal-heading">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="weekly-goal-heading" className="flex items-center gap-2 text-sm font-bold"><Target className="size-4 text-accent" aria-hidden="true" /> Weekly goal</h2>
      <select aria-label="Weekly study target" value={value} onChange={e=>setGoal(Number(e.target.value))} className="min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base sm:text-sm">
        {weeklyGoals.map(n=><option key={n} value={n}>{formatStudyTime(n*60)}</option>)}
      </select>
    </div>
    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface-strong)]" role="progressbar" aria-label="Weekly study target progress" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-accent" style={{width:`${percentage}%`}} />
    </div>
    <p className="mt-2 text-xs text-secondary">{formatStudyTime(seconds)} studied this week · {percentage===100 ? "Target reached" : `${formatStudyTime(Math.ceil((value*60-seconds)/60)*60)} to go`}</p>
  </section>;
}

export function RevisionGuide(props: Parameters<typeof revisionPicks>[0]) {
  const picks=revisionPicks(props);
  const icons={review:NotebookPen,plan:CalendarDays,paper:FileText};
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="revision-guide">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="revision-guide" className="flex items-center gap-2 font-bold"><Sparkles className="size-4 text-accent" aria-hidden="true" /> What to do next</h2>
      <a href="#focus-sprint" className="hub-link">Start a focus sprint <ArrowRight className="size-4" aria-hidden="true" /></a>
    </div>
    {picks.length ? <ul className="mt-3 grid gap-2">{picks.map(pick=>{
      const Icon=icons[pick.kind];
      return <li key={pick.kind}>
        <Link href={pick.href} className="hub-shortcut">
          <Icon className="size-5 shrink-0 text-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{pick.title}</strong><span className="mt-0.5 block text-xs text-secondary">{pick.why}</span><span className="mt-1 block text-xs font-semibold text-accent">{pick.action}</span></span>
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </li>;
    })}</ul> : <p className="mt-2 text-sm text-secondary">Add a subject to get your first suggestion, or start a short sprint for whatever you’re already working on.</p>}
  </section>;
}
