"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Lock, PawPrint, Sparkles, BookOpen, Heart, EyeOff, Image as LandscapeIcon, Hand, Coffee, BookOpenCheck, Shirt, Compass, Leaf } from "lucide-react";
import Link from "next/link";
import type { HubActivity } from "@/lib/hubActivity";
import { OpenTimerButton } from "@/components/studyTimer/OpenTimerButton";
import { adoptCompanion, chooseCompanionHabitat, companionAccessories, companionDiscoveries, companionHabitats, companionOutfit, companionProgress, companionSlots, companionSpecies, companionStudyEvidence, discoveryProgress, equipCompanion, growCompanion, unequipCompanion, type CompanionAccessory, type CompanionHabitat, type CompanionSlot, type CompanionSpecies, type CompanionState } from "@/lib/studyCompanion";
import { useStudyCompanion } from "./studyCompanionStorage";
import styles from "./StudyCompanion.module.css";
import { CompanionAdventures, CompanionDecor, DailyRhythm } from "./StudyRhythm";
import { useStudyRhythm } from "./studyRhythmStorage";
import type { RhythmState } from "@/lib/studyRhythm";
import { CompanionIllustration } from "./StudyCompanionIllustration";
export { CompanionIllustration } from "./StudyCompanionIllustration";

const slotLabels:Record<CompanionSlot,string> = {head:"Headwear",face:"Glasses & more",neck:"Neckwear",carry:"Little belongings"};
const panels = [{id:"home",name:"Home",Icon:PawPrint},{id:"friends",name:"Companions",Icon:Heart},{id:"adventure",name:"Trails & shop",Icon:Compass},{id:"rhythm",name:"Daily rhythm",Icon:Leaf},{id:"wardrobe",name:"Wardrobe",Icon:Shirt},{id:"habitat",name:"Habitats",Icon:LandscapeIcon},{id:"collection",name:"Discovery album",Icon:BookOpen}] as const;
type Panel=typeof panels[number]["id"];

