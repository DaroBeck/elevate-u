"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Check, CalendarDays, Flower2, Sprout, Trophy, Leaf, Lock, Gift, BookOpen, Star, Sparkles, Compass, ChevronRight } from "lucide-react";
import { gardenSeeds } from "@/lib/garden";
import {
  currentQuests, MEDALS, REWARD_ITEMS, rewardInventory, rewardWeek, SEASON_ART, seasonKey, rewardSeasonStart, studyXP, studyXPReceipts, QUEST_STYLES, xpLevel,
  type QuestProgress, type QuestWindow, type RewardEvidence, type StudyRewardLedger,
} from "@/lib/studyRewards";
import { habitDue, coinBalance, adventureTickets } from "@/lib/studyRhythm";
import { useStudyRhythm } from "./studyRhythmStorage";
import { DailyRhythm, CompanionAdventures } from "./StudyRhythm";
import { dayKey } from "@/lib/hubActivity";
import { chooseStudyQuestStyle, useRewardSaveFailed, useStudyRewards } from "./studyRewardsStorage";

type Props = RewardEvidence & { owner: string|null; compact?: boolean; busy?:boolean };
const gardenHref="/hub?view=garden", questHref="/hub?view=quests", leagueHref="/leaderboard?board=study", rewardsHref="/hub?view=rewards";
const card="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-strong)]";
const muted="text-xs text-secondary";
const periods:readonly {id:QuestWindow;label:string;heading:string;description:string}[]=[
  {id:"daily",label:"Today",heading:"Today’s quests",description:"Small actions, fresh each day."},
  {id:"weekly",label:"Week",heading:"This week",description:"Monday to Sunday · Make progress without a streak."},
  {id:"monthly",label:"Month",heading:"Monthly journey",description:"Longer goals with an entire calendar month to explore."},
  {id:"seasonal",label:"Season",heading:"Seasonal adventure",description:"A whole season to grow at your pace. No catching up."},
];
function seasonLabel(id:string) {
  const [year,type]=id.split("-"),art=SEASON_ART[type as keyof typeof SEASON_ART];
  if(!art)return undefined;
  return {...art,year:type==="winter"?`${Number(year)-1}/${year.slice(2)}`:year};
}
function shortDate(key:string){
  const date=new Date(key+"T12:00:00");
  return date.toLocaleDateString("en-GB",{day:"numeric",month:"short"});
}
function periodEnd(window:QuestWindow,now:number){
  const date=new Date(now);
  if(window==="weekly"){const monday=new Date(rewardWeek(dayKey(now))+"T12:00:00");monday.setDate(monday.getDate()+6);return "Ends "+shortDate(dayKey(+monday));}
  if(window==="monthly"){const last=new Date(date.getFullYear(),date.getMonth()+1,0,12);return "Ends "+shortDate(dayKey(+last));}
  if(window==="seasonal"){const end=new Date(rewardSeasonStart(dayKey(now))+"T12:00:00");end.setMonth(end.getMonth()+3);end.setDate(0);return "Ends "+shortDate(dayKey(+end));}
  return "Resets tomorrow";
}
function ProgressBar({value,max,label,color="bg-emerald-500"}:{value:number;max:number;label:string;color?:string}){
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(max,value)} className="h-2 overflow-hidden rounded-full bg-[var(--surface-border)]"><div style={{width:(Math.min(max,value)/Math.max(max,1)*100)+"%"}} className={`h-full rounded-full ${color}`}/></div>;
}
function QuestCard({quest}:{quest:QuestProgress}) {
  const item=REWARD_ITEMS[quest.item],complete=quest.earned,ready=quest.progress>=quest.target;
  return <li className={`${card} p-4 ${quest.spotlight?"ring-1 ring-amber-500/35":""}`}>
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${complete?"bg-emerald-500/15 text-emerald-600":"bg-[var(--hub-soft-surface)] text-[var(--color-accent)]"}`}>{complete?<Check className="size-5"/>:quest.spotlight?<Sparkles className="size-5"/>:quest.window==="daily"?<Sprout className="size-5"/>:<Flower2 className="size-5"/>}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-1">
          <h3 className="text-sm font-semibold leading-snug">{quest.label}</h3>
          <span className="shrink-0 rounded-md bg-amber-500/10 px-2 py-1 text-xs font-bold tabular-nums">+{quest.xp} XP</span>
        </div>
        {quest.spotlight&&<p className={`mt-1 ${muted}`}>{QUEST_STYLES.find(style=>style.id===quest.style)?.label} · one personal choice</p>}
        <p className="mt-1 text-xs leading-relaxed text-secondary">{quest.description}</p>
        <div className="mt-3 flex justify-between gap-2 text-xs"><span className="text-secondary">{complete?"Completed":`Progress · ${quest.unit}`}</span><strong className="tabular-nums">{quest.progress}/{quest.target}</strong></div>
        <div className="mt-1.5"><ProgressBar value={quest.progress} max={quest.target} label={quest.label}/></div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--hub-soft-surface)] px-2 py-1 text-xs font-medium"><span aria-hidden="true">{item.icon}</span>{item.name}</span>
          {complete?<span className="text-xs font-semibold text-secondary">Earned · in Garden</span>:ready?<span className="text-xs text-secondary">Waiting to save</span>:<Link href={quest.href} className="hub-link text-xs">Open tool <ArrowRight className="size-3"/></Link>}
        </div>
      </div>
    </div>
  </li>;
}

function XPLevelHero({ledger,now}:{ledger:StudyRewardLedger;now:number}) {
  const xp=studyXP(ledger,now), current=xp.lifetime-xp.levelStart, max=xp.nextLevelAt-xp.levelStart;
  return <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--hub-soft-surface)] p-4 sm:p-5">
    <div className="flex items-start gap-3">
      <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-center font-bold text-[var(--foreground)]"><span><Star className="mx-auto size-4 text-amber-500"/><span className="text-xl leading-none">{xp.level}</span></span></div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-secondary">LEVEL {xp.level}</p>
        <h2 className="text-lg font-bold">{xp.levelTitle}</h2>
        <p className={muted}>{xp.nextLevelAt-xp.lifetime} XP to level {xp.level+1}</p>
      </div>
      <strong className="shrink-0 text-sm tabular-nums">{current}/{max} XP</strong>
    </div>
    <div className="mt-4"><ProgressBar value={current} max={max} label="XP to next level" color="bg-amber-500"/></div>
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <div className={`${card} p-2.5`}><p className="text-lg font-bold tabular-nums">{xp.lifetime.toLocaleString("en-GB")}</p><p className={muted}>Lifetime XP</p></div>
      <div className={`${card} p-2.5`}><p className="text-lg font-bold tabular-nums">{xp.monthly.toLocaleString("en-GB")}</p><p className={muted}>Earned this month</p></div>
      <div className={`${card} col-span-2 p-2.5 sm:col-span-1`}><p className="text-lg font-bold tabular-nums">{ledger.grants.length}</p><p className={muted}>Quests completed</p></div>
    </div>
  </div>;
}

const rarityOrder={Common:0,Uncommon:1,Rare:2};
function GiftCollection({ledger}:{ledger:StudyRewardLedger}){
  const inventory=useMemo(()=>rewardInventory(ledger),[ledger]);
  const [filter,setFilter]=useState<"all"|"earned"|"missing">("all");
  const sets=[...new Set(Object.values(REWARD_ITEMS).map(item=>item.collection))];
  const entries=Object.entries(REWARD_ITEMS) as [keyof typeof REWARD_ITEMS,(typeof REWARD_ITEMS)[keyof typeof REWARD_ITEMS]][];
  const earned=entries.filter(([id])=>(inventory[id]??0)>0).length;
  return <section className="hub-card p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="flex items-center gap-2 font-bold"><Gift className="size-5 text-emerald-600"/> Gift cabinet</h2><p className="mt-1 text-xs text-secondary">Collect plants and décor, then arrange them in your Garden.</p></div>
      <span className="rounded-full border border-[var(--surface-border)] px-3 py-1 text-xs font-bold">{earned}/{entries.length} discovered</span>
    </div>
    <div className="mt-3"><ProgressBar value={earned} max={entries.length} label="Cosmetic collection progress"/></div>
    <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Filter gift collection">{(["all","earned","missing"] as const).map(value=><button key={value} type="button" aria-pressed={filter===value} onClick={()=>setFilter(value)} className={`hub-soft ${filter===value?"ring-1 ring-[var(--color-accent)]":""}`}>{value==="all"?"All gifts":value==="earned"?"Discovered":"Still to discover"}</button>)}</div>
    <div className="mt-4 space-y-4">{sets.map(set=>{
      const items=entries.filter(([,item])=>item.collection===set),owned=items.filter(([id])=>(inventory[id]??0)>0).length;
      const visible=items.filter(([id])=>filter==="all"||(filter==="earned")===((inventory[id]??0)>0)).sort((a,b)=>rarityOrder[a[1].rarity]-rarityOrder[b[1].rarity]);
      return <section key={set} className="rounded-2xl border border-[var(--surface-border)] p-3">
        <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-bold">{set}</h3><span className={muted}>{owned}/{items.length} {owned===items.length?"· Set complete":""}</span></div>
        {visible.length?<ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">{visible.map(([id,item])=>{
          const count=inventory[id]??0;
          return <li key={id} className={`${card} flex flex-col gap-1 p-3`}>
            <div className="flex items-start justify-between gap-1"><span aria-hidden="true" className={`text-2xl ${count===0?"grayscale opacity-45":""}`}>{item.icon}</span><span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${item.rarity==="Rare"?"bg-violet-500/15":item.rarity==="Uncommon"?"bg-emerald-500/10":"bg-[var(--hub-soft-surface)]"}`}>{item.rarity}</span></div>
            <p className="text-xs font-semibold sm:text-sm">{item.name}</p><p className={muted}>{count>0?`${count} earned`:"Complete quests"}</p>
          </li>;
        })}</ul>:<p className={muted}>No {filter==="earned"?"discovered":"missing"} gifts in this set.</p>}
      </section>;
    })}</div>
  </section>;
}
function Milestones({ledger}:{ledger:StudyRewardLedger}){
  const earned=MEDALS.filter(m=>ledger.medals[m.id]).length;
  const [mode,setMode]=useState<"all"|"earned"|"next">("all");
  const visible=MEDALS.filter(m=>mode==="all"||(mode==="earned")===Boolean(ledger.medals[m.id]));
  return <section className="hub-card p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold"><Trophy className="size-5 text-amber-600"/> Milestone album</h2><span className={muted}>{earned}/{MEDALS.length} earned</span></div>
    <p className="mt-1 text-xs text-secondary">One-time achievements that reward steady learning, corrections and personal goals.</p>
    <div className="mt-3"><ProgressBar value={earned} max={MEDALS.length} label="Earned milestones" color="bg-amber-500"/></div>
    <div className="mb-3 mt-4 flex flex-wrap gap-1.5">{(["all","earned","next"] as const).map(value=><button key={value} type="button" aria-pressed={mode===value} onClick={()=>setMode(value)} className={`hub-soft ${mode===value?"ring-1 ring-[var(--color-accent)]":""}`}>{value==="all"?"All medals":value==="earned"?"Earned":"To discover"}</button>)}</div>
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visible.map(m=><li key={m.id} className={`${card} flex items-start gap-3 p-3`}>
      <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--hub-soft-surface)] text-xl ${ledger.medals[m.id]?"":"grayscale opacity-55"}`}>{m.icon}</span>
      <div className="min-w-0 flex-1"><h3 className="flex flex-wrap items-center gap-1 text-sm font-semibold">{m.name}{ledger.medals[m.id]?<Check className="size-3.5 text-emerald-600" aria-label="Earned"/>:null}</h3><p className="mt-1 text-xs leading-relaxed text-secondary">{m.description}</p><p className="mt-2 text-xs font-semibold">+{m.xp} XP</p></div>
    </li>)}</ul>
    {!visible.length&&<p className="mt-2 text-sm text-secondary">No medals in this filter yet.</p>}
  </section>;
}
function Journey({ledger,now}:{ledger:StudyRewardLedger;now:number}){
  const receipts=useMemo(()=>studyXPReceipts(ledger,now),[ledger,now]),xp=studyXP(ledger,now);
  const [show,setShow]=useState(15);
  const monthly=Array.from({length:6},(_,i)=>{
    const at=new Date(now);at.setDate(1);at.setMonth(at.getMonth()-(5-i));
    const key=dayKey(+at).slice(0,7);
    return {key,label:at.toLocaleDateString("en-GB",{month:"short"}),total:receipts.filter(r=>dayKey(r.at).startsWith(key)).reduce((sum,r)=>sum+r.xp,0)};
  });
  const ceiling=Math.max(1,...monthly.map(m=>m.total));
  return <>
    <section className="hub-card p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-bold"><Compass className="size-5 text-[var(--color-accent)]"/> Your level journey</h2>
      <p className="mt-1 text-xs text-secondary">XP is permanent. It unlocks progress, not paid advantages.</p>
      <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[Math.max(1,xp.level-1),xp.level,xp.level+1,xp.level+2].filter((value,i,all)=>all.indexOf(value)===i).map(level=>{
          const n=level-1,threshold=100*n+25*n*(n-1)/2;
          return <li key={level} className={`${card} p-3 ${level===xp.level?"ring-1 ring-amber-500/55":""}`}>
            <span className="text-xs text-secondary">LEVEL {level}</span><p className="mt-1 text-sm font-bold">{xpLevel(threshold).levelTitle}</p><p className="mt-1 text-xs tabular-nums">{threshold.toLocaleString("en-GB")} XP</p>
          </li>;
        })}
      </ol>
    </section>
    <section className="hub-card p-4 sm:p-5">
      <h2 className="font-bold">XP earned by month</h2>
      <p className="mt-1 text-xs text-secondary">Actual received quest, milestone and seasonal XP. Nothing is lost in a quiet month.</p>
      <div className="mt-5 grid grid-cols-6 gap-2">{monthly.map(month=><div key={month.key} className="flex min-w-0 flex-col items-center justify-end gap-1.5">
        <span className="text-xs font-semibold tabular-nums">{month.total}</span><div className="flex h-24 w-full items-end overflow-hidden rounded-lg bg-[var(--surface-border)]"><div style={{height:(month.total/ceiling*100)+"%"}} className="w-full rounded-lg bg-emerald-500"/></div><span className={muted}>{month.label}</span>
      </div>)}</div>
      <dl className="mt-4 grid grid-cols-2 gap-2"><div className={`${card} p-3`}><dt className={muted}>Quest XP</dt><dd className="text-lg font-bold">{xp.questXP}</dd></div><div className={`${card} p-3`}><dt className={muted}>Milestones &amp; seasons XP</dt><dd className="text-lg font-bold">{xp.milestoneXP}</dd></div></dl>
    </section>
    <section className="hub-card p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-bold"><BookOpen className="size-5 text-[var(--color-accent)]"/> XP journal</h2>
      <p className="mt-1 text-xs text-secondary">Every reward is recorded once, so refreshing or replaying a completed quest won&apos;t add it again.</p>
      {receipts.length?<><ul className="mt-3 divide-y divide-[var(--surface-border)]">{receipts.slice(0,show).map(receipt=><li key={receipt.id} className="flex items-center justify-between gap-2 py-3">
        <div className="min-w-0"><p className="text-sm font-semibold">{receipt.label}</p><p className={muted}>{receipt.window??receipt.kind} · {shortDate(dayKey(receipt.at))}</p></div><span className="shrink-0 text-sm font-bold tabular-nums">+{receipt.xp} XP</span>
      </li>)}</ul>{show<receipts.length&&<button type="button" className="hub-soft mt-3" onClick={()=>setShow(value=>value+30)}>Show more history</button>}</>:<p className="mt-3 text-sm text-secondary">Your first completed quest will appear here.</p>}
    </section>
  </>;
}
export function StudyQuests({owner,rows,entries,mistakes,now,compact=false,busy=false}:Props) {
  const ledger=useStudyRewards(owner),saveFailed=useRewardSaveFailed(owner);
  const rhythm=useStudyRhythm(owner).state, today=dayKey(now), rhythmDue=rhythm.habits.filter(habit=>habitDue(habit,today)), rhythmDone=rhythmDue.filter(habit=>(rhythm.checkoffs[habit.id]??[]).includes(today)).length;
  const quests=useMemo(()=>currentQuests(ledger,{rows,entries,mistakes,now}),[ledger,rows,entries,mistakes,now]);
  const xp=studyXP(ledger,now),daily=quests.filter(q=>q.window==="daily"),weekly=quests.filter(q=>q.window==="weekly");
  const todayCount=daily.filter(q=>q.earned).length,weekCount=weekly.filter(q=>q.earned).length;
  const [view,setView]=useState<"quests"|"rhythm"|"adventures"|"collection"|"journey">("quests");
  const [period,setPeriod]=useState<QuestWindow>("daily");
  const periodInfo=periods.find(item=>item.id===period)!;
  const current=quests.filter(q=>q.window===period),spotlight=current.find(q=>q.spotlight);
  const next=daily.find(q=>!q.earned),season=seasonKey(dayKey(now)),seasonInfo=seasonLabel(season);
  const completed=todayCount===daily.length;
  if(compact)return <section className="hub-card overflow-hidden p-4 sm:p-5" aria-label="Study world quests">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-center gap-2"><div className="grid size-9 place-items-center rounded-xl bg-amber-500/10 text-amber-500"><Star className="size-5"/></div><div><h2 className="font-bold">Level {xp.level} · {xp.levelTitle}</h2><p className={muted}>{todayCount}/{daily.length} today · {weekCount}/{weekly.length} this week</p></div></div>
      <Link href={questHref} className="hub-soft inline-flex items-center gap-2">View quests <ArrowRight className="size-3.5"/></Link>
    </div>
    <div className="mt-3"><ProgressBar value={xp.lifetime-xp.levelStart} max={xp.nextLevelAt-xp.levelStart} label="XP to next level" color="bg-amber-500"/></div>
    <p className={`mt-1.5 ${muted}`}>{xp.nextLevelAt-xp.lifetime} XP to next level</p>
    <p className="mt-3 text-sm">{!owner?"Your study account is loading.":completed?"All today’s quests complete. Enjoy your garden or take a break.":next?<><strong>{next.label}.</strong> {next.description}</>:"Take small steps today."}</p>
    {owner&&(rhythmDue.length>0||rhythm.coinDays.length>0||rhythm.rests.includes(today))&&<div className="mt-3 flex flex-wrap gap-2 text-xs"><span className="rounded-lg bg-[var(--hub-soft-surface)] px-2 py-1 font-semibold">{rhythm.rests.includes(today)?"🌙 Rest day":`🌱 ${rhythmDone}/${rhythmDue.length} small goals`}</span><span className="rounded-lg bg-[var(--hub-soft-surface)] px-2 py-1 font-semibold">🍃 {coinBalance(rhythm).available} leaf coins</span>{adventureTickets(rhythm).length>0&&<span className="rounded-lg bg-[var(--hub-soft-surface)] px-2 py-1 font-semibold">🧭 {adventureTickets(rhythm).length} adventure tickets</span>}</div>}
    {saveFailed&&<p role="status" className={muted}>Could not save your reward on this device. Your previous collection is safe.</p>}
  </section>;
  return <section className="space-y-5" aria-label="Study quests and collections">
    <div className="hub-card overflow-hidden p-5 sm:p-6" style={{background:"radial-gradient(ellipse at 100% 0%, color-mix(in srgb, #4fa48a 22%, transparent), transparent 60%), var(--hub-soft-surface)"}}>
      <div className="grid items-center gap-5 lg:grid-cols-[1fr_1fr]">
        <div><div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-secondary"><Leaf className="size-4"/><span>MY STUDY WORLD</span></div>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Quests &amp; collections</h1>
          <p className="mt-1 max-w-[45ch] text-sm leading-relaxed text-secondary">Choose little goals. Build a daily rhythm, earn XP and discover little adventures without rushing or losing progress.</p>
          <div className="mt-4 flex flex-wrap gap-2"><Link href={gardenHref} className="hub-soft inline-flex items-center gap-2"><Flower2 className="size-4"/>Garden</Link><Link href={rewardsHref} className="hub-soft inline-flex items-center gap-2"><Gift className="size-4"/>Rewards</Link><Link href={leagueHref} className="hub-soft inline-flex items-center gap-2"><Trophy className="size-4"/>Study League</Link></div>
        </div>
        <XPLevelHero ledger={ledger} now={now}/>
      </div>
    </div>
    {!owner?<div className="hub-card p-4 text-sm text-secondary">Loading your personal collection…</div>:null}
    {saveFailed&&<div className="hub-card p-4 text-sm" role="status">This browser could not save your latest reward. Previously saved gifts are still available.</div>}
    <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-strong)] p-1" aria-label="Study reward views">
      {(["quests","rhythm","adventures","collection","journey"] as const).map(item=><button key={item} type="button" aria-pressed={view===item} onClick={()=>setView(item)} className={`min-h-11 flex-1 rounded-lg px-3 py-2 text-sm font-semibold sm:flex-none ${view===item?"bg-[var(--hub-soft-surface)] shadow-sm":"text-secondary"}`}>{item==="quests"?"Quests":item==="rhythm"?"Daily rhythm":item==="adventures"?"Trails & shop":item==="collection"?"Collections":"XP journey"}</button>)}
    </div>
    {view==="quests"?<>
      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Quest periods">
        {periods.map(item=>{
          const goals=quests.filter(q=>q.window===item.id),done=goals.filter(q=>q.earned).length;
          return <button key={item.id} type="button" aria-pressed={period===item.id} onClick={()=>setPeriod(item.id)} className={`rounded-xl border border-[var(--surface-border)] p-3 text-left ${period===item.id?"bg-[var(--hub-soft-surface)] ring-1 ring-[var(--color-accent)]":"bg-[var(--surface-strong)]"}`}>
            <div className="flex items-center justify-between gap-1"><span className="text-sm font-bold">{item.label}</span><ChevronRight className="size-3.5 text-secondary"/></div><p className={`mt-1 ${muted}`}>{done}/{goals.length} complete</p><div className="mt-2"><ProgressBar value={done} max={goals.length} label={item.label+" quests completed"}/></div>
          </button>;
        })}
      </nav>
      {spotlight&&<section className="hub-card p-4 sm:p-5" aria-label="Choose your quest style">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="flex items-center gap-2 font-bold"><Sparkles className="size-5 text-amber-500"/> Personal spotlight</h2><p className="mt-1 text-xs text-secondary">Choose the goal that suits your study. A completed spotlight stays complete; changing style cannot earn it twice.</p></div><span className="rounded-full border border-[var(--surface-border)] px-3 py-1 text-xs font-bold">+{spotlight.xp} XP</span></div>
        <label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold">Quest style
          <select className="min-h-11 w-full rounded-xl border border-[var(--surface-border-strong)] bg-[var(--hub-soft-surface)] px-3 text-sm sm:w-auto" value={ledger.questStyle??"balanced"} disabled={!owner} onChange={event=>{if(owner)chooseStudyQuestStyle(owner,event.target.value as NonNullable<StudyRewardLedger["questStyle"]>,{rows,entries,mistakes,now});}}>
            {QUEST_STYLES.map(style=><option key={style.id} value={style.id}>{style.label} · {style.description}</option>)}
          </select>
        </label>
        <p className="mt-2 text-xs text-secondary">{spotlight.earned?`This spotlight was earned with the ${QUEST_STYLES.find(style=>style.id===spotlight.style)?.label} goal.`:spotlight.description}</p>
      </section>}
      <section className="hub-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="flex items-center gap-2 font-bold"><CalendarDays className="size-5 text-emerald-600"/>{periodInfo.heading}</h2><p className="mt-1 text-xs text-secondary">{periodInfo.description}</p></div><span className="rounded-full border border-[var(--surface-border)] px-3 py-1 text-xs font-bold">{periodEnd(period,now)}</span></div>
        <p className="mb-3 text-xs text-secondary">{busy?"Busy week is on. One small step is plenty.":"Complete whichever goals fit your day. None are compulsory."} Rest days never cost you XP or gifts.</p>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{current.map(quest=><QuestCard key={quest.grantId} quest={quest}/>)}</ul>
      </section>
      <section className="hub-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"><div><h2 className="font-bold">Seasonal keepsake</h2><p className="mt-1 text-sm text-secondary">Study on three days this season to discover {seasonInfo?.label.toLowerCase()??"a new collectible"} and earn 40 XP.</p></div><span className="flex min-w-36 items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] p-3 text-sm font-semibold"><span aria-hidden="true" className="text-2xl">{seasonInfo?.icon}</span>{ledger.seasons[season]?"Collected":"To discover"}</span></section>
    </>:view==="rhythm"?<DailyRhythm owner={owner} rows={rows} now={now} busy={busy}/>:view==="adventures"?<CompanionAdventures owner={owner} now={now}/>:view==="collection"?<>
      <GiftCollection ledger={ledger}/>
      <section className="hub-card p-4 sm:p-5"><h2 className="flex items-center gap-2 font-bold"><BookOpen className="size-5 text-emerald-600"/> Seed encyclopaedia</h2><p className="mt-1 text-xs text-secondary">Garden seeds that grow with your study days.</p>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{gardenSeeds.map(seed=>{
          const unlocked=ledger.records.studiedDays>=seed.days;
          return <li key={seed.id} className={`${card} p-3`}>
            <div className="relative mb-2 grid h-14 place-items-center overflow-hidden rounded-lg" style={{background:`color-mix(in srgb, ${seed.bloom} 20%, var(--hub-soft-surface))`}}><svg width="52" height="48" viewBox="0 0 52 48" aria-hidden="true"><path d="M26 46 Q24 28 26 17" stroke={seed.leaf} strokeWidth="3" fill="none"/><ellipse cx="18" cy="29" rx="9" ry="4" transform="rotate(25 18 29)" fill={seed.leaf}/><ellipse cx="34" cy="35" rx="8" ry="4" transform="rotate(-28 34 35)" fill={seed.edge}/><circle cx="20" cy="13" r="7" fill={seed.bloom}/><circle cx="31" cy="13" r="7" fill={seed.bloom}/><circle cx="25" cy="21" r="7" fill={seed.shade}/><circle cx="26" cy="15" r="4" fill={seed.centre}/></svg>{!unlocked&&<Lock className="absolute right-1.5 top-1.5 size-3.5 text-secondary"/>}</div>
            <p className="text-xs font-semibold">{seed.name}</p><p className={`mt-1 ${muted}`}>{unlocked?"Discovered":`${seed.days} study days`}</p>
          </li>;
        })}</ul>
      </section>
      <Milestones ledger={ledger}/>
      <section className="hub-card p-4 sm:p-5"><h2 className="font-bold">Personal records</h2><dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{([
        ["Study days",ledger.records.studiedDays],["Most active days in a week",ledger.records.daysInWeek],["Logged papers",ledger.records.papers],["Marked questions",ledger.records.questions],["Different mistakes reviewed",ledger.records.reviews],["Completed calendar blocks",ledger.records.completedPlans],["Subjects studied",ledger.records.subjects],
      ] as const).map(([label,value])=><div key={label} className={`${card} p-3`}><dd className="text-xl font-bold tabular-nums">{value}</dd><dt className={muted}>{label}</dt></div>)}</dl></section>
      <section className="hub-card p-4 sm:p-5"><h2 className="font-bold">Seasonal keepsakes</h2>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.keys(ledger.seasons).sort().reverse().map(id=>{const item=seasonLabel(id);return item?<li key={id} className={`${card} p-3`}><span aria-hidden="true" className="text-2xl">{item.icon}</span><p className="mt-1 text-sm font-semibold">{item.label}</p><p className={muted}>{item.year} · +40 XP</p></li>:null;})}</ul>
        {!Object.keys(ledger.seasons).length&&<p className="mt-2 text-sm text-secondary">Your first keepsake will appear after three study days in a season.</p>}
      </section>
    </>:<Journey ledger={ledger} now={now}/>}
    <section className="hub-card flex flex-wrap items-center justify-between gap-3 p-4"><div><h2 className="text-sm font-semibold">Grow together</h2><p className="mt-1 text-xs text-secondary">Private Canopy groups can work on cooperative challenges without comparing hours.</p></div><Link href="/hub?view=canopy" className="hub-soft inline-flex items-center gap-1.5">Open Canopy <ArrowRight className="size-3.5"/></Link></section>
    <p className="text-center text-xs leading-relaxed text-secondary">Personal XP and gifts are saved in this browser. They are not verification for public rankings or prizes.</p>
  </section>;
}
