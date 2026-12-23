"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Check, CalendarDays, Flower2, Sprout, Trophy, Leaf, Lock, Gift, BookOpen } from "lucide-react";
import { gardenSeeds } from "@/lib/garden";
import {
  currentQuests, MEDALS, REWARD_ITEMS, rewardInventory, SEASON_ART, seasonKey,
  type QuestProgress, type RewardEvidence,
} from "@/lib/studyRewards";
import { dayKey } from "@/lib/hubActivity";
import { useRewardSaveFailed, useStudyRewards } from "./studyRewardsStorage";

type Props = RewardEvidence & { owner: string|null; compact?: boolean; busy?:boolean };
const gardenHref="/hub?view=garden";
const questHref="/hub?view=quests";
const medalStyles="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-strong)]";
const muted="text-xs text-secondary";
function QuestCard({quest}:{quest:QuestProgress}) {
  const item=REWARD_ITEMS[quest.item], complete=quest.earned;
  const ready=quest.progress>=quest.target;
  return <li className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-strong)] p-3.5">
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${complete?"bg-emerald-500/15 text-emerald-600 dark:text-emerald-400":"bg-[var(--hub-soft-surface)] text-[var(--color-accent)]"}`}>{complete?<Check className="size-5"/>:quest.window==="daily"?<Sprout className="size-5"/>:<Flower2 className="size-5"/>}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold leading-snug">{quest.label}</h3>
          <span className="shrink-0 text-xs font-bold tabular-nums">{complete?"Earned":`${quest.progress}/${quest.target}`}</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-secondary">{quest.description}</p>
        <div role="progressbar" aria-label={quest.label} aria-valuemin={0} aria-valuemax={quest.target} aria-valuenow={quest.progress} className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface-border)]">
          <div style={{width:(quest.progress/quest.target*100)+"%"}} className="h-full rounded-full bg-emerald-500"/>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium"><span aria-hidden="true">{item.icon}</span>{item.name}</span>
          {complete?<span className="text-xs text-secondary">In your Garden</span>:ready?<span className="text-xs text-secondary">Waiting to save reward</span>:<Link href={quest.href} className="hub-link text-xs">Open study tool <ArrowRight className="size-3"/></Link>}
        </div>
      </div>
    </div>
  </li>;
}

function seasonLabel(id:string) {
  const [year,type]=id.split("-");
  const art=SEASON_ART[type as keyof typeof SEASON_ART];
  if(!art)return undefined;
  return {...art,year:type==="winter"?`${Number(year)-1}/${year.slice(2)}`:year};
}

export function StudyQuests({owner,rows,entries,mistakes,now,compact=false,busy=false}:Props) {
  const ledger=useStudyRewards(owner), saveFailed=useRewardSaveFailed(owner);
  const quests=useMemo(()=>currentQuests(ledger,{rows,entries,mistakes,now}),[ledger,rows,entries,mistakes,now]);
  const inventory=useMemo(()=>rewardInventory(ledger),[ledger]);
  const today=quests.filter(q=>q.window==="daily"), weekly=quests.filter(q=>q.window==="weekly");
  const todayCount=today.filter(q=>q.earned).length, weekCount=weekly.filter(q=>q.earned).length;
  const earnedMedals=MEDALS.filter(m=>ledger.medals[m.id]).length;
  const [view,setView]=useState<"quests"|"collection">("quests");
  const next=today.find(q=>!q.earned);
  const season=seasonKey(dayKey(now)),seasonInfo=seasonLabel(season);
  const completed=!next&&todayCount===today.length;
  if(compact)return <section className="hub-card overflow-hidden p-4 sm:p-5" aria-label="Daily study quests">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-center gap-2"><div className="grid size-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"><Sprout className="size-5"/></div><div><h2 className="font-bold">Little quests</h2><p className={muted}>{todayCount} of {today.length} today · {weekCount} of {weekly.length} this week</p></div></div>
      <Link href={questHref} className="hub-soft inline-flex items-center gap-1.5">View quests <ArrowRight className="size-3.5"/></Link>
    </div>
    <div className="mt-3 flex gap-1.5" aria-hidden="true">{today.map(q=><span key={q.id} className={`h-2 flex-1 rounded-full ${q.earned?"bg-emerald-500":"bg-[var(--surface-border)]"}`}/>)}</div>
    <p className="mt-3 text-sm">{!owner?"Your study account is loading.":completed?"All little quests complete! Enjoy your garden or take a break.":next?<><strong>{next.label}.</strong> {next.description}</>:"Take small steps today."}</p>
    {saveFailed&&<p role="status" className={muted}>Could not save your reward on this device. Your earned collection is safe.</p>}
  </section>;
  return <section className="space-y-5" aria-label="Study quests and collections">
    <div className="hub-card overflow-hidden p-5 sm:p-6" style={{background:"radial-gradient(ellipse at 100% 0%, color-mix(in srgb, #4fa48a 22%, transparent), transparent 60%), var(--hub-soft-surface)"}}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-secondary"><Leaf className="size-4"/><span>MY STUDY WORLD</span></div>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Quests &amp; collections</h1>
          <p className="mt-1 max-w-[45ch] text-sm leading-relaxed text-secondary">Grow your garden by doing the study that matters, at your own pace.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:min-w-[16rem]">
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--hub-soft-surface)] p-3"><Gift className="mb-1 size-4 text-emerald-600"/><p className="text-xl font-bold tabular-nums">{ledger.grants.length}</p><p className={muted}>Garden gifts</p></div>
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--hub-soft-surface)] p-3"><Trophy className="mb-1 size-4 text-amber-600"/><p className="text-xl font-bold tabular-nums">{earnedMedals}/{MEDALS.length}</p><p className={muted}>Milestones</p></div>
        </div>
      </div>
    </div>
    {!owner?<div className="hub-card p-4 text-sm text-secondary">Loading your personal collection…</div>:null}
    {saveFailed&&<div className="hub-card p-4 text-sm" role="status">This browser could not save your latest reward. Previously saved gifts are still available; we&apos;ll try again when you return.</div>}
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="inline-flex min-w-0 gap-1 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-strong)] p-1" aria-label="Study reward views">
        <button type="button" aria-pressed={view==="quests"} onClick={()=>setView("quests")} className={`min-h-11 rounded-lg px-3 py-2 text-sm font-semibold ${view==="quests"?"bg-[var(--hub-soft-surface)] shadow-sm":"text-secondary"}`}>Quests</button>
        <button type="button" aria-pressed={view==="collection"} onClick={()=>setView("collection")} className={`min-h-11 rounded-lg px-3 py-2 text-sm font-semibold ${view==="collection"?"bg-[var(--hub-soft-surface)] shadow-sm":"text-secondary"}`}>Collection</button>
      </div>
      <Link href={gardenHref} className="hub-soft inline-flex items-center gap-2"><Flower2 className="size-4"/> Open Garden <ArrowRight className="size-3.5"/></Link>
    </div>
    {view==="quests"?<>
      <section className="hub-card p-4 sm:p-5" aria-labelledby="daily-quest-title">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div><h2 id="daily-quest-title" className="flex items-center gap-2 font-bold"><Sprout className="size-5 text-emerald-600"/> Today&apos;s little quests</h2><p className="mt-1 text-xs text-secondary">Three optional steps. Complete whichever fits your day.</p></div>
          <span className="rounded-full border border-[var(--surface-border)] px-3 py-1 text-xs font-bold tabular-nums">{todayCount}/{today.length}</span>
        </div>
        {busy&&<p className="mb-3 rounded-lg bg-amber-500/10 p-2.5 text-xs">Busy week is on. One small step is plenty; rest days never cost you rewards.</p>}
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{today.map(quest=><QuestCard key={quest.id} quest={quest}/>)}</ul>
      </section>
      <section className="hub-card p-4 sm:p-5" aria-labelledby="weekly-quest-title">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div><h2 id="weekly-quest-title" className="flex items-center gap-2 font-bold"><CalendarDays className="size-5 text-emerald-600"/> This week&apos;s quests</h2><p className="mt-1 text-xs text-secondary">Monday to Sunday · No streak resets or catch-up debt.</p></div>
          <span className="rounded-full border border-[var(--surface-border)] px-3 py-1 text-xs font-bold tabular-nums">{weekCount}/{weekly.length}</span>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{weekly.map(quest=><QuestCard key={quest.id} quest={quest}/>)}</ul>
      </section>
      <section className="hub-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div><h2 className="font-bold">Seasonal collection</h2><p className="mt-1 text-sm text-secondary">Study on three days this season to discover {seasonInfo?.label.toLowerCase()??"a new collectible"}. Every season stays in your collection.</p></div>
        <span className="flex min-w-36 items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] p-3 text-sm font-semibold"><span aria-hidden="true" className="text-2xl">{seasonInfo?.icon}</span>{ledger.seasons[season]?"Collected":"To discover"}</span>
      </section>
    </>:<>
      <section className="hub-card p-4 sm:p-5">
        <h2 className="flex items-center gap-2 font-bold"><Gift className="size-5 text-emerald-600"/> Garden gift cabinet</h2>
        <p className="mt-1 text-xs text-secondary">Earned plants and decorations are yours to keep. Place them in Garden 2.0.</p>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{Object.entries(REWARD_ITEMS).map(([id,item])=>{
          const count=inventory[id as keyof typeof inventory]??0;
          return <li key={id} className={`${medalStyles} flex flex-col gap-1 p-3`}>
            <span aria-hidden="true" className={`text-2xl ${count===0?"grayscale opacity-45":""}`}>{item.icon}</span>
            <p className="text-sm font-semibold">{item.name}</p><p className={muted}>{count>0?`${count} earned`:"Complete quests to earn"}</p>
          </li>;
        })}</ul>
      </section>
      <section className="hub-card p-4 sm:p-5">
        <h2 className="flex items-center gap-2 font-bold"><BookOpen className="size-5 text-emerald-600"/> Seed encyclopaedia</h2>
        <p className="mt-1 text-xs text-secondary">Garden seeds that grow with your study days.</p>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{gardenSeeds.map(seed=>{
          const unlocked=ledger.records.studiedDays>=seed.days;
          return <li key={seed.id} className={`${medalStyles} p-3`}>
            <div className="relative mb-2 grid h-14 place-items-center overflow-hidden rounded-lg" style={{background:`color-mix(in srgb, ${seed.bloom} 20%, var(--hub-soft-surface))`}}><svg width="52" height="48" viewBox="0 0 52 48" aria-hidden="true"><path d="M26 46 Q24 28 26 17" stroke={seed.leaf} strokeWidth="3" fill="none"/><ellipse cx="18" cy="29" rx="9" ry="4" transform="rotate(25 18 29)" fill={seed.leaf}/><ellipse cx="34" cy="35" rx="8" ry="4" transform="rotate(-28 34 35)" fill={seed.edge}/><circle cx="20" cy="13" r="7" fill={seed.bloom}/><circle cx="31" cy="13" r="7" fill={seed.bloom}/><circle cx="25" cy="21" r="7" fill={seed.shade}/><circle cx="26" cy="15" r="4" fill={seed.centre}/></svg>{!unlocked&&<Lock className="absolute right-1.5 top-1.5 size-3.5 text-secondary"/>}</div>
            <p className="text-xs font-semibold">{seed.name}</p><p className={`mt-1 ${muted}`}>{unlocked?"Discovered":`${seed.days} study days`}</p>
          </li>;
        })}</ul>
      </section>
      <section className="hub-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold"><Trophy className="size-5 text-amber-600"/> Your milestones</h2><span className={muted}>{earnedMedals}/{MEDALS.length} earned</span></div>
        <p className="mt-1 text-xs text-secondary">Progress is personal. Nothing gets taken away if you miss a day.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{MEDALS.map(m=><li key={m.id} className={`${medalStyles} flex items-start gap-3 p-3`}>
          <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--hub-soft-surface)] text-xl ${ledger.medals[m.id]?"":"grayscale opacity-55"}`}>{m.icon}</span><div className="min-w-0"><h3 className="flex flex-wrap items-center gap-1 text-sm font-semibold">{m.name}{ledger.medals[m.id]?<Check className="size-3.5 text-emerald-600" aria-label="Earned"/>:null}</h3><p className="mt-1 text-xs leading-relaxed text-secondary">{m.description}</p></div>
        </li>)}</ul>
      </section>
      <section className="hub-card p-4 sm:p-5">
        <h2 className="font-bold">Personal records</h2>
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{([
          ["Study days",ledger.records.studiedDays],["Most active days in a week",ledger.records.daysInWeek],
          ["Logged papers",ledger.records.papers],["Marked questions",ledger.records.questions],
          ["Different mistakes reviewed",ledger.records.reviews],["Completed calendar blocks",ledger.records.completedPlans],["Subjects studied",ledger.records.subjects],
        ] as const).map(([label,value])=><div key={label} className={`${medalStyles} p-3`}><dd className="text-xl font-bold tabular-nums">{value}</dd><dt className={muted}>{label}</dt></div>)}</dl>
      </section>
      <section className="hub-card p-4 sm:p-5">
        <h2 className="font-bold">Seasonal keepsakes</h2>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.keys(ledger.seasons).sort().reverse().map(id=>{const item=seasonLabel(id);return item?<li key={id} className={`${medalStyles} p-3`}><span aria-hidden="true" className="text-2xl">{item.icon}</span><p className="mt-1 text-sm font-semibold">{item.label}</p><p className={muted}>{item.year}</p></li>:null;})}</ul>
        {!Object.keys(ledger.seasons).length&&<p className="mt-2 text-sm text-secondary">Your first keepsake will appear after three study days in a season.</p>}
      </section>
    </>}
    <section className="hub-card flex flex-wrap items-center justify-between gap-3 p-4">
      <div><h2 className="text-sm font-semibold">Grow together</h2><p className="mt-1 text-xs text-secondary">Prefer a shared goal? Join a private Canopy group for cooperative garden challenges.</p></div>
      <Link href="/hub?view=canopy" className="hub-soft inline-flex items-center gap-1.5">Open Canopy <ArrowRight className="size-3.5"/></Link>
    </section>
    <p className="text-center text-xs leading-relaxed text-secondary">Your personal gifts and milestones are saved in this browser. They’re not ranked or shared with other students.</p>
  </section>;
}