function HabitatArt({habitat}:{habitat:CompanionHabitat}) {
  const data=companionHabitats.find(item=>item.id===habitat)??companionHabitats[0];
  const [sky,sun,hill,middle,ground,ink]=data.colors;
  const night=habitat==="moon"||habitat==="aurora";const shore=habitat==="shore";
  return <svg aria-hidden="true" viewBox="0 0 420 280" preserveAspectRatio="xMidYMid slice" className={styles.background} fill="none">
    <rect width="420" height="280" fill={sky}/><circle cx="335" cy="63" r="34" fill={sun}/>
    {night && <>{[ [39,35],[102,86],[152,19],[218,53],[283,22],[376,110],[196,105],[72,120] ].map(([x,y],i)=><g key={i} stroke={sun} strokeLinecap="round" opacity=".76"><path d={`M${x-3} ${y}h6m-3-3v6`}/></g>)}{habitat==="aurora"&&<path d="M-20 49Q132 128 245 17t185 32" stroke="#a9dfc6" strokeOpacity=".44" strokeWidth="24" strokeLinecap="round"/>}</>}
    {habitat==="snow"?<path d="M0 165 96 63l94 112 84-104 146 104v105H0Z" fill={hill}/>:<path d="M0 153Q105 104 190 148T420 137V280H0Z" fill={hill}/>}
    <path d="M0 191Q111 142 218 189T420 177V280H0Z" fill={middle}/>
    <path d="M0 240Q98 202 185 231t235-15v64H0Z" fill={ground}/>
    {shore?<path d="M0 215q50-13 108 0t108 0 108 0 96-5m-420-14q53-9 99 3" stroke="#e8f5ef" strokeLinecap="round" strokeOpacity=".65" strokeWidth="3"/>:<path d="M37 226q-5-16-21-26m21 26q6-17 17-17m313 24q7-18 17-22m-17 22q-2-13-11-18" stroke={ink} strokeWidth="2" strokeLinecap="round"/>}
    {habitat==="autumn"&&<g fill="#d18d5b"><path d="m23 88 10-11 4 15-14-4Zm42 34 13-18 4 19-17-1Zm303-28 10-12 3 14-13-2Z"/></g>}
    <g transform="translate(23 191)"><path d="M0 35V0m0 18q-16-9-17-15 15 0 17 15m0 2q11-13 18-9-3 12-18 9" stroke={ink} strokeWidth="2" strokeLinecap="round" fill={middle}/><circle cy="-1" r="5" fill="#e3aed0"/></g>
    <g transform="translate(398 209)"><path d="M0 32V0m0 16q-12-8-16-4 7 12 16 9" stroke={ink} strokeWidth="2" strokeLinecap="round" fill={middle}/><circle cy="-1" r="4" fill="#f1d7a2"/></g>
    {!night&&<path d="M57 71q9-9 17 0 8-8 17 0m220 22q8-8 15 0 8-8 15 0" stroke={ink} strokeOpacity=".5" strokeWidth="2" strokeLinecap="round"/>}
    <g transform="translate(294 224) rotate(-6)"><path d="M3 4h49v9H3Z" fill="#e9c9a2" stroke="#b99778"/><path d="M0 14h54v11H0Z" fill="#8c87ae"/><path d="M5 26h46v11H5Z" fill="#c99283"/><path d="M9 28h38v6H9" fill="#f7e7cf"/></g>
  </svg>;
}
function CompanionScene({ species, stage, outfit, habitat, reaction, decor }: { species: CompanionSpecies; stage:number; outfit:readonly CompanionAccessory[]; habitat:CompanionHabitat; reaction:number; decor:RhythmState["decor"] }) {
  const data=companionHabitats.find(item=>item.id===habitat)??companionHabitats[0];
  return <div className={styles.scene}>
    <HabitatArt habitat={habitat}/>
    <div className={styles.heroPet}><CompanionIllustration key={reaction} className={reaction?styles.greeting:undefined} species={species} stage={stage} outfit={outfit}/></div>
    <CompanionDecor decor={decor}/>
    <span className={styles.sceneCaption} style={{zIndex:3}}>{data.name}</span>
  </div>;
}
const messages = {
  hello:["A little wave right back!","A happy little hello from your desk.","A quiet moment together."],
  read:["Pick one page to read. A few lines count, too.","What’s a little thing you learned today?","Read a small section, then try to explain it without looking."],
  rest:["A little break is part of learning, too.","Stretch, get some water, or just take a breath.","Your desk will be right here whenever you’re ready."],
} as const;

