"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight, Flower2, Leaf, Lock, Map, Move, Shovel, Sprout, Trees, X, Undo2, Redo2, Search, Moon, Sun, Sunset, BookOpen, Gift, LayoutGrid, Layers, Paintbrush } from "lucide-react";
import { availableGardenInventory, canVisit, changeGardenTile, expeditions, expeditionProgress, gardenEvidence, gardenWorldItems, gardenBiomes, gardenTimes, gardenPlotSize, nextGardenExpansion, ownedGardenInventory, gardenCollections, gardenMilestoneGifts, gardenItemUnlockHint, gardenPresets, previewGardenPreset, replaceGardenLayout, retainGardenInventory, type GardenBiome, type GardenItem, type GardenLayout, type GardenWorld, type GardenTime } from "@/lib/gardenWorld";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { rewardInventory } from "@/lib/studyRewards";
import { useStudyRewards } from "./studyRewardsStorage";
import { useGardenWorld, saveGardenWorld } from "./gardenWorldStorage";
import type { HubActivity } from "@/lib/hubActivity";
import type { StudySubject } from "@/lib/studyWorkspace";
import styles from "./GardenWorld.module.css";
import { ItemArt, Landscape, sceneNames, sceneColors } from "./GardenWorldArt";

const noRows: HubActivity[] = [];
const noSubjects: StudySubject[] = [];
const itemName = (id: GardenItem) => gardenWorldItems.find(item => item.id === id)!.name;
const tabs = [{ id: "plot", label: "My garden", icon: Shovel }, { id: "greenhouse", label: "Greenhouse", icon: Sprout }, { id: "expeditions", label: "Expeditions", icon: Map }, { id: "collections", label: "Collections", icon: BookOpen }, { id: "orchard", label: "Orchard & beds", icon: Trees }] as const;
type WorldTab = typeof tabs[number]["id"];
type Filter = "available"|"owned"|"all";
type Category = "all"|"plants"|"decorations";
type HistoryEdit = {biome: GardenBiome; before: GardenLayout; after: GardenLayout; title: string};
const times = { morning:{name:"Daylight",icon:Sun}, golden:{name:"Golden hour",icon:Sunset}, night:{name:"Starlight",icon:Moon} };

