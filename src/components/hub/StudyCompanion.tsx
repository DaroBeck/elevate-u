"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ArrowRight, Check, Lock, PawPrint, Sparkles, BookOpen, Heart, EyeOff } from "lucide-react";
import Link from "next/link";
import type { HubActivity } from "@/lib/hubActivity";
import { OpenTimerButton } from "@/components/studyTimer/OpenTimerButton";
import { adoptCompanion, cleanCompanionName, companionAccessories, companionDiscoveries, companionProgress, companionSpecies, companionStudyDays, equipCompanion, growCompanion, type CompanionAccessory, type CompanionSpecies, type CompanionState } from "@/lib/studyCompanion";
import { useStudyCompanion } from "./studyCompanionStorage";
import styles from "./StudyCompanion.module.css";

/** Original illustrations. All companions are calm, no expressions that shame a student for resting. */
export function CompanionIllustration({ species, stage = 0, accessory = "none", className }: { species: CompanionSpecies; stage?: number; accessory?: CompanionAccessory; className?: string }) {
  const data = companionSpecies.find(s => s.id === species) ?? companionSpecies[0];
  const id = useId();
  const isFox = species === "ember", isHare = species === "cloud";
  const scale = [0.78, 0.9, 1, 1.08, 1.13][Math.max(0, Math.min(4, stage))];
  return <svg viewBox="0 0 240 220" className={className} aria-hidden="true" fill="none">
    <defs>
      <linearGradient id={`${id}-fur`} x1="69" y1="62" x2="159" y2="180" gradientUnits="userSpaceOnUse"><stop stopColor={data.light} /><stop offset=".78" stopColor={data.body} /></linearGradient>
      <linearGradient id={`${id}-tail`} x1="149" y1="128" x2="208" y2="174" gradientUnits="userSpaceOnUse"><stop stopColor={data.body} /><stop offset="1" stopColor={data.dark} /></linearGradient>
    </defs>
    <ellipse cx="123" cy="191" rx="76" ry="10" fill="#496c56" opacity=".16"/>
    <g transform={`translate(120,187) scale(${scale}) translate(-120,-187)`}>
      {/* Tail peeks out behind the body. */}
      {isFox ? <path d="M163 153C190 126 202 123 216 145c-8 35-34 48-62 30Z" fill={`url(#${id}-tail)`} stroke={data.dark} strokeWidth="2.5" strokeLinejoin="round"/> : isHare ? <circle cx="171" cy="168" r="18" fill={data.light} stroke={data.dark} strokeWidth="2"/> : <path d="M159 165q6-36 31-35 13 15-8 38l-19 7Z" fill={data.dark} stroke={data.dark} strokeWidth="2"/>}
      {isFox && <path d="M197 134q13-2 19 11-4 15-12 24-9-7-14-21Z" fill={data.light}/>}
      <ellipse cx="121" cy="149" rx="56" ry="43" fill={`url(#${id}-fur)`} stroke={data.dark} strokeWidth="2.5"/>
      <ellipse cx="122" cy="161" rx="30" ry="24" fill={data.light} opacity=".7" />
      {/* Ear shapes distinguish the characters. */}
      {isHare ? <>
        <path d="M79 77Q47 16 65 9Q90 2 109 67" fill={data.body} stroke={data.dark} strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M137 65Q145 3 165 8q19 8-3 66" fill={data.body} stroke={data.dark} strokeWidth="2.5"/>
        <path d="M80 53Q59 21 68 19q11-1 24 37M149 52q7-36 14-35 8 3-4 37" fill={data.cheeks} opacity=".8"/>
      </> : isFox ? <>
        <path d="M68 88Q48 32 53 29q24 1 51 32M141 60q34-33 49-30 7 4-16 57" fill={data.body} stroke={data.dark} strokeWidth="2.5" strokeLinejoin="round"/>
        <path d="M66 44q2 18 8 32l19-13ZM180 44q-5 21-12 32l-18-12Z" fill={data.light}/>
      </> : <>
        <path d="M92 62Q65 53 66 27q28-5 41 30M139 61q22-40 42-31 4 27-29 41" fill={data.body} stroke={data.dark} strokeWidth="2.5" strokeLinejoin="round"/>
        <path d="M74 38q11 13 24 20M168 40q-8 13-20 21" stroke={data.light} strokeWidth="3" strokeLinecap="round"/>
      </>}
      <path d="M52 104C52 65 86 51 122 51s68 21 68 54c0 27-27 47-67 47-41 0-71-19-71-48Z" fill={`url(#${id}-fur)`} stroke={data.dark} strokeWidth="2.5" />
      {isFox && <path d="M62 111q24-13 47 6l13 10 14-11q24-18 45-5c-7 24-31 36-58 36-30 0-53-12-61-36Z" fill={data.light}/>}
      {!isFox && <path d="M98 71q13-10 35-4" stroke="#fff" strokeOpacity=".45" strokeWidth="4" strokeLinecap="round"/>}
      <ellipse cx="81" cy="113" rx="10" ry="5" fill={data.cheeks} opacity=".9"/>
      <ellipse cx="163" cy="113" rx="10" ry="5" fill={data.cheeks} opacity=".9"/>
      <g fill="#35404c"><ellipse cx="96" cy="98" rx="5" ry="7"/><ellipse cx="149" cy="98" rx="5" ry="7"/></g>
      <g fill="white"><circle cx="97.5" cy="95.7" r="1.8"/><circle cx="150.5" cy="95.7" r="1.8"/></g>
      <path d="M118 108q4-3 8 0l-4 4Z" fill="#35404c"/><path d="M122 111q-1 7-7 6m7-6q1 7 7 6" stroke="#35404c" strokeLinecap="round" strokeWidth="1.6"/>
      <ellipse cx="85" cy="180" rx="20" ry="11" fill={data.body} stroke={data.dark} strokeWidth="2"/>
      <ellipse cx="158" cy="180" rx="20" ry="11" fill={data.body} stroke={data.dark} strokeWidth="2"/>
      <path d="M74 181h8m69 0h7" stroke={data.dark} strokeWidth="1.5" strokeLinecap="round" opacity=".5"/>
      <path d="M75 145q-11 8-6 22M168 145q12 8 6 22" stroke={data.dark} strokeWidth="2.3" strokeLinecap="round"/>
      {accessory === "scarf" && <g><path d="M72 136q44 18 97 0l-5 12q-37 18-88 1Z" fill="#d47d79" stroke="#ad565f" strokeWidth="1.8"/><path d="M147 150l16 32 8-4-16-32" fill="#d47d79" stroke="#ad565f" strokeWidth="1.5"/><path d="M159 176l8-4" stroke="#f4bfad" strokeWidth="2"/></g>}
      {accessory === "glasses" && <g stroke="#59617b" strokeWidth="2.6"><circle cx="96" cy="99" r="15" fill="#fff" fillOpacity=".13"/><circle cx="149" cy="99" r="15" fill="#fff" fillOpacity=".13"/><path d="M111 100q11-6 23 0M81 97l-16-5m99 5 16-5"/></g>}
      {accessory === "satchel" && <g><path d="M84 139l55 38" stroke="#96623f" strokeWidth="8" strokeLinecap="round"/><rect x="125" y="159" width="31" height="24" rx="7" fill="#ae784f" stroke="#79553e" strokeWidth="1.5"/><path d="M127 164q13 8 27 0" stroke="#e4ae76" strokeWidth="2"/><circle cx="141" cy="170" r="2.5" fill="#f5d491"/></g>}
      {accessory === "crown" && <g><path d="M85 61q39-13 75 1" stroke="#4c9274" strokeWidth="3.5" strokeLinecap="round"/>{[91,108,127,145].map((x,i)=><g key={x} transform={`translate(${x},${i%2?54:58})`}><path d="M0 4q-9 2-9-5 5-3 9 1 4-8 10-3 0 7-10 7Z" fill="#f6b5c9"/><circle cx="0" cy="0" r="3" fill="#ffe2a3"/></g>)}</g>}
      {accessory === "star" && <g><path d="M76 141q44 36 91 0" stroke="#8d6aa2" strokeWidth="2"/><path d="m122 153 4 8 9 1-6 7 2 9-9-5-8 5 1-9-6-7 9-1Z" fill="#f3cc79" stroke="#b58a42" strokeWidth="1.4" strokeLinejoin="round"/></g>}
    </g>
    <path d="m36 91 3 8 8 3-8 3-3 8-3-8-8-3 8-3Zm166-38 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#e7be7b" opacity=".85"/>
  </svg>;
}

