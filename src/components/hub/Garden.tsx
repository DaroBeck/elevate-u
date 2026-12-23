"use client";

import { Forest } from "./Forest";
import { GardenWorldPanel } from "./GardenWorldPanel";
import { useGardenWorld } from "./gardenWorldStorage";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import type { StudySubject } from "@/lib/studyWorkspace";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Lock, Sprout, Trees } from "lucide-react";
import { flowerSize, gardenGrowth, gardenSeed, gardenSeeds, gardenWeekDays, plantStages, weeklyBed, type GroveTree } from "@/lib/garden";
import type { HubActivity } from "@/lib/hubActivity";
import { useGrove } from "./groveStorage";
import { chooseGardenSeed, useGardenSeed } from "./gardenSeedStorage";

const green = "#46a977", leaf = "#7fdcaa", leafLight = "#a3e8c4", petal = "#f2b6ee", centre = "#ffd27e";

/** Inline, self-contained art: no image requests, animation or canvas needed. */
export function Plant({ stage, className, seed = gardenSeeds[0] }: { stage: number; className?: string; seed?: typeof gardenSeeds[number] }) {
  const rich = stage >= 6;
  const top = [108, 96, 83, 68, 58, 53, 56, 48][stage] ?? 108;
  const flowers = [[62, 45], [98, 63], [47, 67], [75, 76], [106, 82], [123, 60], [36, 84], [87, 43]];
  return <svg aria-hidden="true" className={className} viewBox="0 0 160 160" fill="none">
    <ellipse cx="80" cy="145" rx="61" ry="9" fill={seed.edge} opacity=".2" />
    {rich ? <>
      <path d="M25 142Q34 125 61 128q7-5 20 0 13-5 34 4 13 2 19 10Z" fill={seed.edge} opacity=".34" />
      <path d="M60 144q18-8 15-40L72 63l13 2 2 44q-1 27 14 35Z" fill="#ad8258" />
      <path d="M77 131q6-9 4-23M78 113l-21-20m25 15 28-27" stroke="#795b48" strokeWidth="4" strokeLinecap="round" />
      <path d={stage === 7 ? "M29 79c-12-14 1-38 20-36 7-21 42-29 55-9 21-4 39 12 31 28 13 15-2 37-21 34-10 15-29 16-42 8-21 6-46-4-43-25Z" : "M46 78c-6-11 4-23 16-23 8-19 32-20 38-3 16-1 27 16 19 27 2 14-15 24-28 20-19 7-44-5-45-21Z"} fill={seed.leaf} />
      <path d={stage === 7 ? "M35 65c-2-11 7-18 17-16 10-15 29-19 42-12 5 10-4 16-21 17-12 11-26 17-38 11Zm67-12c12-10 30 2 29 8-1 10-12 15-22 10-9 4-16-8-7-18Z" : "M55 75c-4-7 3-13 13-14 4-10 17-14 24-8 7 11-12 25-37 22Z"} fill={seed.light} opacity=".72" />
      {flowers.slice(0, stage === 7 ? 8 : 0).map(([x,y]) => <g key={x}><circle cx={x} cy={y} r="4.3" fill={seed.bloom} /><circle cx={x} cy={y} r="1.65" fill={seed.centre} /></g>)}
    </> : <>
      <path d="M49 108h62l-7 30q-2 8-10 8H66q-8 0-10-8Z" fill="#8b79c1" />
      <path d="M54 112h45l-5 24q-2 5-8 6H63q-4-1-5-6Z" fill="#a38bd7" />
      <ellipse cx="80" cy="107" rx="35" ry="8" fill="#c5b7ed" />
      <ellipse cx="80" cy="106" rx="29" ry="4.7" fill="#765d69" />
      <path d="M68 123q12 8 24 0" stroke="#c5b7ed" strokeWidth="1.5" strokeLinecap="round" />
      {stage === 0 ? <>
        <path d="M73 105c-8-11 8-15 13-6 4 8-9 12-13 6Z" fill="#e4ab83" />
        <path d="M76 104q1-5 6-6" stroke="#fff1d3" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M59 87v8m-4-4h8m43-14v8m-4-4h8" stroke={seed.edge} strokeWidth="1.5" strokeLinecap="round" />
      </> : <path d={`M80 106q-5 -${(106 - top) / 2} 1 ${top - 106}`} stroke={seed.leaf} strokeWidth="3.5" strokeLinecap="round" />}
      {[91, 80, 66].slice(0, Math.min(3, stage)).map((y, i) => <g key={y} transform={`translate(80 ${y}) scale(${stage === 1 ? .65 : 1 - i * .08})`}>
        <path d="M0 5Q-26 2-24-17-8-18 0 5Z" fill={seed.edge} />
        <path d="M0 2Q23-3 24-20 7-20 0 2Z" fill={seed.light} />
        <path d="m-1 3-15-13m17 11 15-13" stroke={seed.leaf} strokeOpacity=".6" strokeWidth="1.3" />
      </g>)}
      {stage === 4 && <path d="M75 56q-7-14 6-20 13 8 5 20-6 7-11 0Z" fill={seed.shade} />}
      {stage === 5 && <g>{Array.from({length: 7}, (_, i) => <ellipse key={i} cx="81" cy="33" rx="6" ry="10" transform={`rotate(${i * 360 / 7} 81 45)`} fill={i % 2 ? seed.shade : seed.bloom} />)}<circle cx="81" cy="45" r="7" fill={seed.centre} /></g>}
    </>}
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
  const groups = [...trees.reduce((map, t) => map.set(t.room, { room: t.room, name: t.name, count: (map.get(t.room)?.count ?? 0) + 1 }), new Map<string, { room: string; name: string; count: number }>()).values()]
    .sort((a, b) => b.count - a.count);
  return <section className="hub-card p-5 sm:p-6" aria-labelledby="garden-grove">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id="garden-grove" className="flex items-center gap-2 font-bold"><Trees className="size-5 text-emerald-500" aria-hidden="true" /> Your grove</h3>
      <Link className="hub-link" href="/hub?view=canopy" scroll={false}>{canopy ? "Open Canopy" : "About Canopy"}<ArrowRight className="size-4" aria-hidden="true" /></Link>
    </div>
    <p className="mt-1 text-sm text-secondary">Grow one tree per group per day with friends. Complete an opt-in shared stopwatch session of at least five minutes on the same day as a friend in a private Canopy group. You also keep all of your earlier trees.</p>
    {trees.length ? <>
      <div className="mt-4 flex flex-wrap items-end gap-1" aria-label={`${trees.length} ${trees.length === 1 ? "tree" : "trees"} grown together`}>
        {trees.slice(0, 40).map((tree, i) => <Plant key={tree.id} stage={i % 5 === 0 ? 7 : 6} className="size-11" />)}
        {trees.length > 40 && <span className="text-sm font-semibold text-secondary">+{trees.length - 40}</span>}
      </div>
      <ul className="mt-3 flex flex-wrap gap-2 text-xs">{groups.map(g => <li key={g.room} className="rounded-full bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-600">{g.name} · {g.count} {g.count === 1 ? "tree" : "trees"}</li>)}</ul>
    </> : <p className="mt-4 rounded-xl border border-dashed border-[var(--surface-border)] p-4 text-sm text-secondary">{canopy ? "No shared trees yet. Open a private Canopy group and study with friends to plant your first tree." : "No shared trees yet. Shared Canopy gardens become available with group study."}</p>}
  </section>;
}