function Inventory({stock,total,owner,selected,select,plantsOnly=false,compact=false}:{stock:Record<GardenItem,number>;total:Record<GardenItem,number>;owner:string|null;selected:GardenItem|null;select:(item:GardenItem)=>void;plantsOnly?:boolean;compact?:boolean}) {
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState<Filter>(compact?"available":"all");
  const [category,setCategory]=useState<Category>(plantsOnly?"plants":"all");
  const shown=gardenWorldItems.filter(item=>(category==="all"||(category==="plants"?item.id.startsWith("seed-"):item.id.startsWith("decor-")))&&
    (filter==="all"||(filter==="available"?stock[item.id]>0:total[item.id]>0))&&`${item.name} ${item.description}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <>
    <div className="mt-3 space-y-2">
      <label className="relative block"><Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-secondary" aria-hidden/><input type="search" aria-label="Search garden collection" placeholder="Find a collectible…" className="min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] pl-9 pr-2 text-sm" value={search} onChange={e=>setSearch(e.target.value)}/></label>
      {!plantsOnly&&<div className="flex flex-wrap gap-1" role="group" aria-label="Collectible category">{([['all','Everything'],['plants','Plants'],['decorations','Decor']] as const).map(([id,label])=><button type="button" key={id} aria-pressed={category===id} className="garden-choice min-h-9 rounded-full border border-[var(--surface-border)] px-2 text-xs font-semibold" onClick={()=>setCategory(id)}>{label}</button>)}</div>}
      <div className="flex flex-wrap gap-1" role="group" aria-label="Collectible availability">{([['available','Available'],['owned','Discovered'],['all','All']] as const).map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} className="garden-choice min-h-9 rounded-full border border-[var(--surface-border)] px-2 text-xs font-semibold" onClick={()=>setFilter(id)}>{label}</button>)}</div>
    </div>
    <p className="mt-2 text-xs text-secondary">{shown.length} varieties shown</p>
    <div className={compact?styles.inventoryShelf:"mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"}>
      {shown.map(item=>{const owned=total[item.id], available=stock[item.id];return compact?<button type="button" key={item.id} className={`garden-choice grid min-w-0 justify-items-center rounded-xl border border-[var(--surface-border)] p-2 text-center disabled:opacity-65 ${!owned?"opacity-60":""}`} disabled={!owner||available<1} aria-pressed={selected===item.id} onClick={()=>select(item.id)} title={owned?item.description:gardenItemUnlockHint(item.id)}><ItemArt item={item.id} className={`h-12 w-14 ${!owned?"grayscale": ""}`}/><span className="text-xs font-semibold">{item.name}</span><span className="text-[11px] text-secondary">{owned?`${available} available`:"Not discovered"}</span></button>:<article key={item.id} className="rounded-xl border border-[var(--surface-border)] p-3"><div className={styles.specimen}><ItemArt item={item.id} className={`h-20 w-full ${owned?"":"opacity-65 grayscale"}`}/></div><h4 className="mt-2 font-semibold">{item.name}</h4><p className="mt-1 text-xs text-secondary">{item.description}</p><p className="mt-2 text-xs font-semibold">{owned?`${owned-available} placed · ${available} available`:gardenItemUnlockHint(item.id)}</p><button type="button" disabled={!owner||available<1} className="hub-soft mt-3 w-full disabled:opacity-60" onClick={()=>select(item.id)}>{owned ? available?"Place in garden":"All placed" : <><Lock className="size-3.5" aria-hidden/> Locked</>}</button></article>;})}
    </div>
    {!shown.length&&<p className="rounded-lg border border-dashed border-[var(--surface-border)] p-3 text-xs text-secondary">No matching collectibles. Try a different search or choose All.</p>}
  </>;
}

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
  const [brush,setBrush]=useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [history,setHistory]=useState<HistoryEdit[]>([]);
  const [redo,setRedo]=useState<HistoryEdit[]>([]);
  const [focusPlot,setFocusPlot]=useState(false);
  const plotRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(focusPlot&&tab==="plot"){plotRef.current?.focus();}},[focusPlot,tab]);
  const biome = world.biome, scene = sceneColors[biome];
  const layout = world.layouts[biome] ?? {};
  const stock = availableGardenInventory(world, bonuses), totalStock = ownedGardenInventory(world, bonuses);
  const placed = Object.values(world.layouts).reduce((sum, value) => sum + Object.keys(value ?? {}).length, 0);
  const unlocked = expeditions.filter(expedition => expeditionProgress(world.evidence, expedition).unlocked).length;
  const next = expeditions.find(expedition => !expeditionProgress(world.evidence, expedition).unlocked);
  const expansion=nextGardenExpansion(world.evidence), plots=gardenPlotSize(world.evidence);
  const selectedItem = source !== null ? layout[source] : undefined;
  const discovered=gardenWorldItems.filter(item=>totalStock[item.id]>0).length;
  const setsComplete=gardenCollections.filter(set=>set.items.every(id=>totalStock[id]>0)).length;
  function resetSelection() { setSource(null); setTool(null); setFocusPlot(false); }
  function switchTab(next:WorldTab){resetSelection();setNotice("");setError(false);setTab(next);}
  function fail(message:string){setError(true);setNotice(message);}
  function announce(message:string){setError(false);setNotice(message);}
  function visit(id: GardenBiome) {
    if (!canVisit(id, world.evidence)) return;
    const ok = saveGardenWorld(owner, old => ({ ...old, evidence: gardenEvidence(old.evidence, rows, now, subjects), biome: id }));
    if (!ok){fail("Your garden couldn't be saved. Check your browser storage.");return;}
    resetSelection();setTab("plot");announce(`You're visiting ${sceneNames[id]}.`);
  }
  function setTime(time:GardenTime){if(!owner)return;const ok=saveGardenWorld(owner,old=>({...old,time}));if(ok)announce(`${times[time].name} lighting selected.`);else fail("Your lighting choice could not be saved.");}
  function selectTool(item: GardenItem) {
    if (!owner || stock[item] < 1) return;
    setTool(item); setSource(null);setFocusPlot(true);announce(`Choose an empty plot to place ${itemName(item).toLowerCase()}.`); setTab("plot");
    // When choosing inventory from the current tab, bring the garden into keyboard focus.
    if(tab==="plot")plotRef.current?.focus();
  }
  function applyEdit(title:string,action:(current:GardenWorld)=>GardenWorld){
    let record:HistoryEdit|undefined;
    const ok=saveGardenWorld(owner,old=>{
      if(old.biome!==biome)return old;
      const current=retainGardenInventory({...old,evidence:gardenEvidence(old.evidence,rows,now,subjects)},bonuses);
      const result=action(current);
      if(result===current)return old;
      record={biome,before:{...current.layouts[biome]},after:{...result.layouts[biome]},title};
      return result;
    });
    if(!ok){fail("Your change could not be saved. Check your browser storage and try again.");return false;}
    if(!record){announce("The garden changed elsewhere or that item is unavailable. Try another plot.");return false;}
    setHistory(old=>[...old.slice(-39),record!]);setRedo([]);return true;
  }
  function edit(target: number, remove = false) {
    if (!owner) return;
    if (!remove && layout[target]) {
      if (tool) { announce("That plot is occupied. Choose an empty plot or cancel your selection."); return; }
      if(source===null || source===target){setSource(source === target ? null : target);announce(source === target ? "Selection cleared." : `Move or swap ${itemName(layout[target]).toLowerCase()}, or return it to your collection.`);return;}
    }
    if (!tool && source === null) { announce("Choose a plant or decoration from your collection first."); return; }
    const action = remove ? { kind: "remove" as const } : tool ? { kind: "place" as const, item: tool } : { kind: layout[target]?"swap" as const:"move" as const, source: source! };
    const expectedSource=source===null?undefined:layout[source],expectedTarget=layout[target];
    const ok=applyEdit(remove?"Return to collection":action.kind==="swap"?"Swap items":action.kind==="move"?"Move item":"Plant or decorate",current=>{
      const currentLayout=current.layouts[biome]??{};
      if(currentLayout[target]!==expectedTarget || (source!==null&&currentLayout[source]!==expectedSource))return current;
      return changeGardenTile(current,biome,target,action,bonuses);
    });
    if(!ok)return;
    if(action.kind==="place"&&brush&&tool&&stock[tool]>1){setSource(null);announce(`Placed. Choose another empty plot for ${itemName(tool).toLowerCase()}.`);return;}
    resetSelection(); announce(remove ? "Returned to your collection. You can place it again any time." : action.kind === "move" ? "Moved to its new home." : action.kind==="swap"?"Swapped positions.":"Placed in your garden.");
  }
  function applyPreset(preset:typeof gardenPresets[number]){
    let added=0;const ok=applyEdit(preset.name,current=>{const preview=previewGardenPreset(current,biome,preset,bonuses);added=preview.added;return added?replaceGardenLayout(current,biome,current.layouts[biome]??{},preview.layout,bonuses):current;});
    if(ok){resetSelection();announce(`${preset.name}: ${added} new ${added===1?"item":"items"} placed without disturbing your existing layout.`);}
  }
  function historyAction(direction:"undo"|"redo"){
    const records=direction==="undo"?history:redo, record=records.at(-1);if(!record)return;
    let changed=false;
    const ok=saveGardenWorld(owner,old=>{const current=retainGardenInventory({...old,evidence:gardenEvidence(old.evidence,rows,now,subjects)},bonuses);const result=replaceGardenLayout(current,record.biome,direction==="undo"?record.after:record.before,direction==="undo"?record.before:record.after,bonuses);changed=result!==current;return changed?{...result,biome:record.biome}:old;});
    if(!ok){fail("Could not save that change. Your previous layout is intact.");return;}
    if(!changed){announce("That change cannot be replayed because your layout or collection has changed. Nothing was overwritten.");return;}
    if(direction==="undo"){setHistory(old=>old.slice(0,-1));setRedo(old=>[...old,record]);}else{setRedo(old=>old.slice(0,-1));setHistory(old=>[...old,record]);}
    resetSelection();setTab("plot");announce(`${direction==="undo"?"Undid":"Redid"}: ${record.title}.`);
  }
  return <section className="hub-card overflow-hidden p-4 sm:p-6" aria-labelledby="world-heading" onKeyDown={e=>{if(e.key==="Escape"&&(tool||source!==null)){resetSelection();announce("Selection cleared."); e.stopPropagation();}}}>
    <header className={styles.studioHeading}>
      <div><p className="text-xs font-bold uppercase tracking-[.16em]">Your own little world</p><h2 id="world-heading" className="academia-title mt-1 text-3xl sm:text-4xl">Garden studio</h2><p className="mt-2 max-w-xl text-sm">A space that grows with you. Take a quiet break, explore new places and make each landscape your own.</p></div>
      <div className={styles.metrics}><div><strong>{unlocked+1}/{gardenBiomes.length}</strong><span>Places</span></div><div><strong>{discovered}/{gardenWorldItems.length}</strong><span>Collectibles</span></div><div><strong>{placed}</strong><span>Placed</span></div><div><strong>{setsComplete}/{gardenCollections.length}</strong><span>Sets</span></div></div>
    </header>
    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Garden views">{tabs.map(({id,label,icon:Icon})=><button key={id} type="button" aria-pressed={tab===id} className="garden-choice flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--surface-border)] px-3 text-sm font-semibold" onClick={()=>switchTab(id)}><Icon className="size-4" aria-hidden/>{label}</button>)}</div>
    {tab === "plot" && <div className="mt-4 grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(13rem,.5fr)]">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-2"><label htmlFor="garden-landscape" className="text-sm font-semibold">Landscape</label><select className="min-h-11 max-w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-2 text-sm" id="garden-landscape" value={biome} onChange={e=>visit(e.target.value as GardenBiome)} disabled={!owner}>{Object.entries(sceneNames).map(([id,label])=><option key={id} value={id} disabled={!canVisit(id as GardenBiome,world.evidence)}>{label}{!canVisit(id as GardenBiome,world.evidence)?" (locked)":""}</option>)}</select><button type="button" className="hub-link" onClick={()=>switchTab("expeditions")}>View atlas<ChevronRight className="size-4" aria-hidden/></button></div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><div role="group" aria-label="Garden lighting" className="flex flex-wrap items-center gap-1">{gardenTimes.map(time=>{const {name,icon:Icon}=times[time];return <button type="button" key={time} onClick={()=>setTime(time)} disabled={!owner} aria-pressed={world.time===time} className="garden-choice flex min-h-9 items-center gap-1 rounded-full border border-[var(--surface-border)] px-2 text-xs font-semibold"><Icon size={15} aria-hidden/>{name}</button>;})}</div><span className="text-xs text-secondary">{Object.keys(layout).length}/{plots} plots used</span></div>
        <div className={styles.scene} data-light={world.time} style={{"--plot-edge":scene.border,"--plot-grass":scene.grass,"--plot-other":scene.grass2,"--plot-soil":scene.soil} as React.CSSProperties}>
          <Landscape biome={biome} time={world.time}/><div className={styles.sign}><Leaf className="size-4" aria-hidden/>{sceneNames[biome]}</div>
          <div tabIndex={-1} ref={plotRef} className={styles.plot} role="group" aria-label={`Arrange items in ${sceneNames[biome]}`}>
            {Array.from({length:plots},(_, index)=>{const item=layout[index];return <button key={index} type="button" className={styles.cell} aria-label={`Plot ${Math.floor(index/5)+1}, ${index%5+1}: ${item ? itemName(item) : "empty"}`} aria-pressed={source===index} data-empty={!item} data-placement={!!tool||source!==null} onClick={()=>edit(index)} disabled={!owner}><span className={styles.grassMark} aria-hidden>{index%4===0?"⌁":"·"}</span>{item&&<ItemArt item={item} className={styles.art}/>}</button>;})}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" disabled={!owner||!history.length} className="hub-soft disabled:opacity-50" onClick={()=>historyAction("undo")}><Undo2 className="size-4" aria-hidden/> Undo</button><button type="button" disabled={!owner||!redo.length} className="hub-soft disabled:opacity-50" onClick={()=>historyAction("redo")}><Redo2 className="size-4" aria-hidden/> Redo</button><label className="flex min-h-11 items-center gap-2 rounded-xl border border-[var(--surface-border)] px-3 text-xs font-semibold"><Paintbrush className="size-4" aria-hidden/><input type="checkbox" checked={brush} onChange={e=>setBrush(e.target.checked)}/> Repeat placement</label></div>
        <p className="mt-2 text-xs text-secondary">Choose a collectible and an empty plot. To rearrange, select an existing item and choose its destination, even if another item is already there. Nothing is lost when you move or return it.</p>
        {(selectedItem||tool)&&<div className="mt-2 flex flex-wrap gap-2"><button type="button" className="hub-soft" onClick={()=>{resetSelection();announce("Selection cleared.");}}><X className="size-4" aria-hidden/> Cancel</button>{selectedItem&&source!==null&&<button type="button" className="hub-soft" onClick={()=>edit(source,true)}><Move className="size-4" aria-hidden/> Return {itemName(selectedItem)} to collection</button>}</div>}
        <p role="status" className={`mt-2 min-h-6 text-sm ${error ? "text-red-600 dark:text-red-400" : "text-secondary"}`}>{notice}</p>
        <section className="mt-1 rounded-xl border border-[var(--surface-border)] p-3" aria-label="Garden expansion"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-bold"><Layers className="size-4 text-accent" aria-hidden/> Garden expansion</h3><span className="text-xs font-semibold">{plots} plots per landscape</span></div>{expansion?<><p className="mt-1 text-xs text-secondary">{Math.max(0,expansion.days-world.evidence.days.length)} more study days add ten new plots to every landscape without moving your existing plants.</p><progress className="garden-growth mt-2 w-full" value={Math.min(expansion.days,world.evidence.days.length)} max={expansion.days} aria-label="Garden expansion progress"/></>:<p className="mt-1 text-xs text-secondary">All plot expansions unlocked. Enjoy the space you’ve earned.</p>}</section>
        <details className="mt-3 rounded-xl border border-[var(--surface-border)] p-3"><summary className="flex min-h-10 cursor-pointer items-center gap-2 font-semibold"><LayoutGrid className="size-4 text-accent" aria-hidden/> Quick layout ideas</summary><p className="mt-1 text-xs text-secondary">These only use available items and empty plots. Undo any arrangement.</p><div className="mt-3 grid gap-2 sm:grid-cols-3">{gardenPresets.map(preset=>{const preview=previewGardenPreset(world,biome,preset,bonuses);return <button type="button" key={preset.id} disabled={!owner||!preview.added} className="garden-choice rounded-xl border border-[var(--surface-border)] p-2 text-left disabled:opacity-60" onClick={()=>applyPreset(preset)}><strong className="block text-sm">{preset.name}</strong><span className="mt-1 block text-xs text-secondary">{preset.description}</span><span className="mt-2 block text-xs font-bold">{preview.added?`Add ${preview.added}`:"Unavailable"}</span></button>;})}</div></details>
      </div>
      <aside className="min-w-0 self-start rounded-xl border border-[var(--surface-border)] p-3"><h3 className="font-bold">Your collection</h3><p className="mt-1 text-xs text-secondary">{Object.values(stock).reduce((sum,n)=>sum+n,0)} items ready to place from {discovered} discovered varieties.</p><Inventory stock={stock} total={totalStock} owner={owner} selected={tool} select={selectTool} compact/><button type="button" className="hub-link mt-3" onClick={()=>switchTab("collections")}>See collection sets<ChevronRight className="size-4" aria-hidden/></button></aside>
    </div>}
    {tab === "greenhouse" && <div className="mt-4"><div className={styles.banner}><div><h3 className="text-lg font-bold">Inside the greenhouse</h3><p className="mt-1 text-sm">Discover each variety and keep track of every seed. All plants can be moved, returned and planted again.</p></div><Sprout className="size-12 shrink-0" aria-hidden/></div><Inventory stock={stock} total={totalStock} owner={owner} selected={tool} select={selectTool} plantsOnly/></div>}
    {tab === "expeditions" && <div className="mt-4"><div className={styles.banner}><div><h3 className="text-lg font-bold">The garden atlas</h3><p className="mt-1 text-sm">{expeditions.length} places to discover at your own pace. Every honest day of study counts. Rest doesn’t reset progress.</p></div><Map className="size-12 shrink-0" aria-hidden/></div>{next&&<div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--surface-border)] p-3"><div><p className="text-xs text-secondary">Next discovery</p><strong>{next.name}</strong></div><p className="text-sm text-secondary">{Math.max(0,next.days-world.evidence.days.length)} study days left · {Math.max(0,next.variety-expeditionProgress(world.evidence,next).variety)} activity days left</p><Link className="hub-link" href="/hub?view=room" scroll={false}>Study in your room<ArrowRight className="size-4" aria-hidden/></Link></div>}
      <ol className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{expeditions.map(expedition=>{const p=expeditionProgress(world.evidence,expedition);return <li key={expedition.id} className="overflow-hidden rounded-xl border border-[var(--surface-border)]"><div className="relative isolate h-28 overflow-hidden"><Landscape biome={expedition.id} time={expedition.id==="starlight"?"night":"morning"}/><span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-emerald-950">{p.unlocked?"Discovered":next?.id===expedition.id?"Your next stop":"Still to discover"}</span></div><div className="p-3"><h4 className="font-bold">{expedition.name}</h4><p className="mt-1 text-sm text-secondary">{expedition.story}</p><div className="mt-3 flex items-center justify-between text-xs font-semibold"><span>Study days</span><span>{p.days}/{expedition.days}</span></div><progress className="garden-growth mt-1 w-full" max={expedition.days} value={p.days} aria-label={`${expedition.name} study days`}/><div className="mt-2 flex items-center justify-between gap-1 text-xs font-semibold"><span>10 min, 3 questions or a paper</span><span>{p.variety}/{expedition.variety}</span></div><progress className="garden-growth mt-1 w-full" max={expedition.variety} value={p.variety} aria-label={`${expedition.name} meaningful study days`}/><div className="mt-3 flex items-center gap-2 text-xs"><ItemArt item={expedition.reward} className="size-10 shrink-0"/><span className="text-secondary">2 {itemName(expedition.reward)} seeds + {itemName(expedition.extra)}</span></div><button type="button" className="hub-soft mt-3 w-full disabled:opacity-60" disabled={!owner||!p.unlocked} onClick={()=>visit(expedition.id)}>{p.unlocked?<><Check className="size-4" aria-hidden/> Visit garden<ArrowRight className="size-4" aria-hidden/></>:<><Lock className="size-4" aria-hidden/> Keep exploring</>}</button></div></li>;})}</ol></div>}
    {tab==="collections"&&<div className="mt-4"><div className={styles.banner}><div><h3 className="text-lg font-bold">The collector’s guide</h3><p className="mt-1 text-sm">Complete a themed collection to earn a bonus. Discoveries count wherever they are planted; you never need to display them all at once.</p></div><BookOpen className="size-12 shrink-0" aria-hidden/></div><div className="mt-4 grid gap-3 md:grid-cols-2">{gardenCollections.map(set=>{const found=set.items.filter(id=>totalStock[id]>0).length,complete=found===set.items.length;return <article className="rounded-xl border border-[var(--surface-border)] p-3" key={set.id}><div className="flex items-center justify-between gap-2"><h3 className="font-bold">{set.name}</h3><span className="text-xs font-semibold">{found}/{set.items.length}{complete?" · Complete":""}</span></div><progress className="garden-growth mt-2 w-full" max={set.items.length} value={found} aria-label={`${set.name} discoveries`}/><ul className="mt-3 grid grid-cols-3 gap-2">{set.items.map(id=><li key={id} className="rounded-lg border border-[var(--surface-border)] p-1.5 text-center"><ItemArt item={id} className={`mx-auto h-12 w-14 ${totalStock[id]?"":"opacity-35 grayscale"}`}/><span className="block text-[10px] font-semibold">{itemName(id)}</span><span className="text-[10px] text-secondary">{totalStock[id]?"✓ Discovered":"Not yet"}</span></li>)}</ul><div className="mt-3 flex items-center gap-2 rounded-lg bg-[var(--surface)] p-2 text-sm"><Gift className="size-4 shrink-0 text-accent" aria-hidden/><ItemArt item={set.reward} className="size-9 shrink-0"/><span>{complete?"Bonus unlocked: ":"Complete to earn: "}<strong>{itemName(set.reward)}</strong></span></div></article>;})}</div><h3 className="mt-6 text-lg font-bold">Collectible catalogue</h3><Inventory stock={stock} total={totalStock} owner={owner} selected={tool} select={selectTool}/></div>}
    {tab === "orchard" && <div className="mt-4"><div className={styles.banner}><div><h3 className="text-lg font-bold">The orchard</h3><p className="mt-1 text-sm">Milestones that grow with you. A day off won’t take a single leaf away.</p></div><Trees className="size-12 shrink-0" aria-hidden/></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{world.evidence.days.length} study days saved</p><p className="text-xs text-secondary">Forever yours, even when older activity falls out of your history.</p></div><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[3,7,14,21,35,60,90,120,150,180,240,365].map((days,index)=>{const earned=world.evidence.days.length>=days;const item=(["seed-apple","seed-pear","seed-spruce","seed-maple","seed-sakura","seed-palm"] as const)[index%6];return <article key={days} className="rounded-xl border border-[var(--surface-border)] p-3 text-center"><ItemArt item={item} className={`mx-auto h-16 w-20 ${earned?"":"opacity-30 grayscale"}`}/><p className="font-semibold">{days} study days</p><p className="mt-1 text-xs text-secondary">{earned?"Tree grown":`${days-world.evidence.days.length} days to go`}</p></article>;})}</div>
      <h3 className="mt-6 flex items-center gap-2 font-bold"><Gift className="size-5 text-accent" aria-hidden/> Milestone presents</h3><p className="mt-1 text-sm text-secondary">Extra collectibles appear automatically as you reach these milestones.</p><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">{gardenMilestoneGifts.map(grant=><article key={`${grant.days}:${grant.item}`} className="flex items-center gap-2 rounded-xl border border-[var(--surface-border)] p-2"><ItemArt item={grant.item} className={`size-12 shrink-0 ${world.evidence.days.length>=grant.days?"":"opacity-35 grayscale"}`}/><div className="min-w-0"><p className="text-xs font-bold">{grant.count} × {itemName(grant.item)}</p><p className="mt-1 text-xs text-secondary">{world.evidence.days.length>=grant.days?"Earned":`${grant.days} days`}</p></div></article>)}</div>
      <h3 className="mt-6 flex items-center gap-2 font-bold"><Flower2 className="size-5 text-accent" aria-hidden/> Your subject beds</h3><p className="mt-1 text-sm text-secondary">Every saved course has its own bed. Study days tagged to that course grow it; previously planted beds stay here too.</p><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(world.evidence.subjects).map(([key,bed],index)=>{const days=bed.days.length, item=(["seed-lavender","seed-sunflower","seed-alpine","seed-orchid","seed-daisy","seed-tulip","seed-rose","seed-bluebell","seed-moonflower"] as const)[index%9];return <article key={key} className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3"><div className={styles.bed}>{Array.from({length:4},(_,i)=><ItemArt key={i} item={item} className={`w-1/4 ${i<Math.min(4,Math.ceil(days/3))?"":"opacity-20 grayscale"}`}/>)}</div><h4 className="mt-2 break-words text-sm font-bold">{bed.name}</h4><p className="mt-1 text-xs text-secondary">{days} {days===1?"study day":"study days"} · {days===0?"Ready to plant":days<3?"First shoots":days<9?"Growing":"Full bloom"}</p>{key.startsWith("/")&&<Link className="hub-link mt-2 text-xs" href={key}>Open course<ChevronRight className="size-3" aria-hidden/></Link>}</article>;})}</div>{!Object.keys(world.evidence.subjects).length&&<p className="mt-3 rounded-xl border border-dashed border-[var(--surface-border)] p-4 text-sm text-secondary">Save a subject to My Desk or tag a focus session to one and its bed will appear here.</p>}</div>}
    <nav className="mt-4 flex flex-wrap gap-2 border-t border-[var(--surface-border)] pt-4" aria-label="More ways to grow your garden">
      <Link className="hub-soft" href="/hub?view=quests" scroll={false}>Quests &amp; collections<ChevronRight className="size-4" aria-hidden/></Link>
      <Link className="hub-soft" href="/hub?view=room" scroll={false}>My study room<ChevronRight className="size-4" aria-hidden/></Link>
      <Link className="hub-soft" href="/hub?view=companion" scroll={false}>Study companion<ChevronRight className="size-4" aria-hidden/></Link>
      <Link className="hub-soft" href="/hub?view=canopy" scroll={false}>Canopy gardens<ChevronRight className="size-4" aria-hidden/></Link>
    </nav>
    <p className="mt-4 text-xs text-secondary">Your layouts, collectibles and garden milestones are saved on this device for this profile. All rewards are cosmetic.</p>
  </section>;
}
