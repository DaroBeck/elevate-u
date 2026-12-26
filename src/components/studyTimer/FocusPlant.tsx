"use client";

import Link from "next/link";
import {Check,Sprout} from "lucide-react";
import {forestSpecies,growthProgress,type Planting} from "@/lib/focusPlant";
import {TreeShape} from "@/components/hub/ForestArt";

export function PlantPicture({species,stage=4,className=""}:{species:number;stage?:number;className?:string}){
  return <svg aria-hidden="true" className={className} viewBox="0 0 160 120" fill="none">
    <circle cx="115" cy="24" r="13" fill="#f9dca0" opacity=".7"/>
    <path d="M12 87Q35 75 58 83T102 80T150 88L150 103Q80 117 12 103Z" fill="#83ae78" opacity=".28"/>
    <ellipse cx="80" cy="99" rx="49" ry="11" fill="#a67858" opacity=".24"/>
    <ellipse cx="80" cy="96" rx="32" ry="7" fill="#ad8c64" opacity=".7"/>
    {stage===0?<><ellipse cx="80" cy="94" rx="5" ry="3.5" fill="#93643f"/><path d="M78 93l4-2" stroke="#e3c297" strokeWidth="1.5"/></>:stage===1?<><path d="M80 95V75" stroke="#408459" strokeWidth="3" strokeLinecap="round"/><path d="M80 81Q62 81 63 69Q76 68 80 81ZM80 85Q96 81 98 72Q83 73 80 85Z" fill="#6bb57f"/></>:<g transform={`translate(80 94) scale(${stage===2?.85:stage===3?1.24:1.65})`}><TreeShape species={species} size={3} x={0} y={0}/></g>}
    {stage>=4&&<g stroke="#e6bd65" strokeWidth="2" strokeLinecap="round"><path d="M40 43v8m-4-4h8M121 60v8m-4-4h8"/></g>}
  </svg>;
}
export function PlantPicker({species,automatic,onChange,goalMinutes,onGoalChange,stopwatch,compact=false}:{species:number|undefined;automatic:number;onChange:(n:number|undefined)=>void;goalMinutes:number;onGoalChange:(n:number)=>void;stopwatch:boolean;compact?:boolean}){
  if(compact)return <div className="mt-3 rounded-xl border border-[var(--surface-border)] p-2 text-left">
    <label className="text-xs font-semibold flex flex-wrap items-center gap-2"><Sprout size={16} aria-hidden/> Plant a tree <select aria-label="Choose tree species" className="min-h-10 flex-1 bg-[var(--surface)] rounded-lg border border-[var(--surface-border)] p-1" value={species??"auto"} onChange={e=>onChange(e.target.value==="auto"?undefined:Number(e.target.value))}><option value="auto">Match subject</option>{forestSpecies.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
    {stopwatch&&<label className="mt-2 flex flex-wrap items-center gap-2 text-xs">Plant after <select className="min-h-9 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] p-1" value={goalMinutes} onChange={e=>onGoalChange(Number(e.target.value))}>{[5,10,15,25,45,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>}
  </div>;
  return <fieldset className="rounded-2xl border border-[var(--surface-border)] p-3 sm:p-4">
    <legend className="px-2 font-semibold flex items-center gap-2"><Sprout size={19} aria-hidden/> Grow something today</legend>
    <p className="text-sm text-secondary">Choose a seed for this study session. Your plant grows with active focus time, not time spent paused. Your previous trees are always safe.</p>
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
      <button type="button" aria-pressed={species===undefined} onClick={()=>onChange(undefined)} className="garden-choice flex flex-col items-center rounded-xl border border-[var(--surface-border)] px-2 py-2 text-xs font-semibold"><PlantPicture species={automatic} className="w-20 max-w-full"/><span>Match subject</span>{species===undefined&&<Check size={14} aria-hidden/>}</button>
      {forestSpecies.map((name,i)=><button type="button" key={name} aria-pressed={species===i} onClick={()=>onChange(i)} className="garden-choice flex flex-col items-center rounded-xl border border-[var(--surface-border)] px-2 py-2 text-xs font-semibold"><PlantPicture species={i} className="w-20 max-w-full"/><span>{name}</span>{species===i&&<Check size={14} aria-hidden/>}</button>)}
    </div>
    {stopwatch?<label className="mt-3 flex flex-wrap items-center gap-2 text-sm">Grow after <select className="min-h-11 rounded-lg bg-[var(--surface)] border border-[var(--surface-border)] px-2" value={goalMinutes} onChange={e=>onGoalChange(Number(e.target.value))}>{[5,10,15,25,45,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select><span className="text-xs text-secondary">Keep studying beyond your goal if you like.</span></label>:<p className="mt-3 text-xs text-secondary">Your plant matures when the first full focus interval is complete. Additional study can grow a bigger tree.</p>}
  </fieldset>;
}

export function GrowingPlant({plant,activeMs,paused,onBreak=false,compact=false}:{plant:Planting;activeMs:number;paused:boolean;onBreak?:boolean;compact?:boolean}){
  const {progress,stage}=growthProgress(plant,activeMs),name=forestSpecies[plant.species];
  return <div className={`rounded-2xl border border-[var(--surface-border)] bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent text-center ${compact?"p-2":"p-4"}`}>
    <PlantPicture className={`mx-auto ${compact?"h-20":"h-32 sm:h-40"} w-auto`} species={plant.species} stage={stage}/>
    <p className="font-semibold text-sm">{progress===1?`${name} ready to plant`:onBreak?`${name} resting`:paused?`${name} paused`:`${name} growing`}</p>
    <progress className="mt-2 w-full max-w-60 accent-emerald-600" max={1} value={progress} aria-label={`${name} growth`}/>
    <p className="text-xs text-secondary">{Math.floor(progress*100)}% · {progress===1?"Finish & log to keep your tree":`${Math.ceil((plant.goalMs-Math.max(0,activeMs))/60000)} min of active focus left`}</p>
    {!compact&&onBreak&&<div className="mt-2 text-xs text-secondary">Your focus is banked. Stand up, relax your eyes, drink some water or take a few slow breaths.</div>}
  </div>;
}
export function PlantReceiptCard({species,grown,saved,onOpen}:{species:number;grown:boolean;saved:boolean;onOpen:()=>void}){
  return <aside className="rounded-xl border border-[var(--surface-border)] bg-emerald-500/5 p-3 flex items-center gap-2">
    <PlantPicture species={species} stage={grown&&saved?4:1} className="size-20 shrink-0"/>
    <div className="min-w-0"><p className="font-bold text-sm">{grown&&saved?`${forestSpecies[species]} planted!`:"Your seed is waiting"}</p><p className="text-xs text-secondary">{grown&&saved?"This session has a tree in your forest.":"You stopped before your planting goal. Your previous trees are safe; start afresh whenever you’re ready."}</p>{grown&&saved&&<Link className="hub-link text-xs mt-1" href="/hub?view=garden#garden-forest" onClick={onOpen}>See your forest</Link>}</div>
  </aside>;
}