function Habitat({ stage, seed }: { stage: number; seed: typeof gardenSeeds[number] }) {
  return <div className="garden-habitat relative isolate flex min-h-48 items-center justify-center overflow-hidden rounded-2xl sm:min-h-64">
    <svg aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">
      <circle cx="301" cy="52" r="27" fill={seed.centre} opacity=".47" />
      <path d="M34 57q9-12 20-1 11-10 22 2m234 28q8-9 17-1 8-8 17 0" stroke={seed.leaf} strokeOpacity=".48" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M0 174q133-73 262 9 61 28 138-10v67H0Z" fill={seed.light} opacity=".23" />
      <path d="M0 212q148-36 282-13 67 9 118-13v54H0Z" fill={seed.edge} opacity=".21" />
      {[32, 61, 109, 259, 293, 357, 375].map((x,i) => <path key={x} d={`M${x} ${206 + i % 2 * 16}l-3-8m3 8 5-5`} stroke={seed.leaf} strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />)}
    </svg>
    <Plant className="h-auto w-44 sm:w-56" stage={stage} seed={seed} />
    <span className="absolute bottom-3 left-3 rounded-full border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-1 text-xs font-bold text-foreground">{seed.name}</span>
  </div>;
}

export function Garden({ studiedDays, rows, now, compact = false, canopy = false, subjects, ownedRows }: { studiedDays: number; rows: HubActivity[]; now: number; compact?: boolean; canopy?: boolean; subjects?: readonly StudySubject[]; ownedRows?: HubActivity[] }) {
  const owner = useAccountOwner();
  const durableWorld = useGardenWorld(owner);
  const plant = gardenGrowth(Math.max(studiedDays, durableWorld.evidence.days.length));
  const trees = useGrove();
  const seed = gardenSeed(useGardenSeed(), plant.days);
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const growth = plant.next ? `${plant.next.daysToGo} more study ${plant.next.daysToGo === 1 ? "day" : "days"} to ${plant.next.label.toLowerCase()}` : "Fully grown";
  if (compact) return <section className="hub-garden hub-card p-4 sm:p-5">
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-secondary">Your study garden</p>
        <h2 className="mt-1 text-xl font-bold">{seed.name} · {plant.label}</h2>
        <p className="mt-1 text-xs leading-relaxed text-secondary">{growth}. {trees.length ? `${trees.length} ${trees.length === 1 ? "tree" : "trees"} grown with friends.` : ""}</p>
      </div>
      <Plant stage={plant.index} seed={seed} className="w-20 shrink-0" />
    </div>
    <Link className="hub-link mt-2" href="/hub?view=garden" scroll={false}>Open garden<ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
  </section>;
  const bed = weeklyBed(rows, now);
  const week = bed.find(entry => +entry.start === selectedWeek) ?? bed[bed.length - 1];
  const days = gardenWeekDays(rows, week.start, now);
  const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
  const dayName = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
  const fullDate = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const didStudyToday = gardenWeekDays(rows, bed[bed.length - 1].start, now).some(day => day.date.toDateString() === new Date(now).toDateString() && day.complete);
  return <div className="min-w-0 space-y-4">
    <section className="hub-card p-4 sm:p-6 bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent">
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex-1 min-w-48"><p className="text-xs font-semibold text-secondary uppercase tracking-wider">Your focus sanctuary</p><h3 className="text-xl font-bold mt-1">A tree for every focus goal</h3><p className="text-sm text-secondary mt-1">Choose a seed, grow it while you study, then keep it in your forest. Or plant together with friends in Canopy.</p></div><div className="flex flex-wrap gap-2"><Link className="hub-primary" href="/hub?view=focus"><Sprout size={17}/> Plant a tree</Link><Link className="hub-soft" href="/hub?view=canopy"><Trees size={17}/> Plant together</Link><Link className="hub-soft" href="#garden-forest">Your forest</Link></div></div>
    </section>
    <GardenWorldPanel rows={ownedRows} now={now} subjects={subjects} />
    <section className="hub-card grid min-w-0 items-stretch gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" aria-labelledby="garden-plant">
      <Habitat stage={plant.index} seed={seed} />
      <div className="min-w-0 self-center">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-secondary">Your plant</p>
        <h2 id="garden-plant" className="mt-2 text-3xl font-bold">{plant.label}</h2>
        <p className="mt-1 text-sm text-secondary">{plant.days} total study {plant.days === 1 ? "day" : "days"} · {growth}</p>
        <progress className="garden-growth mt-3 w-full" value={plant.progress} max={1} aria-label={plant.next ? `Progress towards ${plant.next.label.toLowerCase()}` : "Fully grown"} />
        <p className="mt-3 text-sm leading-relaxed text-secondary">{didStudyToday ? "You’ve watered your plant today. Resting tomorrow won’t undo your progress." : "A finished focus session or paper, or a marked question counts as watering. You only need one study day at a time."}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link href="/hub?view=focus" className="hub-primary">Start a focus session<ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
          <span className="text-xs text-secondary">No streak required. Plants don’t wilt.</span>
        </div>
      </div>
    </section>
    <Forest rows={rows} now={now} grove={trees} savedTrees={durableWorld.forest} />
    <section className="hub-card p-4 sm:p-6" aria-labelledby="garden-seeds">
      <h3 id="garden-seeds" className="flex items-center gap-2 font-bold"><Sprout className="size-5 text-accent" aria-hidden="true" /> Seed collection</h3>
      <p className="mt-1 text-sm text-secondary">Pick a seed to change how your plant looks. Switching keeps all your growth.</p>
      <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2">
        {gardenSeeds.map(option => {
          const locked = plant.days < option.days;
          return <button key={option.id} type="button" aria-disabled={locked || undefined} aria-pressed={seed.id === option.id}
            onClick={() => { if (!locked) chooseGardenSeed(option.id, owner); }}
            className="garden-choice grid min-h-24 min-w-0 justify-items-center gap-1 rounded-xl border border-[var(--surface-border)] p-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            <Plant stage={locked ? 0 : 7} seed={option} className="size-14" />
            <span className="text-sm font-semibold">{option.name}</span>
            <span className="flex items-center gap-1 text-xs text-secondary">{locked ? <><Lock className="size-3.5" aria-hidden="true" /> {option.days} study days</> : seed.id === option.id ? <><Check className="size-3.5" aria-hidden="true" /> Growing now</> : "Choose seed"}</span>
          </button>;
        })}
      </div>
      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-accent">See growth milestones</summary>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Growth milestones">
          {plantStages.map((step, i) => <li key={step.label} aria-current={i === plant.index ? "step" : undefined}
            className="garden-choice rounded-xl border border-[var(--surface-border)] px-3 py-2 text-sm">
            <span className="block font-semibold">{step.label}{i === plant.index ? " · Now" : ""}</span>
            <span className="text-xs text-secondary">{step.days} study {step.days === 1 ? "day" : "days"}</span>
          </li>)}
        </ol>
      </details>
    </section>
    <section className="hub-card p-4 sm:p-6" aria-labelledby="garden-bed">
      <h3 id="garden-bed" className="font-bold">Flower bed</h3>
      <p className="mt-1 text-sm text-secondary">Each of the last eight weeks grows its own flower. Select one to see the days you studied.</p>
      <ol className="mt-4 grid grid-cols-4 gap-2 xl:grid-cols-8">{bed.map(entry => <li className="min-w-0" key={+entry.start}>
        <button type="button" aria-pressed={+entry.start === +week.start} aria-controls="garden-week-details" onClick={() => setSelectedWeek(+entry.start)}
          className="garden-choice grid min-h-24 w-full justify-items-center rounded-xl border border-[var(--surface-border)] p-1 text-center"
          aria-label={`Week of ${short.format(entry.start)}: ${entry.days} of 7 study days${entry.current ? ", this week" : ""}`}>
          <Flower size={flowerSize(entry.days)} />
          <span className="mt-1 text-xs font-semibold">{entry.current ? "This week" : short.format(entry.start)}</span>
          <span className="text-xs text-secondary">{entry.days}/7</span>
        </button>
      </li>)}</ol>
      <div id="garden-week-details" className="mt-4 rounded-xl border border-[var(--surface-border)] p-2 sm:p-3" aria-live="polite">
        <p className="text-center text-xs font-bold">Week of {short.format(week.start)}</p>
        <ol className="mt-2 grid grid-cols-7 gap-1">
          {days.map(day => <li key={day.key} className="grid min-w-0 justify-items-center gap-1 text-center text-xs text-secondary"
            aria-label={`${fullDate.format(day.date)}: ${day.complete ? "Studied" : day.future ? "Upcoming" : "No study recorded"}`}>
            <span>{dayName.format(day.date)}</span>
            <span aria-hidden="true" className={`grid size-5 place-items-center rounded-full border ${day.complete ? "garden-day-watered" : day.future ? "border-dashed border-[var(--surface-border)]" : "border-[var(--surface-border)]"}`}>
              {day.complete ? <Check className="size-3.5" /> : day.future ? "" : "·"}
            </span>
          </li>)}
        </ol>
        <p className="mt-2 text-center text-xs text-secondary">✓ Studied · No study recorded <span className="whitespace-nowrap">○ Upcoming</span></p>
      </div>
    </section>
    <Grove trees={trees} canopy={canopy} />
  </div>;
}
