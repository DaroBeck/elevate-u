"use client";

import Link from "next/link";
import {useMemo,useState,type FormEvent} from "react";
import {ArrowRight,Archive,BookOpen,CalendarDays,Check,ChevronLeft,ChevronRight,Clock,Compass,Feather,Heart,Leaf,Lock,Plus,ShoppingBasket,Sprout,Star,Undo2} from "lucide-react";
import {dayKey,type HubActivity} from "@/lib/hubActivity";
import {addHabit,archiveHabit,buyRhythmDecor,checkInRhythm,coinBalance,editHabit,equipRhythmDecor,habitDue,habitWeekProgress,readinessOptions,rhythmEvidence,rhythmShop,rhythmWeek,takeAdventure,toggleHabitCheck,toggleRhythmRest,trails,adventureTickets,accrueRhythm,type RhythmDraft,type RhythmHabit,type RhythmState,type ShopId,type TrailId} from "@/lib/studyRhythm";
import {saveJournalEntry} from "@/lib/studyJournal";
import {updateStudyJournal} from "@/lib/studyJournalStorage";
import {useStudyRhythm} from "./studyRhythmStorage";
const styles={
  rhythmHero:"bg-[radial-gradient(ellipse_at_100%_0%,color-mix(in_srgb,#9ac19f_24%,transparent),transparent_65%)]",
  heroGlyph:"grid place-items-center rounded-2xl size-14 sm:size-[4.5rem] text-3xl sm:text-[2.5rem] bg-emerald-500/15",
  pacePrompt:"mt-3 rounded-xl border border-[var(--surface-border)] bg-emerald-500/10 p-3 text-sm",
  readiness:"min-w-0 flex flex-wrap justify-center items-center gap-3 rounded-xl border border-[var(--surface-border)] p-3 min-h-16 text-center bg-[var(--surface)] hover:bg-emerald-500/10 focus-visible:outline-2 focus-visible:outline-[var(--accent)]",
  preset:"min-w-0 flex items-center gap-3 rounded-xl border border-[var(--surface-border)] p-3 text-left bg-[var(--surface)] hover:bg-emerald-500/10 focus-visible:outline-2 focus-visible:outline-[var(--accent)]",
  routeCard:"min-w-0 grid sm:flex items-center gap-2 sm:gap-3 rounded-xl border border-[var(--surface-border)] p-2 sm:p-3 text-left bg-[var(--surface)] hover:bg-emerald-500/10 focus-visible:outline-2 focus-visible:outline-[var(--accent)]",
  active:"ring-1 ring-[var(--color-accent)] border-[var(--accent)] bg-emerald-500/10",
  checkedIcon:"grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500/20",
  goalIcon:"grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--hub-soft-surface)]",
  calendar:"w-full min-w-[32rem] table-fixed border-separate border-spacing-1 text-xs [&_th:first-child]:w-44 [&_th:first-child]:text-left [&_th]:rounded-lg [&_td]:rounded-lg [&_th]:border [&_td]:border [&_th]:border-[var(--surface-border)] [&_td]:border-[var(--surface-border)] [&_th]:px-1 [&_td]:px-1 [&_th]:py-2 [&_td]:py-2 [&_th]:bg-[var(--surface)] [&_td]:bg-[var(--surface)] [&_th]:text-center [&_td]:text-center [&_small]:block [&_small]:font-normal",
  historyDone:"grid place-items-center rounded-md min-h-7 bg-emerald-500/20",
  historyEmpty:"grid place-items-center rounded-md min-h-7 text-secondary",
  wallet:"grid justify-items-center content-center gap-1 min-w-24 min-h-[4.5rem] sm:min-w-28 sm:min-h-24 rounded-2xl border border-[var(--surface-border)] bg-emerald-500/15 p-3",
  shopIcon:"grid place-items-center size-14 rounded-2xl bg-emerald-500/15 text-3xl",
  postcard:"flex items-start sm:items-center gap-4 bg-amber-500/10",
  decorArt:"absolute inset-0 w-full h-full pointer-events-none z-[2]",
} as const;

