"use client";

import Link from "next/link";
import { useState } from "react";
import { Trees, ChevronLeft, ChevronRight } from "lucide-react";
import { forestSpecies, forestSummary, forestTrees, forestPeriod, treeSubjectKey, type ForestRange, type ForestTree } from "@/lib/forest";
import { formatStudyTime, type HubActivity } from "@/lib/hubActivity";
import type { GroveTree } from "@/lib/garden";

import {TreeShape} from "./ForestArt";

const ranges: [ForestRange, string][] = [["day", "Today"], ["week", "This week"], ["month", "This month"], ["all", "All time"]];
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

/** A Forest-style plot: every focus session grows a tree, sized by how long you stayed. */
export function Forest({ rows, now, grove, savedTrees = [] }: { rows: HubActivity[]; now: number; grove: readonly GroveTree[]; savedTrees?: readonly ForestTree[] }) {
  const [range, setRange] = useState<ForestRange>("week");
  const [page, setPage] = useState(0);
  const [offset,setOffset]=useState(0),[subject,setSubject]=useState(""),[species,setSpecies]=useState(""),[source,setSource]=useState<"all"|"personal"|"together">("all");
  const [visibleRecords,setVisibleRecords]=useState(12);
  const {from,to}=forestPeriod(range,now,offset);
  const all=[...new Map([...savedTrees, ...forestTrees(rows, now)].map(tree=>[tree.id,tree])).values()].filter(t=>t.at<=now);
  const subjects=forestSummary(all).subjects;
  const own = source==="together"?[]:all.filter(t => t.at>=from&&t.at<to&&(!subject||treeSubjectKey(t)===subject)&&(!species||String(t.species)===species));
  const shared: (ForestTree & { together: true; room: string })[] = (source==="personal"||subject||species?[]:grove.filter(t => t.at >= from && t.at < to))
    .map(t => ({ id: "g:" + t.id, at: t.at, minutes: 0, size: 3, subject: "With " + t.name, species: 0, together: true, room: t.name }));
  const ordered = [...own, ...shared].sort((a, b) => a.at - b.at);
  const pages = Math.max(1, Math.ceil(ordered.length / 144)), currentPage = Math.min(page, pages - 1);
  const end = ordered.length - currentPage * 144;
  const trees = ordered.slice(Math.max(0,end-144),end);
  const summary = forestSummary(own);
  const varieties=forestSpecies.map((name,index)=>({name,index,count:all.filter(t=>t.species===index).length}));
  const reset=()=>{setPage(0);setVisibleRecords(12);};
  const oldest=[...all,...grove].reduce((oldest,t)=>Math.min(oldest,t.at),now);
  const canGoBack=from>oldest;
  const n = Math.max(4, Math.ceil(Math.sqrt(trees.length + 1)));
  const w = 34, h = 19, width = n * w + 40, top = 52, height = top + n * h + 26;
  const cell = (i: number, j: number) => ({ x: width / 2 + (i - j) * w / 2, y: top + (i + j) * h / 2 });
  // Fill the plot from the back corner forward so later trees stand in front.
  const slots = Array.from({ length: n * n }, (_, k) => k).map(k => [k % n, Math.floor(k / n)] as const).sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
  const label = trees.length ? `${trees.length} ${trees.length === 1 ? "tree" : "trees"} in your forest ${ranges.find(r => r[0] === range)?.[1].toLowerCase()}` : "An empty plot waiting for your first tree";
  return <section className="hub-card overflow-hidden p-4 sm:p-6" aria-labelledby="garden-forest">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 id="garden-forest" className="flex items-center gap-2 font-bold"><Trees className="size-5 text-emerald-500" aria-hidden /> Your forest</h3>
        <p className="mt-1 text-sm text-secondary">Finish your planting goal to keep a tree. Earlier focus sessions and timed papers of ten minutes or more still count. Longer completed sessions grow larger trees.</p>
      </div>
      <div role="group" aria-label="Forest range" className="flex flex-wrap gap-1 rounded-full border border-[var(--surface-border)] p-1 text-sm">
        {ranges.map(([id, name]) => <button key={id} type="button" aria-pressed={range === id} onClick={() => {setRange(id);setOffset(0);reset();}}
          className="min-h-9 rounded-full px-3 font-semibold aria-pressed:bg-accent aria-pressed:text-primary">{name}</button>)}
      </div>
    </div>
    <div className="mt-3 flex flex-wrap gap-2 items-end">
      <label className="text-xs font-semibold flex-1 min-w-28">Subject<select aria-label="Filter forest by subject" className="hub-soft w-full mt-1" value={subject} onChange={e=>{setSubject(e.target.value);setSource("personal");reset();}}><option value="">All subjects</option>{subjects.map(s=><option key={s.key} value={s.key}>{s.subject}{s.key.startsWith("/")?" · "+s.key.split("/")[1].toUpperCase()+" · "+s.key.split("/")[3].toUpperCase():""}</option>)}</select></label>
      <label className="text-xs font-semibold flex-1 min-w-28">Species<select className="hub-soft w-full mt-1" aria-label="Filter forest by species" value={species} onChange={e=>{setSpecies(e.target.value);setSource("personal");reset();}}><option value="">All trees</option>{forestSpecies.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>
      <label className="text-xs font-semibold flex-1 min-w-28">Forest type<select className="hub-soft w-full mt-1" value={source} onChange={e=>{setSource(e.target.value as typeof source);setSubject("");setSpecies("");reset();}}><option value="all">All trees</option><option value="personal">Personal focus</option><option value="together">Grown together</option></select></label>
      <Link className="hub-primary" href="/hub?view=focus">Plant a tree</Link>
    </div>
    {range!=="all"&&<div className="mt-3 flex flex-wrap justify-between items-center gap-2"><button type="button" className="hub-soft" disabled={!canGoBack} onClick={()=>{setOffset(o=>o-1);reset();}}><ChevronLeft size={16}/> Earlier period</button><span className="text-sm font-semibold">{offset===0?ranges.find(r=>r[0]===range)?.[1]:date.format(from)+(range==="day"?"":" – "+date.format(to-1))}</span><button type="button" className="hub-soft" disabled={offset===0} onClick={()=>{setOffset(o=>Math.min(0,o+1));reset();}}>Later period <ChevronRight size={16}/></button></div>}
    <div className="forest-plot mt-4 rounded-2xl">
      <svg role="img" aria-label={label} viewBox={`0 0 ${width} ${height}`} className="mx-auto block h-auto w-full max-w-[38rem]">
        <path d={`M${width / 2} ${top - h / 2}L${width / 2 + n * w / 2} ${top + n * h / 2 - h / 2}L${width / 2} ${top + n * h - h / 2}L${width / 2 - n * w / 2} ${top + n * h / 2 - h / 2}Z`} fill="#7fb069" />
        <path d={`M${width / 2 - n * w / 2} ${top + n * h / 2 - h / 2}L${width / 2} ${top + n * h - h / 2}L${width / 2 + n * w / 2} ${top + n * h / 2 - h / 2}v12L${width / 2} ${top + n * h - h / 2 + 12}L${width / 2 - n * w / 2} ${top + n * h / 2 - h / 2 + 12}Z`} fill="#8a6142" />
        {slots.map(([i, j], k) => { const { x, y } = cell(i, j); return <path key={k} d={`M${x} ${y - h / 2}l${w / 2} ${h / 2}-${w / 2} ${h / 2}-${w / 2}-${h / 2}Z`} fill={(i + j) % 2 ? "#86b870" : "#79aa63"} stroke="#6b9a57" strokeWidth=".6" />; })}
        {trees.map((t, k) => { const [i, j] = slots[k]; const { x, y } = cell(i, j);
          return <g key={t.id}><title>{t.together ? `Grown together ${t.subject.toLowerCase()} · ${date.format(t.at)}` : `${t.subject || "Focus"} · ${t.minutes} min · ${date.format(t.at)}`}</title>
            <TreeShape species={t.species} size={t.size} x={x} y={y + 4} friends={t.together} /></g>; })}
      </svg>
      {!trees.length && <p className="pb-4 text-center text-sm text-secondary">{range === "day" && offset===0 ? "Nothing planted yet today." : "No trees match this view."} Try another filter or start a new focus session.</p>}
    </div>
    {pages>1&&<div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs" aria-label="Forest pages"><button type="button" className="hub-soft disabled:opacity-50" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}><ChevronLeft className="size-4" aria-hidden/> Newer trees</button><span className="text-secondary">Page {currentPage+1} of {pages} · {ordered.length} trees</span><button type="button" className="hub-soft disabled:opacity-50" disabled={currentPage===pages-1} onClick={()=>setPage(currentPage+1)}>Older trees <ChevronRight className="size-4" aria-hidden/></button></div>}
    <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
      <div><dt className="text-xs text-secondary">Trees</dt><dd className="academia-title text-2xl">{summary.trees}{shared.length ? <span className="text-sm font-normal text-secondary"> +{shared.length} together</span> : null}</dd></div>
      <div><dt className="text-xs text-secondary">Focus time</dt><dd className="academia-title text-2xl">{formatStudyTime(summary.minutes * 60)}</dd></div>
      <div><dt className="text-xs text-secondary">Hour-long trees</dt><dd className="academia-title text-2xl">{summary.large}</dd></div>
    </dl>
    {summary.subjects.length > 0 && <ul className="mt-3 flex flex-wrap gap-2 text-xs" aria-label="Trees by subject">
      {summary.subjects.map(s => <li key={s.key} className="flex items-center gap-1.5 rounded-full border border-[var(--surface-border)] py-1 pl-1.5 pr-3">
        <svg aria-hidden viewBox="-14 -50 28 56" className="h-5 w-4"><TreeShape species={s.species} size={2} x={0} y={0} /></svg>
        <strong>{s.subject}</strong> <span className="text-secondary">{s.varieties.length===1?forestSpecies[s.species]:s.varieties.length+" varieties"} · {s.trees} · {formatStudyTime(s.minutes * 60)}</span>
      </li>)}
    </ul>}
    <div className="mt-5 border-t border-[var(--surface-border)] pt-4">
      <h4 className="font-semibold">Tree collection <span className="text-xs font-normal text-secondary">{varieties.filter(v=>v.count>0).length}/{varieties.length} discovered</span></h4>
      <div className="mt-2 grid grid-cols-3 sm:grid-cols-6 gap-2">{varieties.map(v=><div key={v.name} className="rounded-xl border border-[var(--surface-border)] p-2 flex flex-col items-center text-center">
        <svg aria-hidden viewBox="-19 -50 38 55" className={`h-14 w-12 ${v.count?"":"grayscale opacity-40"}`}><TreeShape species={v.index} size={3} x={0} y={0}/></svg><strong className="text-xs">{v.name}</strong><span className="text-xs text-secondary">{v.count} grown</span><Link className="hub-link text-xs min-h-10" href={"/hub?view=focus&seed="+v.index}>Plant</Link>
      </div>)}</div>
      <p className="mt-2 text-xs text-secondary">Choose any species; discoveries reflect the trees you have actually grown. No premium purchases needed.</p>
    </div>
    {ordered.length>0&&<details className="mt-4 rounded-xl border border-[var(--surface-border)] p-3">
      <summary className="cursor-pointer font-semibold min-h-10 flex items-center">Planting journal · {ordered.length} {ordered.length===1?"record":"records"}</summary>
      <ul className="space-y-2">{[...ordered].reverse().slice(0,visibleRecords).map(t=><li key={t.id} className="flex flex-wrap gap-3 items-center border-t border-[var(--surface-border)] pt-2">
        <svg aria-hidden viewBox="-19 -50 38 55" className="h-11 w-9 shrink-0"><TreeShape species={t.species} size={t.size} x={0} y={0} friends={t.together}/></svg><div className="flex-1 min-w-0"><p className="font-semibold text-sm break-words">{t.together?"Grown together":forestSpecies[t.species]} · {t.subject||"Focus"}</p><p className="text-xs text-secondary">{date.format(t.at)} · {new Date(t.at).getFullYear()}{!t.together?" · "+formatStudyTime(t.minutes*60):""}{t.activity?" · "+t.activity:""}</p></div>
        {t.taskId&&<Link className="hub-link text-xs" href={"/hub?view=tasks&taskId="+encodeURIComponent(t.taskId)}>Task</Link>}
        {t.subjectKey?.startsWith("/")&&<Link className="hub-link text-xs" href={t.subjectKey}>Subject</Link>}
        {t.together&&<Link className="hub-link text-xs" href="/hub?view=canopy">Canopy</Link>}
      </li>)}</ul>
      {visibleRecords<ordered.length&&<button className="hub-soft mt-2" type="button" onClick={()=>setVisibleRecords(n=>n+12)}>Show more records</button>}
    </details>}
  </section>;
}
