"use client";

import Link from "next/link";
import { ArrowRight, Trees } from "lucide-react";
import { flowerSize, plantStage, plantStages, weeklyBed, type GroveTree } from "@/lib/garden";
import type { HubActivity } from "@/lib/hubActivity";
import { useGrove } from "./groveStorage";

const green = "#5fc493", leaf = "#7fdcaa", leafLight = "#a3e8c4", pot = "#9a83df", rim = "#bcb0f4", petal = "#f2b6ee", centre = "#ffd27e", trunk = "#a8794f";

function leafPair(y: number, spread: number, key: string) {
  return <g key={key}>
    <path d={`M80 ${y}C${80 - spread * .6} ${y - 1} ${80 - spread} ${y - 10} ${80 - spread * .9} ${y - 15}C${80 - spread * .3} ${y - 14} ${78} ${y - 8} 80 ${y}Z`} fill={leaf} />
    <path d={`M80 ${y - 4}C${80 + spread * .6} ${y - 5} ${80 + spread} ${y - 14} ${80 + spread * .9} ${y - 19}C${80 + spread * .3} ${y - 18} ${82} ${y - 12} 80 ${y - 4}Z`} fill={leafLight} />
  </g>;
}

/** The main plant, drawn for each growth stage. */
export function Plant({ stage, className }: { stage: number; className?: string }) {
  if (stage >= 6) {
    const tree = stage >= 7;
    const top = tree ? 58 : 82;
    return <svg aria-hidden="true" className={className} viewBox="0 0 160 160" fill="none">
      <ellipse cx="80" cy="148" rx="62" ry="9" fill={green} opacity=".22" />
      <path d={`M75 148V${top + 20}h10V148Z`} fill={trunk} />
      {tree && <path d="M85 112l14-10M75 104l-13-9" stroke={trunk} strokeWidth="5" strokeLinecap="round" />}
      <circle cx="80" cy={top} r={tree ? 34 : 24} fill={leaf} />
      <circle cx={tree ? 56 : 64} cy={top + 14} r={tree ? 22 : 15} fill={green} />
      <circle cx={tree ? 104 : 96} cy={top + 12} r={tree ? 24 : 15} fill={leafLight} />
      {tree && [[66, 46], [96, 52], [80, 70], [58, 78], [108, 80]].map(([x, y]) => <circle key={x + "-" + y} cx={x} cy={y} r="4" fill={petal} />)}
    </svg>;
  }
  const heights = [0, 18, 30, 42, 52, 56];
  const top = 104 - heights[stage];
  return <svg aria-hidden="true" className={className} viewBox="0 0 160 160" fill="none">
    <ellipse cx="80" cy="150" rx="52" ry="8" fill={green} opacity=".2" />
    <path d="M58 112h44l-6 36H64Z" fill={pot} /><rect x="52" y="103" width="56" height="11" rx="5.5" fill={rim} />
    {stage === 0 ? <ellipse cx="80" cy="102" rx="7" ry="3.5" fill="#d3b48c" /> : <path d={`M80 104C81 ${top + 20} 79 ${top + 10} 80 ${top}`} stroke={green} strokeWidth="4.5" strokeLinecap="round" />}
    {stage >= 1 && leafPair(104 - 6, stage === 1 ? 12 : 18, "a")}
    {stage >= 2 && leafPair(104 - 20, 16, "b")}
    {stage >= 3 && leafPair(104 - 33, 13, "c")}
    {stage === 4 && <ellipse cx="80" cy={top - 5} rx="6" ry="8" fill={petal} />}
    {stage === 5 && <g>{Array.from({ length: 6 }, (_, i) => {
      const a = i * Math.PI / 3;
      return <circle key={i} cx={80 + Math.cos(a) * 9} cy={top - 8 + Math.sin(a) * 9} r="7" fill={petal} />;
    })}<circle cx="80" cy={top - 8} r="5.5" fill={centre} /></g>}
  </svg>;
}

function Flower({ size }: { size: number }) {
  return <svg aria-hidden="true" viewBox="0 0 40 52" className="h-12 w-9" fill="none">
    <ellipse cx="20" cy="47" rx="15" ry="4" fill="#c69b6d" opacity=".45" />
    {size >= 1 && <path d={`M20 46V${size === 1 ? 32 : size === 2 ? 24 : 20}`} stroke={green} strokeWidth="2.5" strokeLinecap="round" />}
    {size >= 2 && <path d="M20 38c-6 0-8-4-8-7 5 0 8 3 8 7Z" fill={leaf} />}
    {size === 3 && <path d="M20 33c6 0 8-4 8-7-5 0-8 3-8 7Z" fill={leafLight} />}
    {size === 1 && <ellipse cx="20" cy="30" rx="3.5" ry="5" fill={petal} />}
    {size >= 2 && <g>{Array.from({ length: 5 }, (_, i) => {
      const a = i * 2 * Math.PI / 5 - Math.PI / 2, r = size === 3 ? 9 : 4.5;
      return <circle key={i} cx={20 + Math.cos(a) * r} cy={(size === 3 ? 15 : 19) + Math.sin(a) * r} r={size === 3 ? 7.5 : 3.8} fill={size === 3 ? petal : "#f6cdf3"} />;
    })}<circle cx="20" cy={size === 3 ? 15 : 19} r={size === 3 ? 5 : 3} fill={centre} /></g>}
  </svg>;
}