const card="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-strong)]";
const field="mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2 text-sm";
const soft="hub-soft min-h-11 justify-center";
const initial:RhythmDraft={label:"",source:"manual",amount:1,schedule:{kind:"flex",target:3}};
const weekdays=[{day:1,label:"Mon"},{day:2,label:"Tue"},{day:3,label:"Wed"},{day:4,label:"Thu"},{day:5,label:"Fri"},{day:6,label:"Sat"},{day:0,label:"Sun"}] as const;
const presets:readonly RhythmDraft[]=[
  {label:"Five minutes of focus",source:"focus",amount:5,schedule:{kind:"flex",target:3}},
  {label:"Mark three practice questions",source:"recall",amount:3,schedule:{kind:"flex",target:3}},
  {label:"Step away from the desk for a break",source:"manual",amount:1,schedule:{kind:"flex",target:5}},
  {label:"Get my bag and books ready",source:"manual",amount:1,schedule:{kind:"days",days:[0,1,2,3,4]}},
];
const sourceLabels={manual:"Personal check-in",focus:"Recorded study minutes",recall:"Marked practice questions"} as const;
const promptList=["What is one thing I understand a little better today?","What would make my next ten minutes easier?","What tiny step am I glad I took?","What will I do differently next time?","What can I leave until another day?"] as const;
const dateName=(day:string)=>new Date(day+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"});
function advanceDay(day:string,diff:number){const date=new Date(day+"T12:00:00");date.setDate(date.getDate()+diff);return dayKey(+date);}
function goalLabel(habit:RhythmHabit){
  if(habit.schedule.kind==="flex")return habit.schedule.target+" days per week · flexible";
  return weekdays.filter(d=>habit.schedule.kind==="days"&&habit.schedule.days.includes(d.day)).map(d=>d.label).join(", ");
}
function goalSource(habit:RhythmHabit){
  return habit.source==="manual"?"Manual check-in · no XP or coins":habit.source==="focus"?habit.amount+" recorded minutes":habit.amount+" marked questions";
}
type Operation=(current:RhythmState)=>RhythmState|undefined;
type Update=(operation:Operation,success:string)=>Promise<boolean>;
function Progress({value,max,label}:{value:number;max:number;label:string}){
  return <progress value={Math.min(value,max)} max={Math.max(1,max)} className="block h-2 w-full accent-emerald-600" aria-label={label}/>;
}

function Reflection({owner,today}:{owner:string;today:string}){
  const [reflection,setReflection]=useState(""),[next,setNext]=useState(""),[feedback,setFeedback]=useState("");
  const prompt=promptList[Number(today.slice(-2))%promptList.length];
  function save(event:FormEvent){
    event.preventDefault();
    if(!reflection.trim()&&!next.trim())return;
    const ok=updateStudyJournal(owner,previous=>saveJournalEntry(previous,{accomplishment:reflection,difficulty:"",nextStep:next,topic:"Daily rhythm"},{activities:[],plans:[],assignments:[]},crypto.randomUUID(),Date.now()));
    setFeedback(ok?"Saved to your Study journal. No additional points or study time.":"Could not save the reflection. Your words are still here.");
    if(ok){setReflection("");setNext("");}
  }
  return <section className="hub-card p-4 sm:p-5" aria-label="Quiet reflection">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="flex items-center gap-2 font-bold"><Feather size={19} className="text-emerald-500"/> A moment to reflect</h2><p className="mt-1 text-sm text-secondary">{prompt}</p></div><Link className="hub-link min-h-11" href="/hub?view=journal">Study journal <ArrowRight size={16}/></Link></div>
    <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={save}>
      <label className="text-sm">A small win<textarea className={field} rows={2} value={reflection} maxLength={600} onChange={e=>setReflection(e.target.value)} placeholder="Something I am proud of…" /></label>
      <label className="text-sm">My next little step<textarea className={field} rows={2} value={next} maxLength={400} onChange={e=>setNext(e.target.value)} placeholder="Something manageable…" /></label>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2"><button type="submit" className={soft} disabled={!reflection.trim()&&!next.trim()}>Save to Study journal</button><p className="text-xs text-secondary">Optional. Stored privately in your existing journal.</p></div>
    </form><p className="mt-2 text-xs text-secondary" role="status">{feedback}</p>
  </section>;
}

function HabitForm({draft,writeDraft,editing,onCancel,onSubmit,disabled=false}:{draft:RhythmDraft;writeDraft:(draft:RhythmDraft)=>void;editing?:string;onCancel:()=>void;onSubmit:(e:FormEvent)=>void;disabled?:boolean}){
  return <form className={card+" p-3 sm:p-4"} onSubmit={onSubmit} aria-label={editing?"Edit small goal":"Add small goal"}>
    <h3 className="font-semibold">{editing?"Edit small goal":"Make a small goal"}</h3>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className="text-sm sm:col-span-2">Goal<input className={field} value={draft.label} required maxLength={72} onChange={e=>writeDraft({...draft,label:e.target.value})} placeholder="e.g. Organise one page of notes" /></label>
      <label className="text-sm">How to complete it<select className={field} disabled={Boolean(editing)} value={draft.source} onChange={e=>{const source=e.target.value as RhythmDraft["source"];writeDraft({...draft,source,amount:source==="focus"?5:source==="recall"?3:1});}}>{Object.entries(sourceLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      {draft.source!=="manual"&&<label className="text-sm">{draft.source==="focus"?"Minutes per day":"Questions per day"}<input type="number" className={field} min={1} max={draft.source==="focus"?120:200} disabled={Boolean(editing)} value={draft.amount} onChange={e=>writeDraft({...draft,amount:Number(e.target.value)})} /></label>}
      <fieldset className="sm:col-span-2 rounded-xl border border-[var(--surface-border)] p-3">
        <legend className="text-sm font-semibold">At my own pace</legend>
        <div className="flex flex-wrap gap-2">{(["flex","days"] as const).map(kind=><button type="button" key={kind} aria-pressed={draft.schedule.kind===kind} className={soft+(draft.schedule.kind===kind?" ring-1 ring-[var(--color-accent)]":"")} onClick={()=>writeDraft({...draft,schedule:kind==="days"?{kind:"days",days:[1,2,3,4,5]}:{kind:"flex",target:3}})}>{kind==="flex"?"Flexible days each week":"Choose weekdays"}</button>)}</div>
        {draft.schedule.kind==="flex"?<label className="mt-2 block text-sm">Days each week<select className={field} value={draft.schedule.target} onChange={e=>writeDraft({...draft,schedule:{kind:"flex",target:Number(e.target.value)}})}>{[1,2,3,4,5,6,7].map(n=><option key={n} value={n}>{n} {n===1?"day":"days"}</option>)}</select></label>:
          <div className="mt-2 flex flex-wrap gap-2" aria-label="Scheduled goal weekdays">{weekdays.map(({day,label})=>{const days=draft.schedule.kind==="days"?draft.schedule.days:[],selected=days.includes(day);return <button type="button" key={day} aria-pressed={selected} className={soft+(selected?" ring-1 ring-[var(--color-accent)]":"")} onClick={()=>writeDraft({...draft,schedule:{kind:"days",days:selected?days.filter(d=>d!==day):[...days,day]}})}>{label}</button>;})}</div>}
        <p className="mt-2 text-xs text-secondary">Schedules express intention, not a score. Missed days do not create debt. Existing checks are preserved if you edit the schedule.</p>
      </fieldset>
    </div>
    <div className="mt-3 flex flex-wrap gap-2"><button className="hub-primary min-h-11" disabled={disabled||!draft.label.trim()||draft.amount<1||(draft.schedule.kind==="days"&&draft.schedule.days.length===0)} type="submit">{editing?"Save change":"Add goal"} {editing?<Check size={16}/>:<Plus size={16}/>}</button><button className={soft} type="button" onClick={onCancel}>Cancel</button></div>
  </form>;
}

function HabitHistory({state,today}:{state:RhythmState;today:string}){
  const [anchor,setAnchor]=useState(today),[archived,setArchived]=useState(false);
  const current=anchor>today?today:anchor,days=rhythmWeek(current),thisWeek=rhythmWeek(today)[0];
  const shown=state.habits.filter(h=>archived||!h.archived).filter(h=>h.created<=days[6]);
  return <section className="hub-card p-4 sm:p-5">
    <div className="flex flex-wrap justify-between items-start gap-2"><div><h2 className="flex items-center gap-2 font-bold"><CalendarDays size={20} className="text-emerald-500"/> Your small steps</h2><p className="mt-1 text-xs text-secondary">{dateName(days[0])} to {dateName(days[6])} · completed checks only; blank days are not failures</p></div><div className="flex gap-2"><button type="button" className={soft} aria-label="Previous week" onClick={()=>setAnchor(advanceDay(days[0],-7))}><ChevronLeft size={18}/></button><button type="button" className={soft} aria-label="Next week" disabled={days[0]>=thisWeek} onClick={()=>setAnchor(advanceDay(days[0],7))}><ChevronRight size={18}/></button><button type="button" className={soft} onClick={()=>setAnchor(today)}>This week</button></div></div>
    <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={archived} onChange={e=>setArchived(e.target.checked)}/> Include archived goals</label>
    {shown.length?<div className="mt-3 overflow-x-auto"><table className={styles.calendar} aria-label="Weekly goal history"><thead><tr><th scope="col">Goal</th>{days.map((day,i)=><th scope="col" key={day}><span>{weekdays[i].label}</span><small>{dateName(day)}</small>{state.rests.includes(day)&&<span title="Planned rest" aria-label="Planned rest">🌙</span>}</th>)}</tr></thead><tbody>{shown.map(habit=><tr key={habit.id}><th scope="row" className="break-words">{habit.label}{habit.archived&&<small className="text-secondary">Archived</small>}</th>{days.map(day=>{const done=(state.checkoffs[habit.id]??[]).includes(day);return <td key={day}><span title={done?"Completed":day>today?"Upcoming":state.rests.includes(day)?"Rest":"No check recorded"} aria-label={done?"Completed":day>today?"Upcoming":state.rests.includes(day)?"Rest":"No check recorded"} className={done?styles.historyDone:styles.historyEmpty}>{done?<Check size={16} aria-hidden="true"/>:state.rests.includes(day)?"·":"—"}</span></td>;})}</tr>)}</tbody></table></div>:<p className="mt-4 text-sm text-secondary">No goals to show for this week. Begin with one small goal whenever you are ready.</p>}
    <p className="mt-3 text-xs text-secondary">Schedule edits apply from the day you change the goal. Completed dates are kept; old weeks are not recalculated against a new timetable.</p>
  </section>;
}

export function DailyRhythm({owner,rows,now,busy=false}:{owner:string|null;rows:readonly HubActivity[];now:number;busy?:boolean}){
  return owner?<RhythmContent key={owner} owner={owner} rows={rows} now={now} busy={busy}/>:<section className="hub-card p-4 text-sm text-secondary">Loading your private daily rhythm…</section>;
}
function RhythmContent({owner,rows,now,busy}:{owner:string;rows:readonly HubActivity[];now:number;busy:boolean}){
  const {state,invalid,update}=useStudyRhythm(owner),today=dayKey(now),[notice,setNotice]=useState(""),[form,setForm]=useState(false),[editing,setEditing]=useState<string>(),[draft,setDraft]=useState<RhythmDraft>(initial),[saving,setSaving]=useState(false);
  const active=state.habits.filter(h=>!h.archived),archived=state.habits.filter(h=>h.archived),due=active.filter(h=>habitDue(h,today)),done=due.filter(h=>(state.checkoffs[h.id]??[]).includes(today)).length;
  const rest=state.rests.includes(today),readiness=readinessOptions.find(r=>r.id===state.readiness[today]);
  const evidence=useMemo(()=>rhythmEvidence(rows,now),[rows,now]),todays=evidence.get(today)??{seconds:0,questions:0};
  const save:Update=async(operation,success)=>{
    setSaving(true);
    const ok=await update(current=>{const next=operation(current);return next?accrueRhythm(next,rows,Date.now()):undefined;});
    setSaving(false);setNotice(ok?success:"Could not save that change. Check storage or try again.");return ok;
  };
  const preset=(value:RhythmDraft)=>{setEditing(undefined);setDraft(value);setForm(true);};
  function edit(habit:RhythmHabit){setEditing(habit.id);setDraft({label:habit.label,source:habit.source,amount:habit.amount,schedule:habit.schedule});setForm(true);}
  async function submit(event:FormEvent){
    event.preventDefault();
    if(saving||invalid)return;
    if(await save(current=>editing?editHabit(current,editing,draft,dayKey(Date.now())):addHabit(current,draft,crypto.randomUUID(),dayKey(Date.now())),editing?"Goal updated. Previous checks are safe.":"Your goal is ready.")){setForm(false);setEditing(undefined);setDraft(initial);}
  }
  const showHabit=(habit:RhythmHabit)=>{const complete=(state.checkoffs[habit.id]??[]).includes(today),week=habitWeekProgress(state,habit,today),met=week.count>=week.goal;
    return <li key={habit.id} className={card+" p-3 sm:p-4"}><div className="flex items-start gap-3">
      <span aria-hidden="true" className={complete?styles.checkedIcon:styles.goalIcon}>{complete?<Check size={20}/>:habit.source==="manual"?<Heart size={20}/>:habit.source==="focus"?<Clock size={20}/>:<BookOpen size={20}/>}</span>
      <div className="min-w-0 flex-1"><h3 className="font-semibold text-sm break-words">{habit.label}</h3><p className="mt-1 text-xs text-secondary">{goalSource(habit)} · {goalLabel(habit)}</p><div className="mt-2 flex flex-wrap justify-between gap-1 text-xs"><span>{met?"Weekly intention reached":`${week.count}/${week.goal} days this week`}</span><span className="text-secondary">{complete?"Completed today":rest?"Optional on a rest day":met?"No extra work needed":"Today’s option"}</span></div><div className="mt-2"><Progress value={week.count} max={week.goal} label={habit.label+" weekly progress"}/></div>
        {habit.source!=="manual"&&!complete&&<div className="mt-2 flex flex-wrap gap-2 items-center text-xs text-secondary"><span>{habit.source==="focus"?Math.floor(todays.seconds/60)+" recorded minutes":todays.questions+" marked questions"} today</span><Link className="hub-link min-h-10" href={habit.source==="focus"?"/hub?view=focus":"/hub?view=practice"}>Open {habit.source==="focus"?"timer":"practice"} <ArrowRight size={14}/></Link></div>}
      </div>
      {habit.source==="manual"?<button type="button" className={soft} aria-pressed={complete} disabled={saving||invalid} onClick={()=>void save(current=>toggleHabitCheck(current,habit.id,today,dayKey(Date.now())),complete?"Today's check removed.":"A small step recorded. No XP or coins added.")}>{complete?"Undo":"Check off"}</button>:<span className="rounded-lg border border-[var(--surface-border)] px-2 py-1 text-xs font-semibold">{complete?"Complete":"Automatic"}</span>}
    </div><div className="mt-2 flex flex-wrap justify-end gap-2"><button type="button" className="hub-link min-h-10 text-xs" disabled={saving||invalid} onClick={()=>edit(habit)}>Edit</button><button type="button" className="hub-link min-h-10 text-xs" disabled={saving||invalid} onClick={()=>void save(current=>archiveHabit(current,habit.id,true,dayKey(Date.now())),"Goal archived; its history stays.")}><Archive size={14}/> Archive</button></div></li>;
  };
  return <section className="space-y-4" aria-label="Daily rhythm">
    <header className={styles.rhythmHero+" hub-card p-4 sm:p-6"}><div className="flex flex-wrap justify-between gap-4"><div className="max-w-xl"><p className="text-xs font-semibold uppercase tracking-widest text-secondary">My study world</p><h2 className="mt-1 text-2xl font-bold">Daily rhythm</h2><p className="mt-2 text-sm leading-relaxed text-secondary">A few little habits, at your own pace. Build a routine around learning, caring for yourself and winding down, without competing with anyone.</p></div><span className={styles.heroGlyph} aria-hidden="true">🌱</span></div>
      <div className="mt-4 grid gap-2 grid-cols-2 sm:grid-cols-3"><div className={card+" p-3"}><strong className="text-xl tabular-nums">{done}/{due.length}</strong><p className="text-xs text-secondary">Today’s small goals</p></div><div className={card+" p-3"}><strong className="text-xl tabular-nums">{Math.floor(todays.seconds/60)}</strong><p className="text-xs text-secondary">Recorded study minutes</p></div><div className={card+" p-3 col-span-2 sm:col-span-1"}><strong className="text-xl tabular-nums">{todays.questions}</strong><p className="text-xs text-secondary">Marked questions today</p></div></div>
      <p className="mt-3 text-xs text-secondary">Goals and check-ins are private on this browser. Self-reported checks never add time, XP or currency. Actual study records drive automatic goals.</p>
    </header>
    {invalid&&<p className="hub-card p-3 text-sm text-secondary" role="alert">Could not read your saved daily rhythm. It has not been overwritten. Check browser storage before making changes.</p>}
    <section className="hub-card p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold flex items-center gap-2"><Heart size={18} className="text-pink-500"/> What pace feels right today?</h3><p className="text-xs text-secondary mt-1">Choose a pace, or skip this altogether. {busy?"Busy week mode is already on.":""}</p></div><button type="button" aria-pressed={rest} className={soft+(rest?" ring-1 ring-[var(--color-accent)]":"")} disabled={saving||invalid} onClick={()=>void save(current=>toggleRhythmRest(current,dayKey(Date.now())),rest?"Rest day removed.":"Rest day saved. Enjoy the pause.")}>{rest?"Rest day marked ✓":"🌙 Rest today"}</button></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">{readinessOptions.map(item=><button key={item.id} type="button" aria-pressed={readiness?.id===item.id} className={styles.readiness+(readiness?.id===item.id?" "+styles.active:"")} disabled={saving||invalid} onClick={()=>void save(current=>checkInRhythm(current,dayKey(Date.now()),current.readiness[dayKey(Date.now())]===item.id?undefined:item.id),"Pace updated.")}><span aria-hidden="true" className="text-2xl">{item.icon}</span><span className="font-semibold text-sm">{item.label}</span></button>)}</div>
      <p className={styles.pacePrompt}>{rest?"This is an intentionally quiet day. Your goals are still here if you feel like doing one. Nothing is lost.":readiness?.prompt??"You can start small, take a break, or just enjoy your day. Your progress stays."}</p>
    </section>
    <section className="hub-card p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold flex items-center gap-2"><Sprout size={18} className="text-emerald-500"/> {rest?"Optional little goals":"My small goals"}</h3><p className="text-xs text-secondary mt-1">Habit check-ins are separate from calendar blocks and homework tasks.</p></div><button type="button" className={soft} disabled={saving||invalid} onClick={()=>preset(initial)}><Plus size={16}/> New goal</button></div>
      {form&&<div className="mt-3"><HabitForm draft={draft} writeDraft={setDraft} editing={editing} onCancel={()=>{setForm(false);setEditing(undefined);}} onSubmit={submit} disabled={saving||invalid}/></div>}
      {!active.length&&!form&&<div className="mt-4"><p className="text-sm font-semibold">Start from one little suggestion</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{presets.map(p=><button type="button" key={p.label} className={styles.preset} disabled={saving||invalid} onClick={()=>preset(p)}><Plus size={17}/><span><strong className="block text-sm">{p.label}</strong><small className="text-secondary">{sourceLabels[p.source]}</small></span></button>)}</div></div>}
      {due.length>0?<ul className="mt-4 grid gap-3 lg:grid-cols-2">{due.map(showHabit)}</ul>:active.length>0?<p className="mt-4 text-sm text-secondary">Nothing scheduled for today. Take a pause or choose a new little goal.</p>:null}
      {active.some(h=>!habitDue(h,today))&&<details className="mt-3"><summary className="cursor-pointer text-sm font-semibold min-h-11">Other scheduled goals</summary><ul className="space-y-2">{active.filter(h=>!habitDue(h,today)).map(h=><li key={h.id} className={card+" flex flex-wrap items-center justify-between gap-2 p-3"}><div><strong className="text-sm">{h.label}</strong><p className="text-xs text-secondary">{goalLabel(h)}</p></div><div className="flex gap-2"><button className={soft} type="button" disabled={saving||invalid} onClick={()=>edit(h)}>Edit</button><button className={soft} type="button" disabled={saving||invalid} onClick={()=>void save(current=>archiveHabit(current,h.id,true,dayKey(Date.now())),"Goal archived.")}>Archive</button></div></li>)}</ul></details>}
      {archived.length>0&&<details className="mt-3"><summary className="cursor-pointer text-sm font-semibold min-h-11">Archived goals ({archived.length})</summary><ul className="space-y-2">{archived.map(h=><li key={h.id} className={card+" flex flex-wrap items-center justify-between gap-2 p-3"}><div><strong className="text-sm">{h.label}</strong><p className="text-xs text-secondary">{(state.checkoffs[h.id]??[]).length} check-ins kept</p></div><button className={soft} type="button" disabled={saving||invalid} onClick={()=>void save(current=>archiveHabit(current,h.id,false,dayKey(Date.now())),"Goal restored from today.")}><Undo2 size={16}/> Restore</button></li>)}</ul></details>}
      <p className="mt-3 text-sm text-secondary" role="status">{notice}</p>
    </section>
    <HabitHistory state={state} today={today}/>
    <Reflection key={today} owner={owner} today={today}/>
    <section className="hub-card p-4 flex flex-wrap justify-between gap-3 items-center"><div><h3 className="font-bold text-sm">Need to organise school deadlines or study blocks?</h3><p className="text-xs text-secondary mt-1">Use the existing Task Desk and Study plan; actual completed study feeds your automatic goals.</p></div><div className="flex flex-wrap gap-2"><Link className={soft} href="/hub?view=tasks">Task Desk</Link><Link className={soft} href="/hub?view=plan">Study plan</Link></div></section>
  </section>;
}

/** Draw decorative accessories as a separate layer over the companion scene.
 * The objects are original illustrations and never change learning scores. */
export function CompanionDecor({decor}:{decor:RhythmState["decor"]}){
  const table=decor.table,sky=decor.sky,ground=decor.ground;
  if(!table&&!sky&&!ground)return null;
  return <svg className={styles.decorArt} viewBox="0 0 420 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none">
    {sky==="lantern"&&<g transform="translate(70 24)"><path d="M13 0v23" stroke="#84694c" strokeWidth="3"/><rect x="0" y="24" width="26" height="31" rx="10" fill="#ecc794" stroke="#aa7955" strokeWidth="2"/><path d="M5 25h16M5 54h16M13 27v24" stroke="#f5e7c4" strokeWidth="2"/><path d="M7 19h12v7H7Z" fill="#98745a"/></g>}
    {sky==="bunting"&&<g stroke="#8c856f" strokeWidth="2"><path d="M0 26q105 52 213 26T420 12" fill="none"/>{[19,54,89,124,159,194,229,264,299,334,369].map((x,i)=>{const y=18+Math.sin(x/420*Math.PI)*38;return <path key={x} d={`M${x} ${y}l25 2-13 24Z`} fill={["#e8b5bc","#e4ce86","#b3d8c1","#c9c0e5"][i%4]} strokeWidth="1"/>;})}</g>}
    {sky==="stars"&&<g fill="#f8df9d" stroke="#a88d64" strokeWidth="1">{[[60,42],[120,24],[203,57],[273,31],[370,14]].map(([x,y])=><path key={x} transform={`translate(${x} ${y})`} d="M0-11 3-3 12-2 5 4 7 13 0 8-8 13-5 4-12-2-3-3Z"/>)}</g>}
    {table&&<g transform="translate(313 205)"><ellipse cx="31" cy="39" rx="36" ry="7" fill="#203f31" opacity=".13"/><path d="M0 22h61v7H0zm6 7v15m49-15v15" stroke="#896d53" strokeWidth="3" fill="#d8ba93"/>
      {table==="teapot"&&<g fill="#e9f0de" stroke="#6d9b8c" strokeWidth="1.6"><ellipse cx="19" cy="11" rx="13" ry="10"/><path d="M7 5Q0 3 1 12t8 3M31 8l8-6-3 13-5 1M13 1h12m-6 0v-3"/><rect x="43" y="11" width="10" height="10" rx="3"/><path d="M53 13q7-2 5 4t-5 1"/></g>}
      {table==="vase"&&<g stroke="#77988b" strokeWidth="2"><path d="M18 2v14M26-4l-5 18M9-3l9 17" strokeLinecap="round"/><path d="M11 8h18l5 13H6Z" fill="#e1c4ce" stroke="#ad8594"/><circle cx="9" cy="-5" r="5" fill="#f0c5d3"/><circle cx="26" cy="-5" r="6" fill="#f9df95"/><circle cx="17" cy="-1" r="5" fill="#b9c6e5"/></g>}
      {table==="bookstack"&&<g><rect x="7" y="13" width="35" height="8" rx="2" fill="#7fa79a"/><rect x="13" y="5" width="36" height="8" rx="2" fill="#d89fa6"/><rect x="4" y="-3" width="36" height="8" rx="2" fill="#c3aed9"/><path d="M11 17h27m-21-8h29m-37-8h28" stroke="#f6e9cf" strokeWidth="3"/></g>}
    </g>}
    {ground&&<g transform="translate(31 224)">
      {ground==="cushion"&&<g><ellipse cx="29" cy="26" rx="31" ry="6" fill="#294d3d" opacity=".15"/><path d="M6 3q20-9 44 0 8 10 0 22-24 9-44 0-13-12 0-22Z" fill="#dbb8d5" stroke="#987a99" strokeWidth="2"/><path d="m12 5 8 17m13-18 7 19" stroke="#f1d7e4" strokeWidth="2" strokeDasharray="3 3"/></g>}
      {ground==="basket"&&<g stroke="#987b4d" strokeWidth="2"><path d="M9 10q0-24 23-24t23 24" strokeWidth="4"/><path d="M0 4h63l-8 26H8Z" fill="#cdb079"/><path d="M3 10h57M5 16h53M7 22h49M14 5l5 25m14-25v25M50 5l-5 25" stroke="#ad8e58"/><path d="M7 0h48v7H7Z" fill="#f0d4ac" stroke="#c7a378"/></g>}
      {ground==="plant"&&<g stroke="#537e61" strokeWidth="1.8"><path d="M27 17v-42M27-5Q5-8 6-23q17 0 21 18M26-13q15-23 26-14-1 15-26 14M27 3Q8-1 2-9q16-4 25 12M27-3q18-10 28 1-13 10-28-1" fill="#80ad85"/><path d="M8 10h39l-6 20H14Z" fill="#d49a7c" stroke="#9c775f"/></g>}
    </g>}
  </svg>;
}

export function CompanionAdventures({owner,now,name="Your companion"}:{owner:string|null;now:number;name?:string}){
  return owner?<AdventureContent key={owner} owner={owner} now={now} name={name}/>:<section className="hub-card p-4 text-sm text-secondary">Loading your private collections…</section>;
}
function AdventureContent({owner,now,name}:{owner:string;now:number;name:string}){
  const {state,invalid,update}=useStudyRhythm(owner),today=dayKey(now),coins=coinBalance(state),tickets=adventureTickets(state).filter(day=>day<=today),[panel,setPanel]=useState<"adventures"|"shop"|"album">("adventures"),[route,setRoute]=useState<TrailId>("woodland"),[confirm,setConfirm]=useState<ShopId>(),[notice,setNotice]=useState(""),[saving,setSaving]=useState(false);
  const trail=trails.find(t=>t.id===route)??trails[0],visited=state.adventures.filter(v=>v.trail===trail.id),latest=state.adventures.at(-1);
  const latestTrail=latest&&trails.find(t=>t.id===latest.trail),latestStop=latest&&latestTrail?.stops[latest.stop];
  const item=rhythmShop.find(i=>i.id===confirm);
  const save:Update=async(operation,success)=>{setSaving(true);const ok=await update(operation);setSaving(false);setNotice(ok?success:"Could not save that change. Check your balance, saved progress or browser storage.");return ok;};
  return <div className="space-y-4" aria-label="Companion adventures and little shop">
    <header className={styles.rhythmHero+" hub-card p-4 sm:p-6"}><div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-secondary font-bold">Study world · New paths</p><h2 className="text-2xl font-bold mt-1">Little adventures</h2><p className="mt-2 text-sm text-secondary max-w-lg">{name} loves a little discovery. Earn one leaf coin and one adventure ticket per separate day of recorded study (five minutes or a marked question, counted on the day the activity is recorded). More time does not earn more.</p></div><div className={styles.wallet}><Leaf size={25} aria-hidden="true"/><strong className="text-2xl tabular-nums">{coins.available}</strong><span className="text-xs font-semibold">Leaf coins</span></div></div>
      <div className="mt-4 grid gap-2 grid-cols-2 sm:grid-cols-3"><div className={card+" p-3"}><p className="text-xl font-bold">{tickets.length}</p><p className="text-xs text-secondary">Adventure tickets</p></div><div className={card+" p-3"}><p className="text-xl font-bold">{state.adventures.length}/16</p><p className="text-xs text-secondary">Postcards found</p></div><div className={card+" p-3 col-span-2 sm:col-span-1"}><p className="text-xl font-bold">{state.purchases.length}/{rhythmShop.length}</p><p className="text-xs text-secondary">Decor collected</p></div></div>
      <p className="mt-3 text-xs text-secondary">{state.coinDays.includes(today)?"Your leaf and ticket for today are recorded.":state.started?"Your next leaf is earned when you record a qualifying study action.":"Leaf collection starts with today’s recorded study."} No streaks, no deadline and no lost growth. These are device-only cosmetic collectibles, not money, XP, prizes or leaderboard credit.</p>
    </header>
    <nav className="flex flex-wrap gap-2" aria-label="Adventure views">{(["adventures","shop","album"] as const).map(p=><button type="button" key={p} className={soft+(p===panel?" ring-1 ring-[var(--color-accent)]":"")} aria-pressed={panel===p} onClick={()=>{setPanel(p);setConfirm(undefined);}}>{p==="adventures"?<><Compass size={18}/> Trails</>:p==="shop"?<><ShoppingBasket size={18}/> Little shop</>:<><BookOpen size={18}/> Postcard album</>}</button>)}</nav>
    {invalid&&<p role="alert" className="hub-card p-3 text-sm text-secondary">Your saved receipts could not be read. No data has been overwritten, and the shop is disabled until storage is available.</p>}
    {panel==="adventures"&&<section className="hub-card p-4 sm:p-5"><h3 className="text-lg font-bold">Choose where to go</h3><p className="mt-1 text-sm text-secondary">One ticket takes your companion to the next stop. Tickets come from recorded study, not tapping goals, and they never expire.</p>
      <div className="mt-4 grid gap-2 grid-cols-2">{trails.map(t=>{const count=state.adventures.filter(v=>v.trail===t.id).length;return <button type="button" key={t.id} aria-pressed={route===t.id} className={styles.routeCard+" "+(route===t.id?styles.active:"")} onClick={()=>setRoute(t.id)}><span aria-hidden="true" style={{background:`color-mix(in srgb, ${t.tone} 35%, var(--surface))`}} className="grid size-12 place-items-center rounded-xl text-2xl">{t.icon}</span><span className="flex-1 min-w-0"><strong className="text-sm block">{t.name}</strong><small className="text-secondary">{count===t.stops.length?"Trail complete":`${count}/${t.stops.length} stops`}</small></span></button>;})}</div>
      <ol className="mt-4 space-y-2" aria-label={trail.name+" trail map"}>{trail.stops.map((stop,i)=><li key={stop.name} className={card+" flex items-center gap-3 p-3"}><span className={i<visited.length?styles.checkedIcon:styles.goalIcon} aria-hidden="true">{i<visited.length?<Check size={18}/>:i===visited.length?<Compass size={18}/>:<Lock size={16}/>}</span><div className="min-w-0 flex-1"><strong className="text-sm">{stop.name}</strong><p className="text-xs text-secondary mt-1">{i<visited.length?"Collected":i===visited.length?"Next stop":"Explore to discover"}</p></div><span aria-hidden="true" className="text-2xl">{i<visited.length?stop.icon:"✧"}</span></li>)}</ol>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-secondary">{visited.length===trail.stops.length?"You have finished this trail. Choose another whenever you feel like it.":tickets.length?"Use one ticket now, or save it for later.":"A ticket will be ready after your next qualifying study day."}</p><button type="button" className="hub-primary min-h-11" disabled={invalid||saving||!tickets.length||visited.length>=trail.stops.length} onClick={()=>void save(current=>takeAdventure(current,route,dayKey(Date.now())),"Your companion returned with a new postcard!")}>Explore next stop <Compass size={17}/></button></div>
      {!tickets.length&&<div className="mt-2 flex gap-2"><Link href="/hub?view=focus" className="hub-link min-h-11">Focus together <ArrowRight size={15}/></Link><Link href="/hub?view=practice" className="hub-link min-h-11">Practise questions <ArrowRight size={15}/></Link></div>}
    </section>}
    {latestStop&&panel==="adventures"&&<section className={styles.postcard+" hub-card p-5"}><span aria-hidden="true" className="text-4xl">{latestStop.icon}</span><div className="min-w-0"><p className="text-xs uppercase tracking-widest text-secondary">Latest postcard</p><h3 className="font-bold mt-1">{latestStop.name}</h3><p className="mt-1 text-sm leading-relaxed text-secondary">{latestStop.story}</p><p className="text-xs text-secondary mt-2">{dateName(latest.claimed)} · {latestTrail.name}</p></div></section>}
    {panel==="shop"&&<section className="hub-card p-4 sm:p-5"><div className="flex flex-wrap gap-3 justify-between"><div><h3 className="text-lg font-bold">Little shop</h3><p className="mt-1 text-sm text-secondary">Spend earned leaf coins on permanent companion-scene decorations. You can display one object in each of three places.</p></div><span className="text-sm font-bold flex items-center gap-1"><Leaf size={18} className="text-emerald-500"/>{coins.available} available · {coins.spent} spent</span></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{rhythmShop.map(shop=>{const owned=state.purchases.some(p=>p.id===shop.id),placed=state.decor[shop.slot]===shop.id;return <article key={shop.id} className={card+" p-3 flex flex-col gap-2"}>
        <div className="flex items-start justify-between gap-2"><span className={styles.shopIcon} aria-hidden="true">{shop.icon}</span><span className="text-xs font-semibold bg-[var(--hub-soft-surface)] rounded-lg px-2 py-1">{shop.slot==="table"?"Table":shop.slot==="sky"?"Sky":"Ground"}</span></div><h4 className="font-semibold text-sm">{shop.name}</h4><p className="text-xs text-secondary flex-1">{shop.description}</p>
        {owned?<button type="button" className={soft} aria-pressed={placed} disabled={saving||invalid} onClick={()=>void save(current=>equipRhythmDecor(current,shop.id),placed?"Decoration stored safely.":"Decoration placed at your companion’s home.")}>{placed?"Put away":"Display at home"}{placed?<Check size={15}/>:<ArrowRight size={15}/>}</button>:<button type="button" className={soft} disabled={saving||invalid||coins.available<shop.price} onClick={()=>setConfirm(shop.id)}><Leaf size={16} className="text-emerald-500"/> {shop.price} {shop.price===1?"leaf coin":"leaf coins"}{coins.available<shop.price?" · not yet":""}</button>}
      </article>;})}</div>
      {item&&<div className="mt-4 flex flex-wrap gap-2 items-center rounded-xl border border-[var(--surface-border)] p-3" role="group" aria-label="Confirm cosmetic purchase"><p className="text-sm flex-1 min-w-0">Use {item.price} leaf {item.price===1?"coin":"coins"} to collect <strong>{item.name}</strong>? No real money or XP is involved.</p><button className="hub-primary min-h-11" type="button" disabled={saving||invalid||coins.available<item.price} onClick={()=>void save(current=>buyRhythmDecor(current,item.id,dayKey(Date.now())),"Collected and displayed in your companion’s home.").then(ok=>{if(ok)setConfirm(undefined);})}>Collect {item.name}</button><button className={soft} type="button" onClick={()=>setConfirm(undefined)}>Cancel</button></div>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-secondary">Everything you collect stays yours. Displaying or putting away an item costs nothing.</p><Link className="hub-link min-h-11" href="/hub?view=companion">See companion home <ArrowRight size={15}/></Link></div>
    </section>}
    {panel==="album"&&<section className="hub-card p-4 sm:p-5"><h3 className="text-lg font-bold flex items-center gap-2"><Star size={19} className="text-amber-500"/> Your postcard album</h3><p className="mt-1 text-sm text-secondary">Permanent keepsakes from separate study days. No random drops or time limits.</p>
      <div className="mt-4 space-y-4">{trails.map(t=><section key={t.id}><h4 className="mb-2 text-sm font-semibold">{t.icon} {t.name}</h4><ul className="grid grid-cols-2 sm:grid-cols-4 gap-2">{t.stops.map((stop,i)=>{const found=state.adventures.find(row=>row.trail===t.id&&row.stop===i);return <li key={stop.name} className={card+" p-3"}><span className="text-3xl" aria-hidden="true">{found?stop.icon:"✧"}</span><strong className="block text-xs mt-2">{stop.name}</strong><p className="text-xs text-secondary mt-1">{found?stop.story:"Discover this trail stop"}</p>{found&&<p className="text-xs font-semibold text-secondary mt-2">{dateName(found.claimed)}</p>}</li>;})}</ul></section>)}</div>
    </section>}
    <p role="status" className="text-sm text-secondary px-2">{notice}</p>
  </div>;
}
