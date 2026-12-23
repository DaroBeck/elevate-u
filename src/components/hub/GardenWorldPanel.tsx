"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight, Flower2, Leaf, Lock, Map, Move, Shovel, Sprout, Trees, X } from "lucide-react";
import { availableGardenInventory, canVisit, changeGardenTile, expeditions, expeditionProgress, gardenEvidence, gardenInventory, gardenWorldItems, plotSize, type GardenBiome, type GardenItem } from "@/lib/gardenWorld";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { rewardInventory } from "@/lib/studyRewards";
import { useStudyRewards } from "./studyRewardsStorage";
import { useGardenWorld, saveGardenWorld } from "./gardenWorldStorage";
import type { HubActivity } from "@/lib/hubActivity";
import type { StudySubject } from "@/lib/studyWorkspace";
import styles from "./GardenWorld.module.css";

const noRows: HubActivity[] = [];
const noSubjects: StudySubject[] = [];
const sceneNames: Record<GardenBiome, string> = { home: "The home garden", alpine: "Alpine meadow", glasshouse: "Tropical glasshouse", courtyard: "Quiet courtyard", orchard: "The orchard" };
const sceneColors: Record<GardenBiome, { sky: string; sun: string; grass: string; grass2: string; hill: string; soil: string; border: string }> = {
  home: { sky: "#e5e8da", sun: "#f4dba2", grass: "#c2d6a2", grass2: "#b5ca92", hill: "#8fae83", soil: "#bb9c76", border: "#84a36b" },
  alpine: { sky: "#d7eced", sun: "#fff1ca", grass: "#c3d6c0", grass2: "#b2c8b5", hill: "#7f9da8", soil: "#9f9c90", border: "#7a9c89" },
  glasshouse: { sky: "#e6ebda", sun: "#f5d89b", grass: "#b9d5a0", grass2: "#a6c58a", hill: "#629b77", soil: "#ae9374", border: "#6a9d68" },
  courtyard: { sky: "#f4e6e5", sun: "#fed7aa", grass: "#d4dec0", grass2: "#c2d2ad", hill: "#b58f9a", soil: "#b7a58f", border: "#91a78c" },
  orchard: { sky: "#f3ebd4", sun: "#ffe1a0", grass: "#d1d8a0", grass2: "#c2cc8d", hill: "#a3b476", soil: "#bf9c74", border: "#9aa662" },
};
function ItemArt({ item, className }: { item: GardenItem; className?: string }) {
  const plantColors: Partial<Record<GardenItem, readonly string[]>> = { "seed-lavender": ["#a48bc8", "#795b9f"], "seed-sunflower": ["#f6d374", "#a97744"], "seed-alpine": ["#568cce", "#4169aa"], "seed-orchid": ["#ed93c5", "#b55c97"], "seed-sakura": ["#f1a5b7", "#ac6f8d"], "seed-apple": ["#91bd72", "#588b57"] };
  const plant = plantColors[item];
  return <svg className={className} viewBox="0 0 84 76" fill="none" aria-hidden="true">
    <ellipse cx="42" cy="65" rx="29" ry="7" fill="#263c27" opacity=".13" />
    {item === "decor-path" ? <><path d="M11 45q-4 9 0 14l24 11 35-14 3-10-31-12Z" fill="#96968e"/><path d="M11 45 42 30 73 44 40 61Z" fill="#dedfd0"/><path d="m23 44 17-8 20 8-18 9Z" fill="#f0eddd"/><path d="m31 56 9 5 33-17" stroke="#787a72" strokeOpacity=".5"/></> : item === "decor-bench" ? <><path d="M18 50 19 64 24 64 25 52M60 51 60 65 65 65 65 50" fill="#425c50"/><path d="M17 31 66 31 66 48 17 48Z" fill="#a57551"/><path d="M17 32h49m-49 8h49" stroke="#e6bd88" strokeWidth="4"/><path d="M14 48 64 46 72 54 20 57Z" fill="#c58c58"/><path d="M20 57 72 54 72 59 20 62Z" fill="#876140"/><path d="M21 31v24m42-24v24" stroke="#53665a" strokeWidth="3"/></> : item === "decor-pond" ? <><ellipse cx="42" cy="52" rx="35" ry="17" fill="#8b9c87"/><ellipse cx="42" cy="50" rx="30" ry="13" fill="#89c6c8"/><path d="M23 45q7-4 16 0m6 10q12 3 19-3" stroke="#d6eff0" strokeWidth="1.8" strokeLinecap="round"/><path d="M46 44a7 4 0 1 1 0 5l-1-2 7-1Z" fill="#608e60"/><path d="m51 46-2-6 3 1 2-4 2 4 3-1-2 6Z" fill="#e9a0b5"/><path d="M20 58 16 56m50 2 4-3m-10 6 5-2" stroke="#d9dfc6" strokeWidth="3" strokeLinecap="round"/></> : item === "decor-lantern" ? <><path d="M40 65V21q1-11 10-10 8 0 9 8" stroke="#506353" strokeWidth="4" strokeLinecap="round"/><path d="M47 29 51 24 66 24 70 29 66 48 51 48Z" fill="#43594a"/><path d="M53 30h11l-2 13h-8Z" fill="#ffe5a3"/><path d="m55 24 5-5 5 5" fill="#526657"/><ellipse cx="40" cy="65" rx="9" ry="3" fill="#748263"/></> : plant && (item === "seed-sakura" || item === "seed-apple") ? <>
      <path d="M40 64q4-8 2-22l-2-19h6l1 24q0 11 5 17Z" fill="#91704f"/><path d="M43 45 30 32m15 9 15-12" stroke="#91704f" strokeWidth="4" strokeLinecap="round"/><path d="M18 37q-14-18 4-27 5-12 21-7 14-8 24 8 12 2 11 15 4 15-13 18-9 10-24 4-16 4-23-11Z" fill={plant[0]}/><path d="M25 14q4-9 17-8 11-5 20 3-6 7-18 8-9 8-19-3Z" fill="#fff7e6" opacity=".4"/>{[[27,23],[56,16],[47,34],[64,32],[22,35]].map(([x,y])=><circle key={x} cx={x} cy={y} r="3.4" fill={item === "seed-apple" ? "#d96e54" : "#ffe1e5"}/>)}</> : plant ? <>
      <path d="M14 62q5-8 28-8t28 8q-6 7-28 7T14 62Z" fill="#a98e67"/>
      {[0,1,2].map((n)=>{const x=26+n*16,y=n===1?22:35;return <g key={n}><path d={`M${x} 61V${y}`} stroke="#4e855b" strokeWidth="2.5" strokeLinecap="round"/><path d={`M${x} 53q-10-4-10-12 10 0 10 12Zm0-7q9-3 10-10-9 0-10 10Z`} fill="#76a568"/>{item === "seed-lavender" ? <>{[0,1,2,3].map(i=><ellipse key={i} cx={x+(i%2?3:-3)} cy={y+i*4} rx="4" ry="3" fill={i%2?plant[1]:plant[0]}/>)}</> : <>{[0,1,2,3,4,5].map(i=><ellipse key={i} cx={x} cy={y-6} rx="4" ry="6" fill={plant[0]} transform={`rotate(${60*i} ${x} ${y})`}/>)}<circle cx={x} cy={y} r="4" fill={plant[1]}/></>}</g>;})}</> : null}
  </svg>;
}
function Landscape({ biome }: { biome: GardenBiome }) {
  const c = sceneColors[biome];
  return <svg className={styles.landscape} viewBox="0 0 700 172" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="700" height="172" fill={c.sky}/><circle cx="582" cy="45" r="28" fill={c.sun}/>
    <path d="M91 36q11-11 23 0 11-8 22 0m377-1q11-10 23 0" stroke="#fff" strokeOpacity=".9" strokeWidth="3" fill="none" strokeLinecap="round"/>
    {biome === "alpine" ? <><path d="M0 150 133 20 242 150 335 46 435 155 560 15 700 155Z" fill={c.hill}/><path d="m86 68 47-48 53 64-36-13-19 14-19-13Zm427 3 47-56 47 60-31-8-15 12-16-14Z" fill="#f9f7ed"/></> : <><path d="M0 119q150-114 286 3 143-91 251-25 88-51 163 0v75H0Z" fill={c.hill}/><path d="M0 151q150-66 338-4 207-77 362-5v30H0Z" fill={c.grass2}/></>}
    {biome === "glasshouse" && <g stroke="#628e74" strokeWidth="3" fill="#f6f8da" fillOpacity=".25"><path d="M196 157V75l64-52h180l64 52v82Z"/><path d="M196 75h308M260 23v134m60-134v134m60-134v134m60-134v134M228 48h244"/><path d="M331 157v-57h39v57"/></g>}
    {biome === "courtyard" && <g fill="#986f78"><path d="M310 155V78h11v77m60 0V78h11v77M293 78h118l-7-7H301Zm8-11h103l-10-8h-83Z"/><path d="M310 94h82v7h-82Z"/></g>}
    {biome === "orchard" && [100,190,285,385,485,590].map((x,i)=><g key={x}><path d={`M${x-3} 147  ${x-3} 101 ${x+4} 101 ${x+4} 147Z`} fill="#886749"/><circle cx={x} cy={91+(i%2*7)} r="25" fill="#87ad66"/><circle cx={x-8} cy={83+(i%2*7)} r="10" fill="#a6c47c"/><circle cx={x+7} cy={96+(i%2*7)} r="3" fill="#c97153"/></g>)}
    <path d="M0 161Q350 141 700 161V172H0Z" fill={c.grass}/>
  </svg>;
}
const tabs = [{ id: "plot", label: "My garden", icon: Shovel }, { id: "greenhouse", label: "Greenhouse", icon: Sprout }, { id: "expeditions", label: "Expeditions", icon: Map }, { id: "orchard", label: "Orchard & beds", icon: Trees }] as const;
type WorldTab = typeof tabs[number]["id"];