type Store = ReturnType<typeof useStudyCompanion>;
function CompanionContent({ store, rows, now, compact }: { store: Store; rows: readonly HubActivity[]; now: number; compact?: boolean }) {
  const { state, update, owner } = store;
  const rhythm=useStudyRhythm(owner);
  const evidence = useMemo(() => companionStudyEvidence(rows,now),[rows,now]);
  const grown = useMemo(() => growCompanion(state,evidence.days,evidence.methods),[state,evidence]);
  const [choice,setChoice]=useState<CompanionSpecies>(state.species??"moss");
  const [name,setName]=useState(state.name);
  const [panel,setPanel]=useState<Panel>("home");
  const [slot,setSlot]=useState<CompanionSlot>("head");
  const [filter,setFilter]=useState<"all"|"found"|"missing">("all");
  const [notice,setNotice]=useState("");
  const [reaction,setReaction]=useState(0);
  const [speech,setSpeech]=useState("");
  useEffect(()=>{if(grown!==state)update(previous=>growCompanion(previous,evidence.days,evidence.methods));},[grown,state,evidence,update]);
  const progress=companionProgress(grown);
  const outfit=companionOutfit(grown);
  const selected=companionSpecies.find(s=>s.id===grown.species)??companionSpecies[0];
  const displayName=grown.name||selected.name;
  const nextDiscovery=companionDiscoveries.find(item=>!item.method && item.day>progress.days);
  const save=(operation:(previous:CompanionState)=>CompanionState,success:string)=>{
    const ok=update(previous=>operation(growCompanion(previous,evidence.days,evidence.methods)));
    setNotice(ok?success:"Your change could not be saved. Please check browser storage and try again.");
    return ok;
  };
  const greet=(action:keyof typeof messages)=>{setSpeech(messages[action][reaction%messages[action].length]);setReaction(reaction+1);};
  // Existing study history is recognised on adoption, but locked options can't be selected until then.
  const availableDays=grown.species?progress.days:evidence.days.length;
  const choose=()=>save(previous=>adoptCompanion(previous,choice,name,evidence.days,evidence.methods),grown.species?"Your companion has a new look.":"Welcome to your new home!");
  const speciesChoices= <div className={styles.options} aria-label="Companion choices">{companionSpecies.map(s=>{const locked=s.days>availableDays;return <button key={s.id} className={styles.speciesOption} disabled={locked} aria-pressed={choice===s.id&&!locked} type="button" onClick={()=>setChoice(s.id)}><CompanionIllustration className="mx-auto w-28" species={s.id} stage={2}/><strong>{s.name}</strong><span>{s.description}</span><span className={choice===s.id&&!locked?styles.selected:styles.label}>{locked?<><Lock size={13} aria-hidden="true"/>{s.days} study days</>:choice===s.id?<><Check size={14} aria-hidden="true"/> Selected</>:s.family}</span></button>;})}</div>;
  if(!owner)return <section className="hub-card p-4 text-sm text-secondary">Loading your companion…</section>;
  if(compact){
    if(grown.hidden)return null;
    return <section className="hub-card p-4 sm:p-5" aria-label="Study companion"><div className="flex items-center gap-3"><div className="min-w-0 flex-1"><p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-secondary"><PawPrint size={14} aria-hidden="true"/> Study companion</p><h2 className="mt-1 text-xl font-bold">{grown.species?displayName:"A little friend for your desk"}</h2><p className="mt-1 text-sm text-secondary">{grown.species?`${progress.stage.name} · ${progress.discoveries.length} discoveries` : "Optional, grows as you study. Never needs a streak."}</p></div><CompanionIllustration className="w-24 shrink-0" species={selected.id} stage={progress.stageIndex} outfit={outfit}/></div><Link className="hub-link mt-2" href="/hub?view=companion" scroll={false}>{grown.species?"Visit your companion":"Meet the companions"}<ArrowRight size={16} aria-hidden="true"/></Link></section>;
  }
  if(grown.hidden)return <section className="hub-card p-5 sm:p-7 text-center"><CompanionIllustration className="mx-auto w-36" species={selected.id} stage={progress.stageIndex} outfit={outfit}/><h2 className="text-xl font-bold">{grown.species?`${displayName} is taking a quiet break.`:"Companions are switched off."}</h2><p className="mx-auto mt-2 max-w-lg text-sm text-secondary">{grown.species?"Everything you've earned is still here. Stay tucked away for as long as you like.":"You can keep studying without a companion, or choose one whenever you like."}</p><button type="button" className="hub-primary mx-auto mt-4" onClick={()=>save(previous=>({...previous,hidden:false}),"Your companion is back.")}>{grown.species?"Show my companion":"Choose a companion"}</button><p role="status" className="mt-2 text-sm text-secondary">{notice}</p></section>;
  if(!grown.species)return <section className="hub-card p-4 sm:p-6"><header className="mb-4"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.12em] text-secondary"><PawPrint size={16} aria-hidden="true"/>Choose a friend</p><h2 className="mt-2 text-2xl font-bold">Make yourself at home</h2><p className="mt-1 text-sm text-secondary">A little study buddy who grows with your achievements, not your screen time. Take breaks whenever you need them.</p></header>{speciesChoices}<form className="mt-5 flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();choose();}}><label className="min-w-0 flex-1 text-sm font-semibold" htmlFor="companion-name">Give your friend a name (optional)<input id="companion-name" className={styles.input} value={name} maxLength={24} onChange={e=>setName(e.target.value)} placeholder={companionSpecies.find(s=>s.id===choice)?.name}/></label><button className="hub-primary min-h-11" type="submit">Welcome to my desk <Heart size={17} aria-hidden="true"/></button></form><p className="mt-3 text-xs text-secondary">No points are spent. You can change species, name or hide the feature later. Progress stays.</p><button type="button" className="hub-soft mt-3 flex min-h-11 items-center gap-2" onClick={()=>save(previous=>({...previous,hidden:true}),"Companions switched off.")}><EyeOff size={16} aria-hidden="true"/>Not for me</button><p role="status" className="mt-2 text-sm text-secondary">{notice}</p></section>;
  return <div className="min-w-0 space-y-4">
    <section className="hub-card grid min-w-0 gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]" aria-labelledby="companion-main">
      <CompanionScene species={selected.id} stage={progress.stageIndex} outfit={outfit} habitat={grown.habitat??"meadow"} reaction={reaction} decor={rhythm.state.decor}/>
      <div className="min-w-0 self-center"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-secondary"><PawPrint className="size-4" aria-hidden="true"/>Your study companion</p><h2 id="companion-main" className="mt-2 break-words text-3xl font-bold">{displayName}</h2><p className="mt-1 text-sm text-secondary">{selected.name} · {progress.stage.name}</p><div className={styles.progressLabel}><span>{progress.days} study {progress.days===1?"day":"days"} together</span><span>{progress.next?`${progress.next.days-progress.days} to ${progress.next.name.toLowerCase()}`:"Fully grown"}</span></div><progress className={styles.progress} value={progress.progress} max={1} aria-label={progress.next?`Progress towards ${progress.next.name}`:"Fully grown"}/><p className="mt-3 text-sm leading-relaxed text-secondary">{nextDiscovery?`Next: ${nextDiscovery.name} in ${nextDiscovery.day-progress.days} study ${nextDiscovery.day-progress.days===1?"day":"days"}. `:"All study-day treasures found! "}Rest days never undo progress.</p><div className="mt-4 flex flex-wrap items-center gap-2"><OpenTimerButton className="hub-primary">Study together <ArrowRight size={17} aria-hidden="true"/></OpenTimerButton><button type="button" className="hub-soft min-h-11" onClick={()=>setPanel("wardrobe")}>Customise</button></div></div>
    </section>
    <nav className={styles.panelNav} aria-label="Companion collections">{panels.map(({id,name,Icon})=><button type="button" className={styles.panelButton} key={id} aria-pressed={panel===id} onClick={()=>{if(id==="friends"){setChoice(selected.id);setName(grown.name);}setPanel(id);}}><Icon size={18} aria-hidden="true"/>{name}</button>)}</nav>
    <p className="rounded-xl border border-[var(--surface-border)] px-3 py-2 text-sm text-secondary" role="status">{notice||"Every unlocked companion, accessory and discovery stays in your collection."}</p>
    {panel==="adventure"&&<CompanionAdventures owner={owner} now={now} name={displayName}/>}
    {panel==="rhythm"&&<DailyRhythm owner={owner} rows={rows} now={now}/>}
    {panel==="home"&&<>
      <section className="hub-card p-4 sm:p-6"><h3 className="text-lg font-bold">A small moment together</h3><p className="mt-1 text-sm text-secondary">Just for fun. These never earn points or affect growth.</p><div className={styles.interactions}><button className="hub-soft min-h-11" type="button" onClick={()=>greet("hello")}><Hand size={18} aria-hidden="true"/> Say hello</button><button className="hub-soft min-h-11" type="button" onClick={()=>greet("read")}><BookOpenCheck size={18} aria-hidden="true"/> Read together</button><button className="hub-soft min-h-11" type="button" onClick={()=>greet("rest")}><Coffee size={18} aria-hidden="true"/> Take a little break</button></div><p className={styles.speech} role="status">{speech||"A little friend beside you, whenever you want one."}</p></section>
      <section className="hub-card p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold flex items-center gap-2"><Compass size={18} className="text-emerald-500"/> Little adventures</h3><p className="mt-1 text-sm text-secondary">Visit a peaceful trail, collect postcards and decorate your companion’s home with earned leaf coins.</p></div><button type="button" className="hub-soft min-h-11" onClick={()=>setPanel("adventure")}>Explore trails & shop <ArrowRight size={16}/></button></div></section>
      <section className="hub-card p-4 sm:p-6"><h3 className="text-lg font-bold">Your collection shelf</h3><p className="mt-1 text-sm text-secondary">A few milestones at a time. A little shop also offers decorative objects using earned leaf coins, never real money.</p><div className={styles.overviewGrid}>{[{title:"Companions",count:progress.species.length,total:companionSpecies.length,panel:"friends",icon:"🐾"},{title:"Wardrobe",count:progress.accessories.length-1,total:companionAccessories.length-1,panel:"wardrobe",icon:"🧣"},{title:"Habitats",count:progress.habitats.length,total:companionHabitats.length,panel:"habitat",icon:"🌿"},{title:"Discoveries",count:progress.discoveries.length,total:companionDiscoveries.length,panel:"collection",icon:"✨"}].map(item=><button key={item.panel} type="button" className={styles.overviewTile} onClick={()=>{setChoice(selected.id);setName(grown.name);setPanel(item.panel as Panel);}}><span aria-hidden="true">{item.icon}</span><strong>{item.title}</strong><span className="text-xs text-secondary">{item.count} / {item.total}</span><progress value={item.count} max={item.total} aria-label={`${item.title}: ${item.count} of ${item.total}`}/></button>)}</div></section>
      <section className="hub-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">Your companion, your choice</h3><p className="mt-1 text-sm text-secondary">Private to this profile on this browser. No penalties.</p></div><button type="button" className="hub-soft flex min-h-11 items-center gap-2" onClick={()=>save(previous=>({...previous,hidden:true}),"Companion hidden. Your growth is safe.")}><EyeOff size={17} aria-hidden="true"/>Hide companion</button></section>
    </>}
    {panel==="friends"&&<section className="hub-card p-4 sm:p-6"><h3 className="text-lg font-bold">The companion collection</h3><p className="mb-4 mt-1 text-sm text-secondary">{progress.species.length} of {companionSpecies.length} friends unlocked. Changing friends preserves discoveries and growth.</p>{speciesChoices}<form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();choose();}}><label className="min-w-0 flex-1 font-semibold text-sm" htmlFor="companion-edit-name">Name<input id="companion-edit-name" className={styles.input} value={name} maxLength={24} onChange={e=>setName(e.target.value)}/></label><button type="submit" className="hub-primary min-h-11">Save look</button></form></section>}
    {panel==="wardrobe"&&<section className="hub-card p-4 sm:p-6" aria-labelledby="companion-wardrobe"><h3 id="companion-wardrobe" className="flex items-center gap-2 text-lg font-bold"><Sparkles size={18} className="text-accent" aria-hidden="true"/>Wardrobe</h3><p className="mt-1 text-sm text-secondary">Mix and match up to four accessories, one in each slot. Everything unlocked stays yours.</p><div className={styles.slotNav}>{companionSlots.map(id=><button type="button" key={id} className="hub-soft min-h-11" aria-pressed={slot===id} onClick={()=>setSlot(id)}>{slotLabels[id]}</button>)}</div><div className={styles.accessories}>{companionAccessories.filter(item=>item.id!=="none"&&item.slot===slot).map(item=>{const locked=progress.days<item.days;const worn=outfit.includes(item.id);return <button key={item.id} type="button" className={styles.accessory} disabled={locked} aria-pressed={worn} onClick={()=>save(previous=>worn?unequipCompanion(previous,slot):equipCompanion(previous,item.id),worn?`${item.name} removed.`:`${item.name} selected.`)}><CompanionIllustration className="mx-auto w-24" species={selected.id} stage={2} accessory={item.id}/><strong>{item.name}</strong><span>{locked?<><Lock size={13} aria-hidden="true"/>{item.days} study days</>:worn?<><Check size={13} aria-hidden="true"/>Wearing</>:"Unlocked"}</span></button>;})}</div><div className="mt-4 flex flex-wrap gap-2"><button type="button" className="hub-soft min-h-11" onClick={()=>save(previous=>unequipCompanion(previous,slot),`${slotLabels[slot]} cleared.`)}>Remove {slotLabels[slot].toLowerCase()}</button><button type="button" className="hub-soft min-h-11" onClick={()=>save(previous=>equipCompanion(previous,"none"),"Natural look selected.")}>Clear outfit</button></div></section>}
    {panel==="habitat"&&<section className="hub-card p-4 sm:p-6"><h3 className="text-lg font-bold">Little places to call home</h3><p className="mt-1 text-sm text-secondary">Choose a peaceful scene for your study companion. No purchase required.</p><div className={styles.habitats}>{companionHabitats.map(item=>{const locked=item.days>progress.days,active=(grown.habitat??"meadow")===item.id;return <button type="button" key={item.id} disabled={locked} aria-pressed={active} className={styles.habitatCard} onClick={()=>save(previous=>chooseCompanionHabitat(previous,item.id),`${item.name} selected.`)}><div className={styles.miniHabitat}><HabitatArt habitat={item.id}/></div><strong>{item.name}</strong><span>{item.description}</span><span className={styles.label}>{locked?<><Lock size={13} aria-hidden="true"/>{item.days} study days</>:active?<><Check size={13} aria-hidden="true"/>Active scene</>:"Unlocked"}</span></button>;})}</div></section>}
    {panel==="collection"&&<section className="hub-card p-4 sm:p-6" aria-labelledby="companion-album"><div className="flex flex-wrap items-center justify-between gap-2"><h3 id="companion-album" className="flex items-center gap-2 text-lg font-bold"><BookOpen size={18} className="text-accent" aria-hidden="true"/>Discovery album</h3><span className="text-xs font-semibold text-secondary">{progress.discoveries.length} / {companionDiscoveries.length} found · {progress.sets.filter(set=>set.found===set.items.length).length} / {progress.sets.length} sets complete</span></div><p className="mt-1 text-sm text-secondary">Collections are earned by separate study days and genuine practice, never by a random roll or hours spent.</p><div className={styles.slotNav} aria-label="Filter discoveries">{(["all","found","missing"] as const).map(value=><button key={value} type="button" className="hub-soft min-h-11 capitalize" aria-pressed={filter===value} onClick={()=>setFilter(value)}>{value}</button>)}</div><div className="mt-4 space-y-5">{progress.sets.map(set=>{const items=set.items.filter(item=>filter==="all"||discoveryProgress(grown,item).unlocked===(filter==="found"));return <section key={set.id} className={styles.set}><header className="flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-bold">{set.icon} {set.name}</h4><p className="text-xs text-secondary">{set.description}</p></div><span className={styles.label}>{set.found===set.items.length?<><Check size={14} aria-hidden="true"/>Set complete</>:`${set.found}/${set.items.length}`}</span></header>{items.length?<div className={styles.album}>{items.map(item=>{const earned=discoveryProgress(grown,item);return <article key={item.id} className={`${styles.discovery} ${!earned.unlocked?styles.locked:""}`}><span aria-hidden="true" className={styles.discoveryIcon}>{earned.unlocked?item.icon:"✧"}</span><strong>{item.name}</strong><p>{earned.unlocked?item.text:earned.label}</p>{!earned.unlocked&&<progress value={earned.current} max={earned.target} aria-label={`${earned.current} of ${earned.target} days`}/>}</article>;})}</div>:<p className="mt-3 text-xs text-secondary">No {filter==="found"?"found":"missing"} items here.</p>}</section>;})}</div></section>}
    <Link className="hub-link" href="/hub?view=quests" scroll={false}>Visit quests & collections <ArrowRight size={16} aria-hidden="true"/></Link>
  </div>;
}

/** Supply only owner-scoped activity rows. Existing activity drives growth, not timers on this page. */
export function StudyCompanion({rows,now,compact=false}:{rows:readonly HubActivity[];now:number;compact?:boolean}){
  const store=useStudyCompanion();return <CompanionContent key={store.owner??"loading"} store={store} rows={rows} now={now} compact={compact}/>;
}
