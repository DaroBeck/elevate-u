"use client";

import { useAccountOwner } from "@/components/auth/AccountStatus";
import { CalendarCheck2, CircleCheck, Pause, Play, Square, Timer, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { pausePlannedClock, plannedFocusReceipt, plannedPaperKey, plannedRemaining, plannedRunHref, plannedRunPlanHref, resumePlannedClock, type PlannedRun } from "@/lib/plannedStudy";
import { changePlannedClock, discardPlannedStudy, finishPlannedStudy, readPlannedStudy, usePlannedStudy, type PlannedResult } from "./plannedStudyStorage";

const action = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent focus-visible:outline-2 focus-visible:outline-accent";
const button = action + " bg-[var(--surface-strong)]";
const descriptions: Record<PlannedResult,string> = {
  done:"Study saved to Progress and the block marked Done.",
  "log-only":"Study saved to Progress. The original block was skipped or removed.",
  storage:"Couldn’t finish saving yet. Try Save again.",
  obsolete:"That session has already ended.",
};

function formatClock(milliseconds: number) {
  const total = Math.ceil(milliseconds / 1000);
  const hours = Math.floor(total / 3600), minutes = Math.floor((total % 3600) / 60), seconds = total % 60;
  return (hours ? hours + ":" : "") + String(minutes).padStart(2,"0") + ":" + String(seconds).padStart(2,"0");
}

export function PlannedStudyDock() {
  const owner = useAccountOwner();
  return owner ? <OwnedDock key={owner} owner={owner} /> : null;
}

function OwnedDock({owner}: {owner:string}) {
  const run = usePlannedStudy(owner);
  const [outcome,setOutcome] = useState<{message:string;href?:string;id?:string}>();
  const [now,setNow] = useState(Date.now);
  const [ask,setAsk] = useState<{id:string;action:"finish"|"discard"}>();
  const finish = ask?.id===run?.id ? ask?.action : undefined;
  const [minimized,setMinimized] = useState(false);
  const paper = run && plannedPaperKey(run.block);

  useEffect(() => {
    if (!run || !run.deadline || paper || run.receipt) return;
    function tick() {
      const timestamp = Date.now();
      setNow(timestamp);
      const active = readPlannedStudy(owner);
      if (!active || active.id !== run?.id || active.deadline === null || active.deadline > timestamp || active.receipt) return;
      const result = finishPlannedStudy(owner, active.id, plannedFocusReceipt(active, timestamp));
      if (result !== "obsolete") setOutcome({message:descriptions[result],href:plannedRunPlanHref(active),id:active.id});
    }
    const frame = requestAnimationFrame(tick);
    const interval = window.setInterval(tick, 500);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => { cancelAnimationFrame(frame); window.clearInterval(interval); window.removeEventListener("focus", tick); document.removeEventListener("visibilitychange", tick); };
  }, [owner,run,paper]);

  function complete(current: PlannedRun) {
    const result = finishPlannedStudy(owner, current.id, current.receipt ?? plannedFocusReceipt(current, Date.now()));
    setOutcome({message:descriptions[result],href:plannedRunPlanHref(current),id:current.id});
    setAsk(undefined);
  }
  function discard(current: PlannedRun) {
    const ok = discardPlannedStudy(owner,current.id);
    setOutcome({message:ok?"Session discarded. Time wasn’t logged and the block stays on your plan.":"Couldn’t discard this session on this device.",href:plannedRunPlanHref(current),id:current.id});
    setAsk(undefined);
  }

  if (!run && !outcome) return null;
  const resource = run && plannedRunHref(run);
  const remaining = run ? plannedRemaining(run,Math.max(run.deadline ? run.deadline-run.remainingMs : 0, now)) : 0;
  const label = paper ? "Planned paper" : "Planned focus";
  return <section aria-label="Planned study session" className="fixed inset-x-2 bottom-2 z-40 mx-auto max-w-2xl rounded-2xl border border-[var(--surface-border)] bg-primary p-3 text-foreground shadow-xl sm:bottom-4 sm:p-4">
    {run ? <>
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <Timer size={18} aria-hidden className="shrink-0 text-accent"/>
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-accent">{label}</p><p className={"font-semibold "+(minimized?"truncate":"break-words")}>{run.block.title}</p></div>
        {!paper && !run.receipt && <p role="timer" aria-label="Planned focus time remaining" className="text-xl font-bold tabular-nums">{formatClock(remaining)}</p>}
        <button type="button" className={action} aria-expanded={!minimized} onClick={()=>setMinimized(!minimized)}>{minimized?"Show controls":"Minimize"}</button>
      </div>
      {!minimized && <>
        <p className="mt-1 text-xs text-secondary">{run.receipt ? "This session is finished. Save again to update your plan and Progress." : paper ? "Your paper opens with its practice timer. Closing the paper pauses a running countdown." : run.deadline === null ? "Paused. This time doesn’t count toward Progress." : [run.details?.subject,"Finishing logs your study and marks the block Done."].filter(Boolean).join(" · ")}</p>
        {finish ? <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={finish==="discard"?"Confirm discard":"Confirm finish"}>
          <p className="w-full text-sm">{finish==="discard"?"Leave this block unfinished and don’t save the timer?":"Finish this block now and save only the time you’ve studied?"}</p>
          <button type="button" className={button} onClick={()=>finish==="discard"?discard(run):complete(run)}>{finish==="discard"?"Discard session":"Finish and log"}</button>
          <button type="button" className={action} onClick={()=>setAsk(undefined)}>Keep studying</button>
        </div> : <div className="mt-2 flex flex-wrap gap-2">
          {run.receipt ? <button type="button" className={button} onClick={()=>complete(run)}>Save again</button> : <>
            {paper && resource ? <Link href={resource} className={button}><Play size={15} aria-hidden/> Open paper timer</Link> : <>
              <button type="button" className={button} onClick={()=>{
                const at = Date.now();
                setNow(at);
                if (plannedRemaining(run,at)===0) complete(run);
                else if (!changePlannedClock(owner,run.id,current=>current.deadline===null?resumePlannedClock(current,at):pausePlannedClock(current,at))) setOutcome({message:"Couldn’t save the change to this browser.",id:run.id});
              }}>{run.deadline===null?<><Play size={15} aria-hidden/>Resume</>:<><Pause size={15} aria-hidden/>Pause</>}</button>
              <button type="button" className={action} onClick={()=>setAsk({id:run.id,action:"finish"})}><Square size={14} aria-hidden/> Finish</button>
              {resource && <Link href={resource} className={action}>Open resource</Link>}
            </>}
            <button type="button" className={action} onClick={()=>setAsk({id:run.id,action:"discard"})}>Discard</button>
          </>}
          <Link href={plannedRunPlanHref(run)} className={action}><CalendarCheck2 size={15} aria-hidden/> View block</Link>
        </div>}
        {outcome?.id===run.id && <p className="mt-1 text-xs text-secondary" role="status">{outcome.message}</p>}
      </>}
    </> : outcome && <div className="flex flex-wrap items-center gap-2" role="status">
      <CircleCheck size={18} aria-hidden className="shrink-0 text-accent"/>
      <p className="min-w-0 flex-1 text-sm font-medium">{outcome.message}</p>
      {outcome.href && <Link href={outcome.href} className={action}>Back to plan</Link>}
      <Link href="/hub?view=progress" className={action}>Progress</Link>
      <button type="button" className={action} aria-label="Dismiss planned study message" onClick={()=>setOutcome(undefined)}><X size={16} aria-hidden/></button>
    </div>}
  </section>;
}