export function GardenWorldPanel({ rows = noRows, now, subjects = noSubjects }: { rows?: readonly HubActivity[]; now: number; subjects?: readonly StudySubject[] }) {
  const owner = useAccountOwner();
  return <GardenWorldInside key={owner ?? "loading"} owner={owner} rows={rows} now={now} subjects={subjects}/>;
}
function GardenWorldInside({ owner, rows, now, subjects }: { owner: string | null; rows: readonly HubActivity[]; now: number; subjects: readonly StudySubject[] }) {
  const saved = useGardenWorld(owner);
  const ledger = useStudyRewards(owner);
  const bonuses = rewardInventory(ledger);
  const world = useMemo(() => ({ ...saved, evidence: gardenEvidence(saved.evidence, rows, now, subjects) }), [saved, rows, now, subjects]);
  const [tab, setTab] = useState<WorldTab>("plot");
  const [tool, setTool] = useState<GardenItem | null>(null);
  const [source, setSource] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const biome = world.biome;
  const scene = sceneColors[biome];
  const layout = world.layouts[biome] ?? {};
  const stock = availableGardenInventory(world, bonuses);
  const totalStock = gardenInventory(world.evidence, bonuses);
  const placed = Object.values(world.layouts).reduce((sum, value) => sum + Object.keys(value ?? {}).length, 0);
  const unlocked = expeditions.filter(expedition => expeditionProgress(world.evidence, expedition).unlocked).length;
  const next = expeditions.find(expedition => !expeditionProgress(world.evidence, expedition).unlocked);
  const selectedItem = source !== null ? layout[source] : undefined;
  const itemName = (id: GardenItem) => gardenWorldItems.find(item => item.id === id)!.name;
  function resetSelection() { setSource(null); setTool(null); }
  function visit(id: GardenBiome) {
    if (!canVisit(id, world.evidence)) return;
    const ok = saveGardenWorld(owner, old => ({ ...old, evidence: gardenEvidence(old.evidence, rows, now, subjects), biome: id }));
    setError(!ok); setNotice(ok ? `You're visiting ${sceneNames[id]}.` : "Your garden couldn't be saved. Check your browser storage.");
    if (ok) { resetSelection(); setTab("plot"); }
  }
  function selectTool(item: GardenItem) {
    if (!owner || stock[item] < 1) return;
    setTool(item); setSource(null); setError(false); setNotice(`Tap an empty plot to place ${itemName(item).toLowerCase()}.`); setTab("plot");
  }
  function edit(target: number, remove = false) {
    if (!owner) return;
    if (!remove && layout[target]) {
      if (tool) { setNotice("That plot is occupied. Choose an empty plot or cancel your selection."); return; }
      setSource(source === target ? null : target); setError(false); setNotice(source === target ? "Selection cleared." : `Choose an empty plot to move ${itemName(layout[target]).toLowerCase()}, or return it to your collection.`); return;
    }
    if (!tool && source === null) { setNotice("Choose a plant or decoration from your collection first."); return; }
    const action = remove ? { kind: "remove" as const } : tool ? { kind: "place" as const, item: tool } : { kind: "move" as const, source: source! };
    let changed = false;
    const ok = saveGardenWorld(owner, old => {
      const current = { ...old, evidence: gardenEvidence(old.evidence, rows, now, subjects) };
      const result = changeGardenTile(current, biome, target, action, bonuses);
      changed = result !== current;
      return result;
    });
    setError(!ok);
    if (!ok) { setNotice("Your change could not be saved. Check your browser storage and try again."); return; }
    if (!changed) { setNotice("That plot or item is no longer available. Choose another."); return; }
    resetSelection(); setNotice(remove ? "Returned to your collection. You can plant it again any time." : action.kind === "move" ? "Moved to its new home." : "Placed in your garden.");
  }
  return <section className="hub-card overflow-hidden p-4 sm:p-6" aria-labelledby="world-heading" onKeyDown={e=>{if(e.key==="Escape"&&(tool||source!==null)){resetSelection();setNotice("Selection cleared."); e.stopPropagation();}}}>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-bold uppercase tracking-[.16em] text-secondary">Your own little world</p><h2 id="world-heading" className="academia-title mt-1 text-3xl">Garden studio</h2><p className="mt-1 max-w-xl text-sm text-secondary">Make a place to come back to. Study at your own pace, discover new gardens and collect things to make each one yours.</p></div>
      <div className="flex flex-wrap gap-2 text-xs font-semibold"><span className="rounded-full border border-[var(--surface-border)] px-3 py-2">{placed} placed</span><span className="rounded-full border border-[var(--surface-border)] px-3 py-2">{unlocked + 1}/5 landscapes</span></div>
    </div>
    <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Garden views">{tabs.map(({id,label,icon:Icon})=><button key={id} type="button" aria-pressed={tab===id} className="garden-choice flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--surface-border)] px-3 text-sm font-semibold" onClick={()=>{resetSelection();setNotice(""); setError(false);setTab(id);}}><Icon className="size-4" aria-hidden/>{label}</button>)}</div>
    {tab === "plot" && <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(12rem,.55fr)]">
      <div className="min-w-0">
        <div className={styles.scene} style={{"--plot-edge":scene.border,"--plot-grass":scene.grass,"--plot-other":scene.grass2,"--plot-soil":scene.soil} as React.CSSProperties}>
          <Landscape biome={biome}/><div className={styles.sign}><Leaf className="size-4" aria-hidden/>{sceneNames[biome]}</div>
          <div className={styles.plot} role="group" aria-label={`Arrange items in ${sceneNames[biome]}`}>
            {Array.from({length:plotSize},(_, index)=>{const item=layout[index];return <button key={index} type="button" className={styles.cell} aria-label={`Plot ${Math.floor(index/5)+1}, ${index%5+1}: ${item ? itemName(item) : "empty"}`} aria-pressed={source===index} data-empty={!item} data-placement={!!tool||source!==null} onClick={()=>edit(index)} disabled={!owner}><span className={styles.grassMark} aria-hidden>{index%4===0?"⌁":"·"}</span>{item&&<ItemArt item={item} className={styles.art}/>}</button>;})}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2"><label htmlFor="garden-landscape" className="text-sm font-semibold">Landscape</label><select className="min-h-11 max-w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-2 text-sm" id="garden-landscape" value={biome} onChange={e=>visit(e.target.value as GardenBiome)} disabled={!owner}>{Object.entries(sceneNames).map(([id,label])=><option key={id} value={id} disabled={!canVisit(id as GardenBiome,world.evidence)}>{label}{!canVisit(id as GardenBiome,world.evidence)?" (locked)":""}</option>)}</select>{next&&<button type="button" className="hub-link" onClick={()=>{resetSelection();setTab("expeditions")}}>Next expedition<ChevronRight className="size-4" aria-hidden/></button>}</div>
        <p className="mt-2 text-xs text-secondary">Select a decoration, then an empty plot. Select an existing item to move it. Nothing is lost when you put it back in your collection.</p>
        {(selectedItem||tool)&&<div className="mt-2 flex flex-wrap gap-2"><button type="button" className="hub-soft" onClick={()=>{resetSelection();setNotice("Selection cleared.");}}><X className="size-4" aria-hidden/> Cancel</button>{selectedItem&&source!==null&&<button type="button" className="hub-soft" onClick={()=>edit(source,true)}><Move className="size-4" aria-hidden/> Return {itemName(selectedItem)} to collection</button>}</div>}
        <p role="status" className={`mt-2 min-h-6 text-sm ${error ? "text-red-600 dark:text-red-400" : "text-secondary"}`}>{notice}</p>
      </div>
      <div className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3"><h3 className="font-bold">Your collection</h3><p className="mt-1 text-xs text-secondary">Earned items available to place.</p><div className="mt-3 grid grid-cols-2 gap-2">{gardenWorldItems.filter(item=>totalStock[item.id]>0).map(item=><button type="button" key={item.id} className="garden-choice grid min-w-0 justify-items-center rounded-xl border border-[var(--surface-border)] p-2 text-center disabled:opacity-50" disabled={!owner||stock[item.id]<1} aria-pressed={tool===item.id} onClick={()=>selectTool(item.id)} title={item.description}><ItemArt item={item.id} className="h-11 w-14"/><span className="text-xs font-semibold">{item.name}</span><span className="text-[11px] text-secondary">{stock[item.id]} available</span></button>)}</div><p className="mt-3 text-xs text-secondary">New plants and decorations come from expeditions and study rewards.</p></div>
    </div>}
    {tab === "greenhouse" && <div className="mt-4"><div className={styles.banner}><div><h3 className="text-lg font-bold">Inside the greenhouse</h3><p className="mt-1 text-sm">Discover new varieties. A planted seed stays in your garden, or can return to this collection whenever you like.</p></div><Sprout className="size-12 shrink-0" aria-hidden/></div><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{gardenWorldItems.filter(item=>item.id.startsWith("seed-")).map(item=>{const total=totalStock[item.id], available=stock[item.id];return <article key={item.id} className="rounded-xl border border-[var(--surface-border)] p-3"><div className={styles.specimen}><ItemArt item={item.id} className="h-20 w-full"/></div><h4 className="mt-2 font-semibold">{item.name}</h4><p className="mt-1 text-xs text-secondary">{item.description}</p><p className="mt-2 text-xs font-semibold">{total?`${total-available} planted · ${available} available`:"Not discovered yet"}</p><button type="button" disabled={!owner||available<1} className="hub-soft mt-2 w-full disabled:opacity-50" onClick={()=>selectTool(item.id)}>{total ? available?"Plant seed":"All planted" : <><Lock className="size-3.5" aria-hidden/> Locked</>}</button></article>;})}</div></div>}
    {tab === "expeditions" && <div className="mt-4"><div className={styles.banner}><div><h3 className="text-lg font-bold">The garden atlas</h3><p className="mt-1 text-sm">Four places to discover, one study day at a time. All completed study days count; breaks never reset an expedition.</p></div><Map className="size-12 shrink-0" aria-hidden/></div><ol className="mt-4 grid gap-3 md:grid-cols-2">{expeditions.map(expedition=>{const p=expeditionProgress(world.evidence,expedition);return <li key={expedition.id} className="overflow-hidden rounded-xl border border-[var(--surface-border)]"><div className="relative isolate h-24 overflow-hidden"><Landscape biome={expedition.id}/><span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-emerald-950">{p.unlocked?"Discovered":"Still to discover"}</span></div><div className="p-3"><h4 className="font-bold">{expedition.name}</h4><p className="mt-1 text-sm text-secondary">{expedition.story}</p><div className="mt-3 flex items-center justify-between text-xs font-semibold"><span>Study days</span><span>{p.days}/{expedition.days}</span></div><progress className="garden-growth mt-1 w-full" max={expedition.days} value={p.days} aria-label={`${expedition.name} study days`}/><div className="mt-2 flex items-center justify-between text-xs font-semibold"><span>Days with 10 min, 3 questions or a paper</span><span>{p.variety}/{expedition.variety}</span></div><progress className="garden-growth mt-1 w-full" max={expedition.variety} value={p.variety} aria-label={`${expedition.name} meaningful study days`}/><div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><ItemArt item={expedition.reward} className="size-9"/><span className="text-secondary">2 {itemName(expedition.reward)} seeds + {itemName(expedition.extra)}</span></div><button type="button" className="hub-soft mt-3 w-full disabled:opacity-60" disabled={!owner||!p.unlocked} onClick={()=>visit(expedition.id)}>{p.unlocked?<><Check className="size-4" aria-hidden/> Visit garden<ArrowRight className="size-4" aria-hidden/></>:<><Lock className="size-4" aria-hidden/> Keep exploring</>}</button></div></li>;})}</ol></div>}
    {tab === "orchard" && <div className="mt-4"><div className={styles.banner}><div><h3 className="text-lg font-bold">The orchard</h3><p className="mt-1 text-sm">Milestones that grow with you. A day off won’t take a single leaf away.</p></div><Trees className="size-12 shrink-0" aria-hidden/></div><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[3,7,14,21,35,60,90,120].map(days=>{const earned=world.evidence.days.length>=days;return <article key={days} className="rounded-xl border border-[var(--surface-border)] p-3 text-center"><ItemArt item="seed-apple" className={`mx-auto h-16 w-20 ${earned?"":"opacity-30 grayscale"}`}/><p className="font-semibold">{days} study days</p><p className="mt-1 text-xs text-secondary">{earned?"Tree grown":`${days-world.evidence.days.length} days to go`}</p></article>;})}</div><h3 className="mt-6 flex items-center gap-2 font-bold"><Flower2 className="size-5 text-accent" aria-hidden/> Your subject beds</h3><p className="mt-1 text-sm text-secondary">Every saved subject has its own bed. A study day tagged to a subject grows that bed; older subjects stay here too.</p><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(world.evidence.subjects).map(([key,bed],index)=>{const days=bed.days.length, item=(["seed-lavender","seed-sunflower","seed-alpine","seed-orchid"] as const)[index%4];return <article key={key} className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3"><div className={styles.bed}>{Array.from({length:4},(_,i)=><ItemArt key={i} item={item} className={`w-1/4 ${i<Math.min(4,Math.ceil(days/3))?"":"opacity-20 grayscale"}`}/>)}</div><h4 className="mt-2 break-words text-sm font-bold">{bed.name}</h4><p className="mt-1 text-xs text-secondary">{days} {days===1?"study day":"study days"} · {days===0?"Ready to plant":days<3?"First shoots":days<9?"Growing":"Full bloom"}</p></article>;})}</div>{!Object.keys(world.evidence.subjects).length&&<p className="mt-3 rounded-xl border border-dashed border-[var(--surface-border)] p-4 text-sm text-secondary">Save a subject to My Desk or tag a focus session to one and its bed will appear here.</p>}</div>}
    <nav className="mt-4 flex flex-wrap gap-2 border-t border-[var(--surface-border)] pt-4" aria-label="More ways to grow your garden">
      <Link className="hub-soft" href="/hub?view=quests" scroll={false}>Quests &amp; collections<ChevronRight className="size-4" aria-hidden/></Link>
      <Link className="hub-soft" href="/hub?view=room" scroll={false}>My study room<ChevronRight className="size-4" aria-hidden/></Link>
      <Link className="hub-soft" href="/hub?view=companion" scroll={false}>Study companion<ChevronRight className="size-4" aria-hidden/></Link>
    </nav>
    <p className="mt-4 text-xs text-secondary">Your layout and garden milestones are saved on this device for this profile. Study rewards remain cosmetic and never affect access to learning resources.</p>
  </section>;
}
