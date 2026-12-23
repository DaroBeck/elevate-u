"use client";

import Link from "next/link";
import { useEffect,useState } from "react";
import { ShieldCheck,Trophy,Medal,Users,ArrowRight,LockKeyhole,Flame } from "lucide-react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { useStudyRewards } from "@/components/hub/studyRewardsStorage";
import { studyXP } from "@/lib/studyRewards";
import { LEAGUE_FOCUS_XP,LEAGUE_RECALL_XP,LEAGUE_MAX_DAY,rankLeague,type LeaguePeriod,type LeagueResponse } from "@/lib/studyLeague";

const card="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-6";
const action="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] px-4 py-2 text-sm font-semibold hover:border-accent";
const primary=action+" bg-[var(--site-action)] text-white";
const samples=[{alias:"Fern A4D17B82",xp:280,you:false},{alias:"Maple 2AE8C119",xp:260,you:false},{alias:"Willow E17A2BCD",xp:260,you:false},{alias:"Linden 812D2BB1",xp:220,you:false},{alias:"Aster 71AD19CE",xp:180,you:false}];

export function StudyLeaguePanel(props:{preview?:boolean;now:number}){
  const owner=useAccountOwner();
  return <StudyLeagueInside key={owner??"loading"} owner={owner} {...props}/>;
}
function StudyLeagueInside({preview=false,now,owner}:{preview?:boolean;now:number;owner:string|null}){
  const ledger=useStudyRewards(owner);
  const xp=studyXP(ledger,now);
  const [period,setPeriod]=useState<LeaguePeriod>("month");
  const [data,setData]=useState<LeagueResponse>();
  const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[note,setNote]=useState("");
  const [demo,setDemo]=useState(false),[confirmJoin,setConfirmJoin]=useState(false);
  useEffect(()=>{const controller=new AbortController();
    const load=async()=>{try{const res=await fetch(`/api/study-league?period=${period}`,{cache:"no-store",signal:controller.signal});const value=await res.json() as LeagueResponse;if(!controller.signal.aborted)setData(value);}
      catch{if(!controller.signal.aborted)setData({available:false,reason:"setup"});}finally{if(!controller.signal.aborted)setLoading(false);}};
    queueMicrotask(()=>{if(!controller.signal.aborted){setLoading(true);setData(undefined);setConfirmJoin(false);setNote("");void load();}});
    return()=>controller.abort();
  },[period,owner]);
  async function change(join:boolean){
    if(saving)return;setSaving(true);setNote("");
    try{const res=await fetch("/api/study-league",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:join?"join":"leave"})});const result=await res.json();if(!res.ok||!result.saved)throw new Error(result.error??"The league is not ready on this deployment.");
      const updated=await fetch(`/api/study-league?period=${period}`,{cache:"no-store"}).then(r=>r.json()) as LeagueResponse;
      setData(updated);setDemo(false);setConfirmJoin(false);setNote(join?"You joined using a generated alias.":"You left the league. Your name and ranking are no longer shown.");
    }catch(error){setNote(error instanceof Error?error.message:"Couldn’t save your choice.");}finally{setSaving(false);}
  }
  const actual=data?.available&&data.joined;
  const rows=demo?rankLeague(samples.map(row=>({...row,xp:period==="week"?Math.floor(row.xp/20)*10:row.xp}))):actual?data.rows:[];
  return <section className="space-y-4" aria-label="Study World league">
    <div className={card+" overflow-hidden"} style={{background:"radial-gradient(ellipse at 90% 0%, color-mix(in srgb, #b287dc 20%, transparent), transparent 65%), var(--surface)"}}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.15em] text-accent"><Flame size={16}/>Your Study World XP</p><h2 className="mt-2 text-3xl font-bold tabular-nums">{xp.lifetime.toLocaleString("en-GB")} XP</h2><p className="mt-1 text-sm text-secondary">Level {xp.level} · {xp.levelTitle}</p></div>
        <Link href="/hub?view=quests" className={action}>Open quests <ArrowRight size={16}/></Link>
      </div>
      <progress aria-label="XP to next level" className="mt-4 h-3 w-full accent-violet-500" max={1} value={Math.max(0,Math.min(1,xp.levelProgress))}/>
      <p className="mt-2 text-xs text-secondary">{xp.monthly.toLocaleString("en-GB")} XP this month · Personal progression is private and saved on this browser.</p>
    </div>
    <div className={card}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="flex items-center gap-2 text-xl font-bold"><Trophy className="text-amber-500" size={22}/>Study League</h2><p className="mt-1 max-w-xl text-sm text-secondary">A friendly, opt-in ranking based on two verified daily study quests. Extra hours and paid membership never buy extra entries or league points.</p></div><div className="inline-flex flex-wrap rounded-full border border-[var(--surface-border)] p-1" role="group" aria-label="Leaderboard period">{(["month","week"] as const).map(v=><button key={v} className={`rounded-full px-3 py-2 text-xs font-semibold ${period===v?"bg-[var(--site-action)] text-white":"text-secondary"}`} type="button" aria-pressed={period===v} onClick={()=>{setPeriod(v);setDemo(false);}}>{v==="month"?"This month":"This week"}</button>)}</div></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2"><div className="rounded-xl border border-[var(--surface-border)] p-3"><p className="font-bold">+{LEAGUE_RECALL_XP} XP · Recall quest</p><p className="mt-1 text-xs text-secondary">3 distinct first-correct, server-marked Subject Mastery questions in a day.</p></div><div className="rounded-xl border border-[var(--surface-border)] p-3"><p className="font-bold">+{LEAGUE_FOCUS_XP} XP · Focus quest</p><p className="mt-1 text-xs text-secondary">10 minutes of completed, explicitly shared Canopy timer study in a day.</p></div></div>
      <p className="mt-3 text-xs text-secondary">Maximum {LEAGUE_MAX_DAY} league XP per UK calendar day. The board only counts activity recorded server-side after joining; it never trusts edited browser totals. Your personal XP and other quests are kept separate.</p>
      {loading?<p className="mt-4 text-sm text-secondary" role="status">Checking league availability…</p>:data?.available&&!data.joined?<div className="mt-4 rounded-xl border border-[var(--surface-border)] p-4"><p className="flex gap-2 text-sm font-bold"><ShieldCheck size={18}/>Private until you choose to join.</p><p className="mt-1 text-sm text-secondary">If you join, the league shows a generated alias and your verified XP, not your real name, subjects, ages, or study notes. Leave any time.</p>{!confirmJoin?<button className={primary+" mt-3"} type="button" onClick={()=>setConfirmJoin(true)}>Choose to join</button>:<div className="mt-3 flex flex-wrap gap-2"><button className={primary} disabled={saving} type="button" onClick={()=>void change(true)}>Confirm joining</button><button className={action} type="button" onClick={()=>setConfirmJoin(false)}>Cancel</button></div>}</div>:actual?<div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--surface-border)] p-3"><div><strong>{data.alias}</strong><p className="text-xs text-secondary">{data.own?`Rank ${data.own.rank} · ${data.own.xp} XP`:'No verified league XP earned yet'}</p></div><button type="button" className={action} disabled={saving} onClick={()=>void change(false)}>Leave league</button></div>:<div className="mt-4 rounded-xl border border-dashed border-[var(--surface-border)] p-4"><p className="flex items-center gap-2 font-semibold"><LockKeyhole size={18}/>Study League is not open yet</p><p className="mt-1 text-sm text-secondary">{data?.available===false&&data.reason==="sign-in"?"Sign in when league registration is available.":"Verified leaderboard storage has not been enabled on this deployment. Personal XP and all cosmetic rewards still work."}</p></div>}
      {note&&<p className="mt-3 text-sm text-secondary" role="status">{note}</p>}
      {preview&&!actual&&<label className="mt-4 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={demo} onChange={e=>setDemo(e.target.checked)}/>Show a sample ranking (illustration only)</label>}
      {demo&&<p className="mt-2 text-xs font-bold uppercase tracking-wide text-amber-600">Example data · no real students or prizes</p>}
      {rows.length>0&&<ol className="mt-4 divide-y divide-[var(--surface-border)] overflow-hidden rounded-xl border border-[var(--surface-border)]">{rows.map(row=><li key={row.alias} className={`flex items-center justify-between gap-3 p-3 sm:p-4 ${row.you?"bg-accent/10":""}`}><span className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--surface-strong)] font-bold tabular-nums">{row.rank<=3?<Medal size={19} className="text-amber-500" aria-label={`Rank ${row.rank}`}/>:row.rank}</span><span className="break-words font-semibold">{row.rank}. {row.alias}{row.you&&<small className="ml-2 text-accent">You</small>}</span></span><strong className="shrink-0 tabular-nums">{row.xp} XP</strong></li>)}</ol>}
      {actual&&!rows.length&&<p className="mt-4 rounded-xl border border-[var(--surface-border)] p-4 text-sm text-secondary">No verified scores yet for this period.</p>}
      <Link href="/hub?view=canopy" className={action+" mt-4"}><Users size={18}/>Private Canopy group leagues</Link>
    </div>
  </section>;
}