function CompanionScene({ species, stage, accessory }: { species: CompanionSpecies; stage: number; accessory: CompanionAccessory }) {
  return <div className={styles.scene}>
    <svg aria-hidden="true" viewBox="0 0 420 280" preserveAspectRatio="xMidYMid slice" className={styles.background} fill="none">
      <rect width="420" height="280" fill="#dce9df"/><circle cx="335" cy="63" r="34" fill="#f8ecd1"/>
      <path d="M0 153Q105 104 190 148T420 137V280H0Z" fill="#bfdaca"/>
      <path d="M0 191Q111 142 218 189T420 177V280H0Z" fill="#a7cdb6"/>
      <path d="M0 240Q98 202 185 231t235-15v64H0Z" fill="#91b8a5"/>
      <path d="M37 226q-5-16-21-26m21 26q6-17 17-17m313 24q7-18 17-22m-17 22q-2-13-11-18" stroke="#548870" strokeWidth="2" strokeLinecap="round"/>
      <g transform="translate(23 191)"><path d="M0 35V0m0 18q-16-9-17-15 15 0 17 15m0 2q11-13 18-9-3 12-18 9" stroke="#668f77" strokeWidth="2" strokeLinecap="round" fill="#8bb8a2"/><circle cy="-1" r="5" fill="#e3aed0"/></g>
      <g transform="translate(398 209)"><path d="M0 32V0m0 16q-12-8-16-4 7 12 16 9" stroke="#668f77" strokeWidth="2" strokeLinecap="round" fill="#8bb8a2"/><circle cy="-1" r="4" fill="#f1d7a2"/></g>
      <path d="M57 71q9-9 17 0 8-8 17 0m220 22q8-8 15 0 8-8 15 0" stroke="#809e94" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round"/>
      <g transform="translate(294 224) rotate(-6)"><path d="M3 4h49v9H3Z" fill="#e9c9a2" stroke="#b99778"/><path d="M0 14h54v11H0Z" fill="#8c87ae"/><path d="M5 26h46v11H5Z" fill="#c99283"/><path d="M9 28h38v6H9" fill="#f7e7cf"/></g>
    </svg>
    <CompanionIllustration className={styles.heroPet} species={species} stage={stage} accessory={accessory} />
    <span className={styles.sceneCaption}>A little corner of your study world</span>
  </div>;
}