function Grove({ trees, canopy }: { trees: GroveTree[]; canopy: boolean }) {
  const groups = [...trees.reduce((map, t) => map.set(t.room, { name: t.name, count: (map.get(t.room)?.count ?? 0) + 1 }), new Map<string, { name: string; count: number }>()).values()]
    .sort((a, b) => b.count - a.count);
  return <section className="hub-card p-5 sm:p-6" aria-labelledby="garden-grove">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id="garden-grove" className="flex items-center gap-2 font-bold"><Trees className="size-5 text-emerald-500" aria-hidden="true" /> Your grove</h3>
      {canopy && <Link className="hub-link" href="/hub?view=canopy" scroll={false}>Open Canopy<ArrowRight className="size-4" aria-hidden="true" /></Link>}
    </div>
    <p className="mt-1 text-sm text-secondary">Trees you’ve grown with friends. Finish a shared Canopy focus session with at least one friend and a tree is planted here.</p>
    {trees.length ? <>
      <div className="mt-4 flex flex-wrap items-end gap-1" aria-label={`${trees.length} ${trees.length === 1 ? "tree" : "trees"} grown together`}>
        {trees.slice(0, 40).map((tree, i) => <Plant key={tree.id} stage={i % 5 === 0 ? 7 : 6} className="size-11" />)}
        {trees.length > 40 && <span className="text-sm font-semibold text-secondary">+{trees.length - 40}</span>}
      </div>
      <ul className="mt-3 flex flex-wrap gap-2 text-xs">{groups.map(g => <li key={g.name} className="rounded-full bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-600">{g.name} · {g.count} {g.count === 1 ? "tree" : "trees"}</li>)}</ul>
    </> : <p className="mt-4 rounded-xl border border-dashed border-[var(--surface-border)] p-4 text-sm text-secondary">{canopy ? "No trees yet. Start a study group in Canopy and focus together to plant your first one." : "Study groups are coming soon. When they open, trees you grow together will appear here."}</p>}
  </section>;
}

export function Garden({ studiedDays, rows, now, compact = false, canopy = false }: { studiedDays: number; rows: HubActivity[]; now: number; compact?: boolean; canopy?: boolean }) {
  const plant = plantStage(studiedDays);
  const trees = useGrove();
  const growth = plant.next ? `${plant.next.daysToGo} more study ${plant.next.daysToGo === 1 ? "day" : "days"} until ${plant.next.label.toLowerCase()}.` : "Fully grown. Every study day still counts.";
  if (compact) return <section className="hub-garden hub-card p-4 sm:p-5">
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-secondary">Your study garden</p>
        <h2 className="mt-1 text-xl font-bold">{plant.label}</h2>
        <p className="mt-1 text-xs leading-relaxed text-secondary">{growth}{trees.length ? ` ${trees.length} ${trees.length === 1 ? "tree" : "trees"} grown with friends.` : ""}</p>
      </div>
      <Plant stage={plant.index} className="w-20 shrink-0" />
    </div>
    <Link className="hub-link mt-2" href="/hub?view=garden" scroll={false}>Open garden<ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
  </section>;
  const bed = weeklyBed(rows, now);
  const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
  return <div className="space-y-4">
    <section className="hub-garden hub-card p-6 sm:p-8">
      <div className="flex flex-wrap items-center gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-secondary">Your plant</p>
          <h2 className="mt-2 text-3xl font-bold">{plant.label}</h2>
          <p className="mt-1 text-sm leading-relaxed text-secondary">{studiedDays} study {studiedDays === 1 ? "day" : "days"} so far. {growth}</p>
          <ol aria-label="Growth stages" className="mt-5 flex flex-wrap gap-1.5">{plantStages.map((stage, i) =>
            <li key={stage.label} aria-current={plant.index === i ? "step" : undefined}
              className={"rounded-full border px-2.5 py-1 text-xs " + (i < plant.index ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600" : i === plant.index ? "border-accent bg-accent/15 font-bold text-accent" : "border-[var(--surface-border)] text-secondary")}>
              {stage.label}<span className="sr-only"> at {stage.days} study days</span>
            </li>)}</ol>
        </div>
        <Plant stage={plant.index} className="w-36 shrink-0 sm:w-48" />
      </div>
    </section>
    <section className="hub-card p-5 sm:p-6" aria-labelledby="garden-bed">
      <h3 id="garden-bed" className="font-bold">Flower bed</h3>
      <p className="mt-1 text-sm text-secondary">One flower for each of the last 8 weeks. Study on more days in a week and its flower grows bigger: a bud for 1–2 days, a flower for 3–4, full bloom for 5 or more.</p>
      <ol className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">{bed.map(week => <li key={+week.start}
        className={"grid justify-items-center rounded-xl p-1.5 text-center " + (week.current ? "border border-dashed border-accent/60" : "")}
        aria-label={`Week of ${short.format(week.start)}: ${week.days} study ${week.days === 1 ? "day" : "days"}${week.current ? " so far" : ""}`}>
        <Flower size={flowerSize(week.days)} />
        <span className="mt-1 text-[11px] font-semibold">{week.current ? "This week" : short.format(week.start)}</span>
        <span className="text-[10px] text-secondary">{week.days}/7 days</span>
      </li>)}</ol>
    </section>
    <Grove trees={trees} canopy={canopy} />
  </div>;
}
