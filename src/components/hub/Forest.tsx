"use client";

import { useState } from "react";
import { Trees, ChevronLeft, ChevronRight } from "lucide-react";
import { forestSpecies, forestSummary, forestTrees, minimumTreeMinutes, rangeStart, type ForestRange, type ForestTree } from "@/lib/forest";
import { formatStudyTime, type HubActivity } from "@/lib/hubActivity";
import type { GroveTree } from "@/lib/garden";

const palette = [
  { leaf: "#3f9b5f", light: "#6cc285", trunk: "#7a5236" }, // Oak
  { leaf: "#ec8fb2", light: "#f8bfd3", trunk: "#6e4535" }, // Cherry
  { leaf: "#2f7a5b", light: "#4fa47c", trunk: "#5b3d2b" }, // Pine
  { leaf: "#dc7a3a", light: "#f2a65a", trunk: "#6e4535" }, // Maple
  { leaf: "#5aa69a", light: "#8fd0c1", trunk: "#6b4a34" }, // Willow
  { leaf: "#a8c95a", light: "#cfe58a", trunk: "#e9e3d6" }, // Birch
];
const together = { leaf: "#7c6fd6", light: "#ab9ff0", trunk: "#5a4370" };

function TreeShape({ species, size, x, y, friends }: { species: number; size: number; x: number; y: number; friends?: boolean }) {
  const c = friends ? together : palette[species] ?? palette[0];
  const s = [0, .5, .66, .84][size];
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="0" cy="0" rx="11" ry="4.5" fill="#000" opacity=".16" />
    <rect x="-2.2" y="-17" width="4.4" height="17" rx="1.5" fill={c.trunk} />
    {species === 2 && !friends ? <>
      <path d="M0 -48 15 -22H-15Z" fill={c.leaf} /><path d="M0 -40 12 -15H-12Z" fill={c.light} opacity=".55" /><path d="M0 -36 17 -12H-17Z" fill={c.leaf} />
    </> : species === 4 && !friends ? <>
      <path d="M-15 -18Q-17 -44 0 -45 17 -44 15 -18Q8 -24 6 -14 0 -22-6 -14-8 -24-15 -18Z" fill={c.leaf} /><path d="M-8 -36Q0 -44 8 -36" stroke={c.light} strokeWidth="3" fill="none" strokeLinecap="round" />
    </> : species === 5 && !friends ? <>
      <path d="M-1.5 -12h3M-1.5 -6h3" stroke="#3c3c3c" strokeWidth="1" /><ellipse cx="0" cy="-32" rx="11" ry="17" fill={c.leaf} /><ellipse cx="-3" cy="-37" rx="5" ry="8" fill={c.light} opacity=".7" />
    </> : <>
      <circle cx="-8" cy="-24" r="10" fill={c.leaf} /><circle cx="8" cy="-25" r="10" fill={c.leaf} /><circle cx="0" cy="-35" r="12" fill={c.leaf} />
      <circle cx="-3" cy="-37" r="6" fill={c.light} opacity=".75" />
      {species === 1 && !friends && [[-9, -27], [7, -31], [1, -41], [10, -21]].map(([a, b]) => <circle key={a + "" + b} cx={a} cy={b} r="2" fill="#fff" opacity=".8" />)}
    </>}
  </g>;
}

const ranges: [ForestRange, string][] = [["day", "Today"], ["week", "This week"], ["month", "This month"], ["all", "All time"]];
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