type Store = ReturnType<typeof useStudyCompanion>;
function CompanionContent({ store, rows, now, compact }: { store: Store; rows: readonly HubActivity[]; now: number; compact?: boolean }) {
  const { state, update, owner } = store;
  const days = useMemo(() => companionStudyDays(rows, now), [rows, now]);
  const grown = useMemo(() => growCompanion(state, days), [state, days]);
  const [choice, setChoice] = useState<CompanionSpecies>(state.species ?? "moss");
  const [name, setName] = useState(state.name);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (grown !== state) update(previous => growCompanion(previous, days));
  }, [grown, state, days, update]);
  const progress = companionProgress(grown);
  const selected = companionSpecies.find(s => s.id === grown.species) ?? companionSpecies[0];
  const displayName = grown.name || selected.name;
  const nextDiscovery = companionDiscoveries.find(item => item.day > progress.days);
  const save = (operation: (previous: CompanionState) => CompanionState, success: string) => {
    const ok = update(previous => operation(growCompanion(previous, days)));
    setNotice(ok ? success : "Your change could not be saved. Please check browser storage and try again.");
    return ok;
  };
  if (!owner) return <section className="hub-card p-4 text-sm text-secondary">Loading your companion…</section>;
  if (compact) {
    if (grown.hidden) return null;
    return <section className="hub-card p-4 sm:p-5" aria-label="Study companion">
      <div className="flex items-center gap-3"><div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-secondary"><PawPrint size={14} aria-hidden="true"/> Study companion</p>
        <h2 className="mt-1 text-xl font-bold">{grown.species ? displayName : "A little friend for your desk"}</h2>
        <p className="mt-1 text-sm text-secondary">{grown.species ? `${progress.stage.name} · ${progress.days} study ${progress.days === 1 ? "day" : "days"}` : "Optional, grows as you study. Never needs a streak."}</p>
      </div><CompanionIllustration className="w-24 shrink-0" species={selected.id} stage={progress.stageIndex} accessory={grown.accessory}/></div>
      <Link className="hub-link mt-2" href="/hub?view=companion" scroll={false}>{grown.species ? "Visit your companion" : "Meet the companions"}<ArrowRight size={16} aria-hidden="true" /></Link>
    </section>;
  }
  if (grown.hidden) return <section className="hub-card p-5 sm:p-7 text-center">
    <CompanionIllustration className="mx-auto w-36" species={selected.id} stage={progress.stageIndex} accessory={grown.accessory}/>
    <h2 className="text-xl font-bold">{grown.species ? `${displayName} is taking a quiet break.` : "Companions are switched off."}</h2><p className="mx-auto mt-2 max-w-lg text-sm text-secondary">{grown.species ? "Everything you’ve earned is still here. Your companion can stay tucked away for as long as you like." : "You can keep studying without a companion, or choose one whenever you like."}</p>
    <button type="button" className="hub-primary mx-auto mt-4" onClick={() => save(previous => ({ ...previous, hidden: false }), "Your companion is back.")}>{grown.species ? "Show my companion" : "Choose a companion"}</button>
    <p role="status" className="mt-2 text-sm text-secondary">{notice}</p>
  </section>;
  return <div className="min-w-0 space-y-4">
    {!grown.species ? <section className="hub-card p-4 sm:p-6">
      <header className="mb-4"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.12em] text-secondary"><PawPrint size={16} aria-hidden="true"/> Choose a friend</p><h2 className="mt-2 text-2xl font-bold">Make yourself at home</h2><p className="mt-1 text-sm text-secondary">A little study buddy who grows with your achievements, not your screen time. Take breaks whenever you need them.</p></header>
      <div className={styles.options} aria-label="Companion choices">{companionSpecies.map(s => <button key={s.id} className={styles.speciesOption} aria-pressed={choice===s.id} type="button" onClick={()=>setChoice(s.id)}><CompanionIllustration className="mx-auto w-32" species={s.id}/><strong>{s.name}</strong><span>{s.description}</span>{choice===s.id && <span className={styles.selected}><Check size={14} aria-hidden="true"/> Selected</span>}</button>)}</div>
      <form className="mt-5 flex flex-wrap items-end gap-3" onSubmit={event=>{event.preventDefault(); if(save(previous => adoptCompanion(previous,choice,name,days),"Welcome to your new home!")) setEditing(false);}}>
        <label className="min-w-0 flex-1 text-sm font-semibold" htmlFor="companion-name">Give your friend a name (optional)<input id="companion-name" className={styles.input} value={name} maxLength={24} onChange={e=>setName(e.target.value)} placeholder={companionSpecies.find(s=>s.id===choice)?.name}/></label>
        <button className="hub-primary min-h-11" type="submit">Welcome to my desk <Heart size={17} aria-hidden="true"/></button>
      </form><p className="mt-3 text-xs text-secondary">No points are spent. You can change species, name or hide this feature later. Progress stays.</p><button type="button" className="hub-soft mt-3 flex min-h-11 items-center gap-2" onClick={()=>save(previous=>({...previous,hidden:true}),"Companions switched off.")}><EyeOff size={16} aria-hidden="true"/> Not for me</button>
    </section> : <>
      <section className="hub-card grid min-w-0 gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]" aria-labelledby="companion-main">
        <CompanionScene species={selected.id} stage={progress.stageIndex} accessory={grown.accessory}/>
        <div className="min-w-0 self-center">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-secondary"><PawPrint className="size-4" aria-hidden="true"/>Your study companion</p>
          <h2 id="companion-main" className="mt-2 break-words text-3xl font-bold">{displayName}</h2>
          <p className="mt-1 text-sm text-secondary">{selected.name} · {progress.stage.name}</p>
          <div className={styles.progressLabel}><span>{progress.days} study {progress.days===1?"day":"days"} together</span><span>{progress.next ? `${progress.next.days-progress.days} to ${progress.next.name.toLowerCase()}` : "Fully grown"}</span></div>
          <progress className={styles.progress} value={progress.progress} max={1} aria-label={progress.next ? `Progress towards ${progress.next.name}` : "Fully grown"}/>
          <p className="mt-3 text-sm leading-relaxed text-secondary">{nextDiscovery ? `Another little discovery awaits after ${nextDiscovery.day-progress.days} more study ${nextDiscovery.day-progress.days===1?"day":"days"}. ` : "You've completed the discovery album! "}Rest days are always welcome and never undo what you’ve earned.</p>
          <div className="mt-4 flex flex-wrap items-center gap-2"><OpenTimerButton className="hub-primary">Study together <ArrowRight size={17} aria-hidden="true"/></OpenTimerButton><button type="button" className="hub-soft min-h-11" onClick={()=>{setChoice(selected.id);setName(grown.name);setEditing(!editing);}} aria-expanded={editing}>Customise</button></div>
        </div>
      </section>
      {editing && <section className="hub-card p-4 sm:p-6" aria-label="Customise your companion">
        <h3 className="font-bold">Choose your look</h3><p className="mt-1 text-sm text-secondary">All your growth and discoveries stay, whichever friend you choose.</p>
        <div className={`${styles.options} mt-4`}>{companionSpecies.map(s=><button key={s.id} className={styles.speciesOption} type="button" aria-pressed={choice===s.id} onClick={()=>setChoice(s.id)}><CompanionIllustration className="mx-auto w-24" species={s.id}/><strong>{s.name}</strong></button>)}</div>
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={event=>{event.preventDefault();if(save(previous=>({...previous,species:choice,name:cleanCompanionName(name)}),"Your companion has a new look."))setEditing(false);}}><label className="min-w-0 flex-1 font-semibold text-sm" htmlFor="companion-edit-name">Name<input id="companion-edit-name" className={styles.input} value={name} maxLength={24} onChange={e=>setName(e.target.value)}/></label><button type="submit" className="hub-primary min-h-11">Save look</button><button type="button" className="hub-soft min-h-11" onClick={()=>setEditing(false)}>Cancel</button></form>
      </section>}
      <section className="hub-card p-4 sm:p-6" aria-labelledby="companion-wardrobe"><h3 id="companion-wardrobe" className="flex items-center gap-2 font-bold"><Sparkles size={18} className="text-accent" aria-hidden="true"/> Wardrobe</h3><p className="mt-1 text-sm text-secondary">Equip any accessory you’ve unlocked, or keep things simple.</p><div className={styles.accessories}>{companionAccessories.map(item=>{const locked=progress.days<item.days;return <button key={item.id} type="button" className={styles.accessory} disabled={locked} aria-pressed={grown.accessory===item.id} onClick={()=>save(previous=>equipCompanion(previous,item.id),`${item.name} selected.`)}><CompanionIllustration className="mx-auto w-24" species={selected.id} stage={2} accessory={item.id}/><strong>{item.name}</strong><span>{locked?<><Lock size={13} aria-hidden="true"/>{item.days} study days</>:grown.accessory===item.id?<><Check size={13} aria-hidden="true"/> Wearing</>:"Unlocked"}</span></button>;})}</div></section>
      <section className="hub-card p-4 sm:p-6" aria-labelledby="companion-album"><div className="flex flex-wrap items-center justify-between gap-2"><h3 id="companion-album" className="flex items-center gap-2 font-bold"><BookOpen size={18} className="text-accent" aria-hidden="true"/> Discovery album</h3><span className="text-xs font-semibold text-secondary">{progress.discoveries.length} of {companionDiscoveries.length} found</span></div><div className={styles.album}>{companionDiscoveries.map(item=>{const locked=progress.days<item.day;return <article key={item.id} className={`${styles.discovery} ${locked?styles.locked:""}`}><span aria-hidden="true" className={styles.discoveryIcon}>{locked?"✧":item.icon}</span><strong>{item.name}</strong><p>{locked?`Find at ${item.day} study days`:item.text}</p></article>;})}</div></section>
      <section className="hub-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">Your companion, your choice</h3><p className="mt-1 text-sm text-secondary">Private to this profile on this browser. No leaderboards or penalties.</p></div><button type="button" className="hub-soft flex min-h-11 items-center gap-2" onClick={()=>save(previous=>({...previous,hidden:true}),"Companion hidden. Your growth is safe.")}><EyeOff size={17} aria-hidden="true"/> Hide companion</button></section>
    </>}
    <p className="text-sm text-secondary" role="status">{notice}</p>
  </div>;
}

/** Supply only owner-scoped activity rows. Existing activity drives growth, not timers on this page. */
export function StudyCompanion({ rows, now, compact = false }: { rows: readonly HubActivity[]; now: number; compact?: boolean }) {
  const store = useStudyCompanion();
  return <CompanionContent key={store.owner ?? "loading"} store={store} rows={rows} now={now} compact={compact}/>;
}
