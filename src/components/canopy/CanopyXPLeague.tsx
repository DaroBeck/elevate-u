"use client";

import { Flame, LockKeyhole, Sparkles, Trophy, Users } from "lucide-react";
import { useId, useState } from "react";
import { canopyXPPerDay, type CanopyLeague, type CanopyXPPeriod } from "@/lib/canopyWorld";
import { useNicknames } from "./CanopyLeaderboard";

const soft="hub-soft min-h-11 justify-center";
const rankColour=(rank:number)=>rank===1?"border-amber-500/40 bg-amber-500/10":rank===2?"border-sky-500/30 bg-sky-500/5":rank===3?"border-orange-500/30 bg-orange-500/5":"border-[var(--surface-border)] bg-primary-light";

export function CanopyXPLeague({room,league,demo,busy,onToggle,onStudy}:{room:string;league:CanopyLeague|null|undefined;demo:boolean;busy:boolean;onToggle:(enabled:boolean)=>Promise<boolean>;onStudy:()=>void}) {
  const heading=useId();
  const [period,setPeriod]=useState<CanopyXPPeriod>("week");
  const [confirmLeave,setConfirmLeave]=useState(false);
  const {name}=useNicknames(room);
  if(!league)return <section className="hub-card p-5" aria-labelledby={heading}>
    <h3 id={heading} className="flex items-center gap-2 text-lg font-bold"><Trophy className="size-5 text-amber-500"/> Canopy XP league</h3>
    <p className="mt-2 text-sm text-secondary">Private-group league storage is not connected on this preview yet. Your personal Study World XP remains yours. The existing timer and garden can still be used.</p>
  </section>;
  const rows=league[period],mine=rows.find(row=>row.you),highest=rows[0]?.xp??canopyXPPerDay;
  return <section className="hub-card min-w-0 overflow-hidden p-4 sm:p-6" aria-labelledby={heading}>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0"><p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-secondary"><LockKeyhole className="size-3" aria-hidden="true"/>Invite-only group</p>
        <h3 id={heading} className="mt-1 flex items-center gap-2 text-2xl font-bold"><Trophy className="size-6 shrink-0 text-amber-500" aria-hidden="true"/> Canopy XP league</h3>
        <p className="mt-2 max-w-xl text-sm text-secondary">A small celebration of showing up. One study day is one reward, whether you worked for five minutes or an hour.</p></div>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--surface-border)] px-3 py-1.5 text-xs font-semibold"><Users className="size-3.5" aria-hidden="true"/>{league.participants} opted in</span>
    </header>
    {demo&&<p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs"><strong>Browser demonstration.</strong> Only your own eligible study logs generate example XP here. Sample buddies never create XP or rankings, and nothing reaches other devices.</p>}
    <div className="mt-4 grid gap-2 sm:grid-cols-3">
      <article className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-secondary"><Sparkles className="size-4 text-emerald-600" aria-hidden="true"/> Today&rsquo;s league XP</p>
        <p className="mt-2 text-3xl font-bold tabular-nums">{league.optedIn?league.earnedToday?canopyXPPerDay:0:"—"} <span className="text-sm font-semibold">/ {canopyXPPerDay}</span></p>
        <p className="mt-1 text-xs text-secondary">{league.earnedToday?"Daily reward reached. Rest or study as you like.":"One qualifying shared study day."}</p>
      </article>
      <article className="rounded-xl border border-[var(--surface-border)] p-4"><p className="text-xs font-semibold text-secondary">Your XP · {period==="week"?"this week":"this month"}</p><p className="mt-2 text-3xl font-bold tabular-nums">{league.optedIn?mine?.xp??0:"—"}</p><p className="mt-1 text-xs text-secondary">{mine?mine.days+" shared "+(mine.days===1?"day":"days"):league.optedIn?"Your first eligible day awaits.":"Not participating"}</p></article>
      <article className="rounded-xl border border-[var(--surface-border)] p-4"><p className="text-xs font-semibold text-secondary">Personal position</p><p className="mt-2 text-3xl font-bold tabular-nums">{mine?"#"+mine.rank:"—"}</p><p className="mt-1 text-xs text-secondary">Equal XP earns equal rank.</p></article>
    </div>
    {!league.optedIn?<div className="mt-4 rounded-xl border border-[var(--surface-border)] p-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
      <div><h4 className="font-bold">Join only if you want to</h4><p className="mt-1 text-sm text-secondary">Opt in to show your group alias and league XP to current members. Only eligible shared study completed after joining can count.</p></div>
      <button type="button" disabled={busy} className={soft+" mt-3 shrink-0 sm:mt-0"} onClick={()=>void onToggle(true)}>Opt in to group XP</button>
    </div>:<div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm font-semibold">{league.earnedToday?<><Flame className="mr-1 inline size-4 text-amber-500" aria-hidden="true"/>Daily reward earned</>:"You're in the league."}</p>
      {!confirmLeave?<div className="flex flex-wrap gap-2"><button type="button" className={soft} onClick={onStudy}>Track study</button><button type="button" className="hub-link min-h-11 px-2 text-sm" onClick={()=>setConfirmLeave(true)}>Leave league</button></div>:
        <div className="w-full rounded-xl border border-[var(--surface-border)] p-3 text-sm"><p>Leave the league? Your position disappears from the group. You can opt in again, with eligibility starting from then. Your studies and personal Study World XP stay unchanged.</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" className={soft} disabled={busy} onClick={()=>void onToggle(false).then(ok=>{if(ok)setConfirmLeave(false);})}>Leave and hide my XP</button><button type="button" className={soft} onClick={()=>setConfirmLeave(false)}>Stay in league</button></div></div>}
    </div>}
    <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-bold">Group standings</h4>
      <div className="inline-flex gap-1 rounded-xl border border-[var(--surface-border)] p-1" role="group" aria-label="Canopy XP leaderboard period">{([["week","This week"],["month","This month"]] as const).map(([key,label])=><button type="button" key={key} className={"min-h-11 rounded-lg px-3 text-sm font-semibold "+(key===period?"bg-emerald-500/15 text-foreground":"text-secondary hover:bg-primary-light")} aria-pressed={key===period} onClick={()=>setPeriod(key)}>{label}</button>)}</div>
    </div>
    {!rows.length?<p className="mt-3 rounded-xl border border-dashed border-[var(--surface-border)] p-4 text-sm text-secondary">No qualifying XP yet for this period. The table will grow as opted-in members complete their own shared sessions.</p>:
      <ol className="mt-3 space-y-2" aria-label="Canopy XP standings">
        {rows.map(row=><li key={row.seat} className={"grid min-w-0 grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3 "+rankColour(row.rank)}>
          <span aria-label={"Rank "+row.rank} className="text-center text-sm font-bold tabular-nums">{row.rank}</span>
          <div className="min-w-0"><p className="break-words font-semibold">{name(row.seat,row.you)}</p><p className="text-xs text-secondary">{row.days} shared study {row.days===1?"day":"days"}</p>
            <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-primary-light"><div className="h-full rounded-full bg-emerald-500" style={{width:Math.max(2,row.xp*100/highest)+"%"}}/></div></div>
          <strong className="text-right text-sm tabular-nums">{row.xp} XP</strong>
        </li>)}
      </ol>}
    <details className="mt-4 rounded-xl border border-[var(--surface-border)] p-3 text-sm">
      <summary className="flex min-h-10 cursor-pointer items-center gap-2 font-bold">How does Canopy XP work?</summary>
      <ul className="space-y-2 text-secondary">
        <li>Earn {canopyXPPerDay} XP once per UK study day through a completed, individually tracked shared stopwatch session of at least five minutes.</li>
        <li>Manual, unfinished, corrected and unshared sessions are excluded. More time or more sessions on that day cannot increase your XP. Taking a day off never takes points away.</li>
        <li>Only current private group members who explicitly opt in can earn and appear on the group board. We do not share your personal Study World XP, notes, grades or exact study times on this leaderboard.</li>
        <li>Weekly and monthly standings use UK calendar boundaries. Removing a qualifying log, making it private, withdrawing your consent or leaving the group removes its league contribution.</li>
      </ul>
    </details>
  </section>;
}
