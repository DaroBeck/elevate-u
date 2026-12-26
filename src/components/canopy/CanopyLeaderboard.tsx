"use client";

import { LockKeyhole, Trophy } from "lucide-react";
import { useId, useState, useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { rankCanopyMembers, type CanopyRankingPeriod, type GroupStudy } from "@/lib/canopyStudy";

const seatName=(seat:number,you:boolean)=>you?"You":seat===1?"Host":`Study buddy ${seat-1}`;
export type SeatNamer=(seat:number,you:boolean)=>string;
// Nicknames for group members stay on this browser: only you see them, and nothing is sent to the group.
const nicknameKey=(room:string,owner:string)=>"elevateu:canopy-nicknames:v1:"+room+(owner==="visitor"?"":":"+encodeURIComponent(owner));
const nicknameEvent="elevateu:canopy-nicknames";
function nicknameSubscribe(callback:()=>void) {
  window.addEventListener("storage",callback);window.addEventListener(nicknameEvent,callback);
  return ()=>{window.removeEventListener("storage",callback);window.removeEventListener(nicknameEvent,callback);};
}
export function useNicknames(room:string) {
  const owner=useAccountOwner();
  const raw=useSyncExternalStore(nicknameSubscribe,()=>{try{return owner?localStorage.getItem(nicknameKey(room,owner))??"{}":"{}";}catch{return "{}";}},()=>"{}");
  let names:Record<string,string>={};
  try{const value:unknown=JSON.parse(raw);if(value&&typeof value==="object"&&!Array.isArray(value))names=Object.fromEntries(Object.entries(value).filter(([,v])=>typeof v==="string"&&v.length<=20)) as Record<string,string>;}catch{/* none saved */}
  const name:SeatNamer=(seat,you)=>you?"You":names[seat]?.trim()||seatName(seat,false);
  function rename(seat:number,value:string) {
    const next:Record<string,string>={...names,[seat]:value.slice(0,20)};
    if(!value.trim())delete next[seat];
    try{if(owner)localStorage.setItem(nicknameKey(room,owner),JSON.stringify(next));window.dispatchEvent(new Event(nicknameEvent));}catch{/* optional */}
  }
  return {names,name,rename};
}
export const formatCanopyTime=(seconds:number)=>{
  const mins=Math.floor(seconds/60), hours=Math.floor(mins/60);
  return hours ? `${hours}h ${mins % 60}m` : mins ? `${mins} min` : `${seconds}s`;
};

export function CanopyLeaderboard({totals,room,groupName}:{totals:GroupStudy["totals"];room:string;groupName?:string}) {
  const heading=useId();
  const {names,name,rename}=useNicknames(room);
  const [editing,setEditing]=useState(false);
  const [period,setPeriod]=useState<CanopyRankingPeriod>("week");
  const ranked=rankCanopyMembers(totals,period);
  const longest=ranked[0]?.seconds ?? 1;
  return <section className="hub-card min-w-0 p-5" aria-labelledby={heading}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 id={heading} className="flex items-center gap-2 text-lg font-bold"><Trophy className="size-5 text-emerald-600" aria-hidden="true"/> Group leaderboard</h3>
        {groupName&&<p className="mt-1 break-words text-sm font-medium">{groupName}</p>}
      </div>
      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--surface-border)] px-2.5 py-1 text-xs font-semibold"><LockKeyhole className="size-3" aria-hidden="true"/> For members</span>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <div className="inline-flex rounded-xl border border-[var(--surface-border)] p-1" role="group" aria-label="Leaderboard period">
        {([["today","Today"],["week","This week"]] as const).map(([key,label])=><button key={key} type="button" className={"min-h-11 rounded-lg px-3 text-xs font-semibold "+(period===key?"bg-emerald-500/15 text-foreground":"text-secondary hover:bg-primary-light")} aria-pressed={period===key} onClick={()=>setPeriod(key)}>{label}</button>)}
      </div>
      {totals.some(row=>!row.you)&&<button type="button" className="hub-link min-h-11 text-xs" aria-expanded={editing} onClick={()=>setEditing(!editing)}>{editing?"Done":"Nicknames"}</button>}
    </div>
    {editing&&<div className="mt-3 grid gap-2 rounded-xl border border-[var(--surface-border)] p-3">
      {totals.filter(row=>!row.you).map(row=><label key={row.seat} className="flex flex-wrap items-center justify-between gap-2 text-xs">{seatName(row.seat,false)}
        <input className="min-h-11 w-40 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary-light px-2 text-sm" maxLength={20} placeholder="Add a nickname" defaultValue={names[row.seat]??""} onBlur={e=>rename(row.seat,e.target.value)}/>
      </label>)}
      <p className="text-xs text-secondary">Nicknames stay in this browser. Other members won’t see them.</p>
    </div>}
    {!ranked.length ? <p className="mt-4 rounded-xl border border-dashed border-[var(--surface-border)] p-4 text-sm text-secondary">No one has shared finished study time {period==="today"?"today":"this week"}.</p>
      : <ol className="mt-4 grid gap-2" aria-label={period==="today"?"Today’s ranks":"This week’s ranks"}>
        {ranked.map(row=><li key={row.seat} className={"grid grid-cols-[1.5rem_2rem_minmax(0,1fr)] items-center gap-2 rounded-xl border px-2 py-2.5 sm:gap-3 sm:px-3 "+(row.you?"border-emerald-500/30 bg-emerald-500/5":"border-[var(--surface-border)]")}>
          <span className="text-center text-xs font-bold tabular-nums text-secondary" aria-label={`Rank ${row.rank}`}>{row.rank}</span>
          <span aria-hidden="true" className={"grid size-8 place-items-center rounded-full text-xs font-bold "+(["bg-emerald-500/15","bg-fuchsia-500/15","bg-sky-500/15","bg-amber-500/15"][row.seat%4])}>{row.you?"Y":row.seat===1?"H":`S${row.seat-1}`}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs"><strong className="min-w-0 break-words text-sm">{name(row.seat,row.you)}</strong><span className="shrink-0 font-semibold tabular-nums">{formatCanopyTime(row.seconds)}</span></div>
            <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-primary-light"><div className="h-full rounded-full bg-emerald-500" style={{width:`${Math.max(2,100*row.seconds/longest)}%`}}/></div>
          </div>
        </li>)}
      </ol>}
    <p className="mt-3 text-xs leading-relaxed text-secondary">Only finished sessions shared with this group appear here. Private logs stay off the board. {period==="today"?"Resets at midnight":"Resets on Monday"} (UK time).</p>
  </section>;
}