/** A Forest-style plot: every focus session grows a tree, sized by how long you stayed. */
export function Forest({ rows, now, grove, savedTrees = [] }: { rows: HubActivity[]; now: number; grove: readonly GroveTree[]; savedTrees?: readonly ForestTree[] }) {
  const [range, setRange] = useState<ForestRange>("week");
  const [page, setPage] = useState(0);
  const from = rangeStart(range, now);
  const own = [...new Map([...savedTrees, ...forestTrees(rows, now)].map(tree=>[tree.id,tree])).values()].filter(t => t.at >= from && t.at <= now);
  const shared: (ForestTree & { together: true; room: string })[] = grove.filter(t => t.at >= from && t.at <= now)
    .map(t => ({ id: "g:" + t.id, at: t.at, minutes: 0, size: 3, subject: "With " + t.name, species: 0, together: true, room: t.name }));
  const ordered = [...own, ...shared].sort((a, b) => a.at - b.at);
  const pages = Math.max(1, Math.ceil(ordered.length / 144)), currentPage = Math.min(page, pages - 1);
  const end = ordered.length - currentPage * 144;
  const trees = ordered.slice(Math.max(0,end-144),end);
  const summary = forestSummary(own);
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
        <p className="mt-1 text-sm text-secondary">Every focus session of {minimumTreeMinutes} minutes or more plants a tree. Stay 25 minutes for a bigger one, an hour for the biggest. Each subject grows its own kind.</p>
      </div>
      <div role="group" aria-label="Forest range" className="flex flex-wrap gap-1 rounded-full border border-[var(--surface-border)] p-1 text-sm">
        {ranges.map(([id, name]) => <button key={id} type="button" aria-pressed={range === id} onClick={() => {setRange(id);setPage(0);}}
          className="min-h-9 rounded-full px-3 font-semibold aria-pressed:bg-accent aria-pressed:text-primary">{name}</button>)}
      </div>
    </div>
    <div className="forest-plot mt-4 rounded-2xl">
      <svg role="img" aria-label={label} viewBox={`0 0 ${width} ${height}`} className="mx-auto block h-auto w-full max-w-[38rem]">
        <path d={`M${width / 2} ${top - h / 2}L${width / 2 + n * w / 2} ${top + n * h / 2 - h / 2}L${width / 2} ${top + n * h - h / 2}L${width / 2 - n * w / 2} ${top + n * h / 2 - h / 2}Z`} fill="#7fb069" />
        <path d={`M${width / 2 - n * w / 2} ${top + n * h / 2 - h / 2}L${width / 2} ${top + n * h - h / 2}L${width / 2 + n * w / 2} ${top + n * h / 2 - h / 2}v12L${width / 2} ${top + n * h - h / 2 + 12}L${width / 2 - n * w / 2} ${top + n * h / 2 - h / 2 + 12}Z`} fill="#8a6142" />
        {slots.map(([i, j], k) => { const { x, y } = cell(i, j); return <path key={k} d={`M${x} ${y - h / 2}l${w / 2} ${h / 2}-${w / 2} ${h / 2}-${w / 2}-${h / 2}Z`} fill={(i + j) % 2 ? "#86b870" : "#79aa63"} stroke="#6b9a57" strokeWidth=".6" />; })}
        {trees.map((t, k) => { const [i, j] = slots[k]; const { x, y } = cell(i, j);
          return <g key={t.id}><title>{t.together ? `Grown together ${t.subject.toLowerCase()} · ${date.format(t.at)}` : `${t.subject || "Focus"} · ${t.minutes} min · ${date.format(t.at)}`}</title>
            <TreeShape species={t.species} size={t.size} x={x} y={y + 4} friends={t.together} /></g>; })}
      </svg>
      {!trees.length && <p className="pb-4 text-center text-sm text-secondary">{range === "day" ? "Nothing planted yet today." : "Nothing planted in this period yet."} Start a focus session from the timer at the top of the page.</p>}
    </div>
    {pages>1&&<div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs" aria-label="Forest pages"><button type="button" className="hub-soft disabled:opacity-50" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}><ChevronLeft className="size-4" aria-hidden/> Newer trees</button><span className="text-secondary">Page {currentPage+1} of {pages} · {ordered.length} trees</span><button type="button" className="hub-soft disabled:opacity-50" disabled={currentPage===pages-1} onClick={()=>setPage(currentPage+1)}>Older trees <ChevronRight className="size-4" aria-hidden/></button></div>}
    <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
      <div><dt className="text-xs text-secondary">Trees</dt><dd className="academia-title text-2xl">{summary.trees}{shared.length ? <span className="text-sm font-normal text-secondary"> +{shared.length} together</span> : null}</dd></div>
      <div><dt className="text-xs text-secondary">Focus time</dt><dd className="academia-title text-2xl">{formatStudyTime(summary.minutes * 60)}</dd></div>
      <div><dt className="text-xs text-secondary">Hour-long trees</dt><dd className="academia-title text-2xl">{summary.large}</dd></div>
    </dl>
    {summary.subjects.length > 0 && <ul className="mt-3 flex flex-wrap gap-2 text-xs" aria-label="Trees by subject">
      {summary.subjects.map(s => <li key={s.subject} className="flex items-center gap-1.5 rounded-full border border-[var(--surface-border)] py-1 pl-1.5 pr-3">
        <svg aria-hidden viewBox="-14 -50 28 56" className="h-5 w-4"><TreeShape species={s.species} size={2} x={0} y={0} /></svg>
        <strong>{s.subject}</strong> <span className="text-secondary">{forestSpecies[s.species]} · {s.trees} · {formatStudyTime(s.minutes * 60)}</span>
      </li>)}
    </ul>}
  </section>;
}
