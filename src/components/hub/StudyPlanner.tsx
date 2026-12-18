"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Download, ExternalLink, Pencil, Plus, RefreshCw, Sparkles, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useId, useState, useSyncExternalStore, type FormEvent } from "react";
import { busyWeekSlots } from "@/lib/hubWeek";
import { slotsOverlap } from "@/lib/revisionGuide";
import { allowedSlot, defaultAvailability, realisticPlan, validTime, type Availability, type Suggestion, type PlanExam } from "@/lib/realisticPlan";
import { coursePlanKey, coursePlanLink, type CoursePlanUnit, type CoursePlanRequest } from "@/lib/coursePlan";
import { CoursePlanChoices, clearUndatedTopic } from "./CoursePlanChoices";
import { readPlanPreferences, writePlanPreferences } from "./PlanPreferences";
import { calendarDays, dateKey, dayAt, googleCalendarUrl, parsePlanner, studyCalendarFile, type PlannerEntry, type PlannerSubject } from "@/lib/studyPlanner";

import { nextSpacedReview, openSpacedReviews } from "@/lib/spacedReview";

const changed="elevateu:study-planner";
const storageKey=(id:string)=>"elevateu:study-planner:v1:"+id;
const empty:PlannerEntry[]=[];
function subscribe(listener:()=>void) {
  window.addEventListener("storage",listener);
  window.addEventListener(changed,listener);
  return () => {window.removeEventListener("storage",listener);window.removeEventListener(changed,listener);};
}
const cache=new Map<string,{raw:string;entries:PlannerEntry[]}>();
function snapshot(key:string) {
  let raw:string;
  try {raw=localStorage.getItem(key)||"[]";} catch {return empty;}
  const existing=cache.get(key);
  if(existing?.raw===raw) return existing.entries;
  const entries=parsePlanner(raw);
  cache.set(key,{raw,entries});
  return entries;
}
export function usePlannerEntries(userId:string) {
  const key=storageKey(userId);
  const read=useCallback(()=>snapshot(key),[key]);
  return useSyncExternalStore(subscribe,read,()=>empty);
}
export function addPrepSessions(userId:string, drafts: readonly Omit<PlannerEntry,"id">[], now:number){
  try {
    const existing=snapshot(storageKey(userId));
    const available=drafts.filter(slot=>+new Date(slot.date+"T"+slot.time)>now && !existing.some(entry=>entry.status!=="skipped"&&slotsOverlap(slot,entry)));
    const valid=parsePlanner(JSON.stringify(available.map(slot=>({...slot,id:crypto.randomUUID()}))));
    if(valid.length){
      localStorage.setItem(storageKey(userId),JSON.stringify([...existing,...valid]));
      window.dispatchEvent(new Event(changed));
    }
    return valid.length;
  }catch{return -1;}
}
const frame="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]";
const control="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)]";
const primary="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-semibold text-white hover:bg-accent/90";
const input="block w-full min-w-0 rounded-xl border border-[var(--surface-border-strong)] bg-[var(--surface)] px-3 py-2 text-base text-foreground";
function format(value:string, opts:Intl.DateTimeFormatOptions) {
  // Node and browser ICU releases disagree about the weekday comma in en-GB.
  return new Intl.DateTimeFormat("en-GB",opts).formatToParts(dayAt(value)).map(part=>part.type==="literal"?part.value.replaceAll(",",""):part.value).join("");
}
function download(entries:PlannerEntry[],subjects:PlannerSubject[],name:string) {
  const blob = new Blob([studyCalendarFile(entries,subjects)], {type:"text/calendar;charset=utf-8"});
  const href=URL.createObjectURL(blob);
  const anchor=document.createElement("a");
  anchor.href=href;
  anchor.download=name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(()=>URL.revokeObjectURL(href),1000);
}
export function StudyPlanner({userId,subjects=[],savedSubjects=subjects,initialDay,todayIso,busy=false,onToggleBusy,pausedPaths=[],examDates=[],runway=[],calendarExport,coursePlan,coursePlanningRunway=runway}:{userId:string;subjects?:PlannerSubject[];savedSubjects?:PlannerSubject[];initialDay?:string;todayIso?:string;busy?:boolean;onToggleBusy?:()=>void;pausedPaths?:readonly string[];examDates?:readonly string[];runway?:readonly PlanExam[];calendarExport?:React.ReactNode;coursePlan?:CoursePlanRequest;coursePlanningRunway?:readonly PlanExam[]}) {
  const reviewKey=storageKey(userId)+":auto-review";
  const readReview=useCallback(()=>{
    try{return localStorage.getItem(reviewKey)!=="off";}catch{return true;}
  },[reviewKey]);
  const autoReview=useSyncExternalStore(subscribe,readReview,()=>true);
  const entries=usePlannerEntries(userId);
  const [selected,setSelected]=useState(()=>initialDay ?? todayIso ?? dateKey(new Date()));
  const [month,setMonth]=useState(()=>selected.slice(0,7));
  const [view,setView]=useState<"month"|"agenda">("month");
  const [draft,setDraft]=useState<PlannerEntry|null>(null);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [remove,setRemove]=useState<string|null>(null);
  const [availability,setAvailability]=useState<Availability>(defaultAvailability);
  const [swapped,setSwapped]=useState<string[]>([]);
  const [weekMinutes,setWeekMinutes]=useState(25);
  const [weekSessions,setWeekSessions]=useState(3);
  const [weekDraft,setWeekDraft]=useState<Suggestion[] | null>(null);
  const [weekNotice,setWeekNotice]=useState("");

  const heading=useId();
  const formId=useId();
  const today=todayIso ?? dateKey(new Date());
  const monthName=format(month+"-01",{month:"long",year:"numeric"});
  const dateName=format(selected,{weekday:"long",day:"numeric",month:"long"});
  const visible=entries.filter(e=>view==="month"?e.date===selected:e.date.startsWith(month));
  const { due, next:nextReview }=openSpacedReviews(entries,today);
  useEffect(()=>{
    if(!initialDay || selected!==initialDay)return;
    const fragment=window.location.hash.slice(1);
    if(!/^plan-entry-[\w-]{1,128}$/.test(fragment) || !entries.some(e=>e.date===initialDay&&"plan-entry-"+e.id===fragment))return;
    const frame=requestAnimationFrame(()=>document.getElementById(fragment)?.focus());
    return ()=>cancelAnimationFrame(frame);
  },[entries,initialDay,selected]);
  function jumpToReview(entry:PlannerEntry) {
    setView("month");setSelected(entry.date);setMonth(entry.date.slice(0,7));
    requestAnimationFrame(()=>document.getElementById("plan-entry-"+entry.id)?.focus());
  }
  function changeAutoReview(enabled:boolean) {
    try {
      localStorage.setItem(reviewKey,enabled?"on":"off");
      window.dispatchEvent(new Event(changed));
      setNotice(enabled?"Automatic reviews are on.":"Automatic reviews are off. Existing reviews stayed in the plan.");
      setError("");
    } catch {setError("Couldn’t change automatic reviews. Check that browser storage is allowed.");}
  }
  function newSession() {
    setDraft({id:crypto.randomUUID(),title:"",date:selected,time:"16:00",duration:45});
    setError("");
    setRemove(null);
  }
  function moveMonth(increment:number) {
    const first=dayAt(month+"-01");
    const chosen=dateKey(new Date(first.getFullYear(),first.getMonth()+increment,1));
    setMonth(chosen.slice(0,7));
    setSelected(chosen);
  }
  function update(patch:Partial<PlannerEntry>) {
    setDraft(value=>value?{...value,...patch}:value);
  }
  function persist(next:PlannerEntry[],message:string) {
    try {
      localStorage.setItem(storageKey(userId),JSON.stringify(next));
      window.dispatchEvent(new Event(changed));
      setNotice(message);
      setError("");
      return true;
    } catch {
      setError("Couldn’t save to this browser. Check that browser storage is allowed.");
      return false;
    }
  }
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!draft)return;
    const previous=snapshot(storageKey(userId)).find(e=>e.id===draft.id);
    const moved=previous && (previous.date!==draft.date || previous.time!==draft.time);
    const [valid]=parsePlanner(JSON.stringify([{...draft,title:draft.title.trim(),...(previous ? {originalDuration:previous.originalDuration??previous.duration} : {}),...(moved ? {status:previous.status==="done"||previous.status==="skipped"?previous.status:"moved",movedFrom:previous.movedFrom??previous.date} : {})}]));
    if(!valid) {setError("Enter a session name, valid date and time, and a duration from 5 to 480 minutes.");return;}
    const existing=snapshot(storageKey(userId));
    if(valid.planKey&&!previous&&(existing.some(entry=>entry.planKey===valid.planKey&&entry.status!=="skipped") || existing.some(entry=>entry.status!=="skipped"&&slotsOverlap(entry,valid)))) {setError("This topic is already scheduled, or this slot overlaps another session.");return;}
    if(valid.planKey&&!previous&&(+new Date(valid.date+"T"+valid.time)<=Date.now()||coursePlanningRunway.some(exam=>exam.exam.date===valid.date))) {setError("Choose an upcoming day without a scheduled exam.");return;}
    if(persist([...existing.filter(e=>e.id!==valid.id),valid],"Study session saved.")) {
      if(valid.planKey)clearUndatedTopic(userId,valid.planKey);
      setSelected(valid.date);
      setMonth(valid.date.slice(0,7));
      setDraft(null);
    }
  }
  function mark(entry:PlannerEntry,status:PlannerEntry["status"],needsPractice=false) {
    const existing=snapshot(storageKey(userId));
    const current=existing.find(e=>e.id===entry.id);
    if(!current)return;
    const now = new Date();
    const review=status==="done" ? nextSpacedReview({entry:current,existing,now,id:crypto.randomUUID(),enabled:readReview(),needsPractice,busy,paused:pausedPaths.includes(current.subjectKey??""),examDates}) : null;
    const handled=review?.status==="added" || review?.status==="complete" || review?.status==="pending";
    const updated=existing.map(e=>e.id===entry.id?{...e,status,completedOn:status==="done"?dateKey(now):undefined,...(handled?{reviewHandled:true as const}:{})}:e);
    const message=review?.status==="added" ? "Next review added for "+format(review.entry.date,{weekday:"short",day:"numeric",month:"short"})+" at "+review.entry.time+"."
      : review?.status==="complete" ? "Review finished. You’ve reached the end of this review sequence."
      : review?.status==="pending" ? "Session marked done. A review for this topic is already on your plan."
      : review?.status==="full" ? "Session marked done. No free review slot was found near the due date."
      : status==="done" ? "Session marked done." : status==="skipped" ? "Session skipped. Nothing was moved to another day." : "Session reopened.";
    persist(review?.status==="added"?[...updated,review.entry]:updated,message);
  }
  const planSubjects=savedSubjects.filter(s=>!pausedPaths.includes(s.key));
  const weeklyMinutes=busy?Math.min(15,weekMinutes):weekMinutes;
  function previewWeek(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now=Date.now(), existing=snapshot(storageKey(userId));
    const busySlots=busy?busyWeekSlots(existing, dateKey(new Date(now))):undefined;
    const limit=busySlots?.remaining??weekSessions;
    const prefs=readPlanPreferences(userId);
    if (Object.values(availability).some(w=>w.enabled&&(!validTime(w.start)||!validTime(w.end)||w.start>=w.end))) {
      setWeekNotice("Enter a start time before the end time for each available window."); return;
    }
    writePlanPreferences(userId,{...prefs,availability});
    const next=realisticPlan({subjects:planSubjects, existing, exams:runway, now, availability, duration:weeklyMinutes, limit, before:busySlots?.before, adjustment:prefs.adjustment});
    setSwapped([]);
    setWeekDraft(next);
    setWeekNotice(next.length ? "Review the suggested sessions below. Nothing has been added yet." :
      !planSubjects.length ? "All your saved subjects are paused this week." :
      busySlots && !limit ? "You’ve already planned at least two sessions this week. Nothing extra was added." :
      busy ? "No spare slot before Monday. It’s fine to leave this week as it is." :
      "No free slots in your available windows in the next seven days.");
  }
  function swapSession(slot:Suggestion) {
    if(!weekDraft)return;
    const keep=weekDraft.filter(row=>row!==slot), exclude=[...swapped,slot.date+slot.time];
    const now=Date.now(), existing=snapshot(storageKey(userId));
    const [replacement]=realisticPlan({subjects:planSubjects, existing, exams:runway, now, availability, duration:weeklyMinutes,
      limit:1,before:busy?busyWeekSlots(existing,dateKey(new Date(now))).before:undefined,
      adjustment:readPlanPreferences(userId).adjustment, exclude,keep});
    if(!replacement){setWeekNotice("No other slot fits your availability. Your original suggestion is still here.");return;}
    setSwapped(exclude);
    setWeekDraft([...keep,replacement].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)));
    setWeekNotice("Suggestion swapped. Nothing has been added yet.");
  }
  function addWeek(now:number,single?:Suggestion) {
    const chosen=single?[single]:weekDraft;
    if(!chosen?.length) return;
    const existing=snapshot(storageKey(userId));
    const busySlots=busy?busyWeekSlots(existing,dateKey(new Date(now))):undefined;
    if(chosen.length>(busySlots?.remaining??weekSessions)||chosen.some(e=>e.duration>weeklyMinutes||pausedPaths.includes(e.subjectKey??"")||Boolean(busySlots&&e.date>=busySlots.before))){setWeekDraft(null);setWeekNotice("Your week settings changed. Build a fresh preview.");return;}
    if(chosen.some(slot=>!allowedSlot(slot,availability,runway,existing,now))) {
      setWeekDraft(null);setWeekNotice("Your calendar changed. Build a fresh preview to avoid overlaps.");return;
    }
    const additions=chosen.map(({ date,time,duration,title,subjectKey })=>({date,time,duration,title,subjectKey,id:crypto.randomUUID()}));
    if(persist([...existing,...additions],`${additions.length} sessions added to your plan.`)){
      const prefs=readPlanPreferences(userId);
      if(prefs.adjustment)writePlanPreferences(userId,{availability:prefs.availability});
      setMonth(additions[0].date.slice(0,7));setSelected(additions[0].date);setWeekDraft(single?weekDraft?.filter(row=>row!==single)??null:null);
      setWeekNotice(additions.length===1?"Session added. You can edit or remove it from your planner.":`${additions.length} sessions added. You can edit or remove each one from your planner.`);
    }
  }
  const [calendarTopic,setCalendarTopic]=useState<{request:CoursePlanRequest;unit:CoursePlanUnit}>();
  function scheduleTopic(request:CoursePlanRequest, unit:CoursePlanUnit) {
    setView("month");setError("");setCalendarTopic(undefined);
    setDraft({id:crypto.randomUUID(),title:unit.title.slice(0,100),date:selected,time:"17:00",duration:25,subjectKey:request.course.path,planKey:coursePlanKey(request,unit),sourceHref:coursePlanLink(request,unit)});
  }
  return <section aria-labelledby={heading} className="space-y-4">
    <div className={frame+" flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"}>
      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-secondary"><CalendarDays size={14} aria-hidden /> Study plan</p>
        <h2 id={heading} className="mt-1 text-xl font-bold text-foreground">Make time for what matters</h2>
        <p className="mt-1 text-sm text-secondary">Schedule study sessions and add them to your own calendar. {busy && "Busy week: new suggestions use up to two 15-minute slots. Existing sessions stay put."}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {onToggleBusy && <button type="button" className={control} aria-pressed={busy} onClick={onToggleBusy}>Busy week</button>}
        {!calendarExport && entries.length>0 && <button type="button" onClick={()=>download(entries,subjects,"elevateu-study-plan.ics")} className={control}><Download size={15} aria-hidden /> Export plan (.ics)</button>}
        <button type="button" onClick={newSession} className={primary}><Plus size={16} aria-hidden /> New session</button>
      </div>
      <p className="basis-full text-xs text-secondary">Saved in this browser. Google Calendar links and .ics files for Apple Calendar make copies, not a live sync.</p>
    </div>
    <CoursePlanChoices request={coursePlan} userId={userId} entries={entries} openCalendar={(request,unit)=>{setCalendarTopic({request,unit});setView("month");document.getElementById("study-plan-calendar")?.focus();}}/>
    {calendarExport}
    <section className={frame+" space-y-3 p-4 sm:p-5"} aria-label="Spaced review">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="flex items-center gap-2 font-bold"><RefreshCw size={16} aria-hidden className="text-accent" /> Spaced review</h3>
          <p className="mt-1 max-w-xl text-sm text-secondary">Mark a study session done and the planner adds a 10-minute recall session. The first gap is 1 day, then 3, 7, 14 and 30 days after each completed review. Choose “Needs practice” to try again sooner.</p>
        </div>
        <label className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={autoReview} onChange={e=>changeAutoReview(e.target.checked)} className="size-4 accent-accent" /> Add reviews automatically</label>
      </div>
      {(due.length>0||nextReview) && <div className="flex flex-wrap items-center gap-2">
        {due.length>0 && <button type="button" className={control} onClick={()=>jumpToReview(due[0])}>{due.length} {due.length===1?"review":"reviews"} due</button>}
        {nextReview && <button type="button" className={control} onClick={()=>jumpToReview(nextReview)}>Next review: {format(nextReview.date,{day:"numeric",month:"short"})} · {nextReview.time}</button>}
      </div>}
      <p className="text-xs text-secondary">Existing sessions stay put. Turning this off stops new reviews, not ones already on your plan.</p>
    </section>
    <details className={frame+" px-4 sm:px-5"} onToggle={e=>{if(e.currentTarget.open&&!weekDraft)setAvailability(readPlanPreferences(userId).availability);}}>
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 py-3 text-sm font-bold"><Sparkles size={17} className="text-accent" aria-hidden /> Build my revision week <ChevronRight size={16} className="ml-auto text-accent" aria-hidden /></summary>
      <div className="space-y-3 pb-4">
        <p className="text-sm text-secondary">{busy ? "Keep this week to two planned sessions. Suggestions are 15 minutes or less, stop on Sunday and skip subjects you’ve paused." : "Spread revision across your saved subjects over the next seven days. The draft checks your saved planner and avoids exam days in Exam Runway. It does not read your external calendars."}</p>
        {savedSubjects.length ? <>
          <form onSubmit={previewWeek} className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              {(["school","weekend"] as const).map(kind=>{
                const label=kind==="school"?"School nights (Mon–Fri)":"Weekend";
                const updateWindow=(delta:Partial<Availability[typeof kind]>)=>{
                  const next={...availability,[kind]:{...availability[kind],...delta}};
                  setAvailability(next);setWeekDraft(null);setWeekNotice("");
                  if(Object.values(next).every(w=>validTime(w.start)&&validTime(w.end)&&w.start<w.end))writePlanPreferences(userId,{...readPlanPreferences(userId),availability:next});
                };
                return <fieldset key={kind} className="rounded-xl border border-[var(--surface-border)] p-2">
                  <legend className="px-1 text-sm font-semibold">{label}</legend>
                  <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={availability[kind].enabled} onChange={e=>updateWindow({enabled:e.target.checked})} /> Available</label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="min-w-0 text-sm">From<input aria-label={label+" from"} className={input} type="time" disabled={!availability[kind].enabled} required value={availability[kind].start} onChange={e=>updateWindow({start:e.target.value})}/></label>
                    <label className="min-w-0 text-sm">Until<input aria-label={label+" until"} className={input} type="time" disabled={!availability[kind].enabled} required value={availability[kind].end} onChange={e=>updateWindow({end:e.target.value})}/></label>
                  </div>
                </fieldset>;
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label className="min-w-0 space-y-1 text-sm font-medium">Session length<select className={input} value={weeklyMinutes} disabled={busy} onChange={e=>{setWeekMinutes(Number(e.target.value));setWeekDraft(null);setWeekNotice("");}}>{[15,25,45].map(n=><option key={n} value={n}>{n} min</option>)}</select></label>
              {!busy && <label className="min-w-0 space-y-1 text-sm font-medium">Sessions<select className={input} value={weekSessions} onChange={e=>{setWeekSessions(Number(e.target.value));setWeekDraft(null);setWeekNotice("");}}>{[2,3].map(n=><option key={n} value={n}>{n}</option>)}</select></label>}
            </div>
            <button type="submit" className={control}>Preview week</button>
          </form>
          <p role="status" className={weekNotice?"text-sm text-secondary":"sr-only"}>{weekNotice}</p>
          {Boolean(weekDraft?.length) && <>
            <ul aria-label="Suggested sessions" className="divide-y divide-[var(--surface-border)]">
              {weekDraft?.map(slot=><li key={slot.date} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2 text-sm">
                <strong className="min-w-0 break-words">{slot.title}</strong><span className="text-xs text-secondary">{format(slot.date,{weekday:"short",month:"short",day:"numeric"})} · {slot.time} · {slot.duration} min</span>
                <span className="basis-full text-xs text-secondary">{slot.reason}</span>
                <div className="mt-1 flex flex-wrap gap-2"><button type="button" className={control} onClick={()=>addWeek(Date.now(),slot)}>Accept session</button><button type="button" className={control} onClick={()=>swapSession(slot)}>Swap this slot</button></div>
              </li>)}
            </ul>
            <button type="button" onClick={()=>addWeek(Date.now())} className={primary}>Add sessions to my plan</button>
          </>}
        </> : <Link className="hub-link" href="/hub?view=subjects#browse-qualifications">Add a subject first</Link>}
      </div>
    </details>
    <p className={notice?"text-sm font-medium text-secondary":"sr-only"} role="status">{notice}</p>
    {error&&!draft&&<p role="alert" className="text-sm text-red-400">{error}</p>}
    {draft && <form onSubmit={save} className={frame+" space-y-3 p-4 sm:p-5"} aria-labelledby={formId}>
      <div className="flex items-center justify-between">
        <h3 id={formId} className="font-semibold">{entries.some(e=>e.id===draft.id)?"Edit session":"New study session"}</h3>
        <button type="button" className={control} onClick={()=>{setDraft(null);setError("");}} aria-label="Close session editor"><X size={15} aria-hidden /></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-medium">Session name<input autoFocus required maxLength={100} className={input} value={draft.title} placeholder="e.g. Biology: cell structure" onChange={e=>update({title:e.target.value})} /></label>
        <label className="space-y-1 text-sm font-medium">Subject<select className={input} value={draft.subjectKey??""} onChange={e=>update({subjectKey:e.target.value||undefined})}>
          <option value="">No subject</option>
          {draft.subjectKey&&!subjects.some(s=>s.key===draft.subjectKey)&&<option value={draft.subjectKey}>{draft.planKey?"Course topic":"Previously saved subject"}</option>}
          {subjects.map(s=><option value={s.key} key={s.key}>{s.label}</option>)}
        </select></label>
        <label className="space-y-1 text-sm font-medium">Date<input type="date" required className={input} value={draft.date} onChange={e=>update({date:e.target.value})} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0 space-y-1 text-sm font-medium">Start time<input type="time" required className={input} value={draft.time} onChange={e=>update({time:e.target.value})} /></label>
          <label className="min-w-0 space-y-1 text-sm font-medium">Minutes<input type="number" min={5} max={480} required className={input} value={draft.duration||""} onChange={e=>update({duration:e.target.valueAsNumber||0})} /></label>
        </div>
      </div>
      <label className="flex min-h-10 items-center gap-2 text-sm font-medium"><input type="checkbox" className="size-4 accent-accent" checked={!draft.noReview} onChange={e=>update({noReview:e.target.checked?undefined:true})} /> Add a follow-up review when I finish</label>
      {error&&<p role="alert" className="text-sm text-red-400">{error}</p>}
      <button type="submit" className={primary}>Save session</button>
    </form>}
    <div id="study-plan-calendar" tabIndex={-1} className={"grid gap-4 "+(view==="month"?"xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]":"")}>
      <div className={frame+" min-w-0 p-3 sm:p-4"}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 aria-live="polite" className="text-base font-bold">{monthName}</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <button className={control} type="button" aria-label="Previous month" onClick={()=>moveMonth(-1)}><ChevronLeft size={15} aria-hidden /></button>
            <button className={control} type="button" onClick={()=>{setSelected(today);setMonth(today.slice(0,7));}}>Today</button>
            <button className={control} type="button" aria-label="Next month" onClick={()=>moveMonth(1)}><ChevronRight size={15} aria-hidden /></button>
          </div>
          <div aria-label="Planner view" className="flex flex-wrap gap-1.5">
            <button className={control+(view==="month"?" text-accent!":"")} aria-pressed={view==="month"} type="button" onClick={()=>setView("month")}>Month</button>
            <button className={control+(view==="agenda"?" text-accent!":"")} aria-pressed={view==="agenda"} type="button" onClick={()=>setView("agenda")}>Agenda</button>
          </div>
        </div>
        {view==="month" && <>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-secondary">{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=><span key={d}>{d}</span>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {calendarDays(month).map(date=>{
              const count=entries.filter(e=>e.date===date).length;
              const active=date===selected;
              const current=date.startsWith(month);
              return <button key={date} type="button" aria-label={format(date,{weekday:"long",day:"numeric",month:"long",year:"numeric"})+(count?", "+count+(count===1?" session":" sessions"):"")} aria-pressed={active} aria-current={date===today?"date":undefined} onClick={()=>{setSelected(date);if(!current)setMonth(date.slice(0,7));}} className={"flex min-h-10 min-w-0 flex-col items-center justify-center rounded-lg border px-0.5 text-xs sm:min-h-14 sm:text-sm "+(active?"border-accent bg-accent/15 font-bold text-foreground":current?"border-[var(--surface-border)] text-foreground hover:bg-[var(--surface-strong)]":"border-transparent text-secondary opacity-65 hover:opacity-100")}>
                {Number(date.slice(-2))}{count>0&&<span className="mt-0.5 rounded-full bg-accent/20 px-1 text-[10px] font-semibold text-foreground">{count}</span>}
              </button>;
            })}
          </div>
        </>}
      </div>
      <div className={frame+" min-w-0 p-4"}>
        <h3 aria-live="polite" className="font-bold">{view==="month"?dateName:monthName+" agenda"}</h3>
        {view==="month"&&calendarTopic&&<div className="mt-3 space-y-2 rounded-xl border border-accent p-3">
          <p className="text-sm">Pick a day on the calendar for <strong>{calendarTopic.unit.title}</strong>.</p>
          <button type="button" className={primary} onClick={()=>scheduleTopic(calendarTopic.request,calendarTopic.unit)}>Choose a time on {dateName}</button>{" "}
          <button type="button" className={control} onClick={()=>setCalendarTopic(undefined)}>Cancel</button>
        </div>}
        {visible.length===0 ? <div className="mt-4 space-y-2 rounded-xl border border-dashed border-[var(--surface-border-strong)] p-4 text-sm text-secondary">
          <p>No sessions planned {view==="month"?"for this day":"this month"}.</p><button type="button" onClick={newSession} className="min-h-9 font-semibold text-accent hover:underline">Add a session</button>
        </div> : <ul className="mt-3 space-y-2">
          {visible.map(entry=>{
            const subject=subjects.find(s=>s.key===entry.subjectKey)?.label;
            return <li key={entry.id} id={"plan-entry-"+entry.id} tabIndex={-1} className="space-y-2 rounded-xl border border-[var(--surface-border)] p-3">
              <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="break-words font-semibold">{entry.title}</h4>
                  {entry.sourceHref&&<Link href={entry.sourceHref} className="hub-link mt-1 text-xs">Open course topic</Link>}
                  {entry.reviewStage!==undefined&&<p className="text-xs font-medium text-accent">Spaced review · Try from memory first</p>}
                  <p className="text-xs text-secondary">{entry.status==="done"?"Done":entry.status==="skipped"?"Skipped":entry.status==="moved"?"Moved":"Planned"}{entry.movedFrom ? " · moved from "+format(entry.movedFrom,{day:"numeric",month:"short"}) : ""}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-secondary"><Clock3 size={13} aria-hidden />{view==="agenda"&&format(entry.date,{day:"numeric",month:"short"})+" · "}{entry.time} · {entry.duration} min{subject&&" · "+subject}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button className={control} type="button" aria-label={"Edit "+entry.title} onClick={()=>{setDraft(entry);setError("");setRemove(null);}}><Pencil size={14} aria-hidden /></button>
                  <button className={control} type="button" aria-label={"Delete "+entry.title} onClick={()=>setRemove(entry.id)}><Trash2 size={14} aria-hidden /></button>
                </div>
              </div>
              {remove===entry.id ? <div className="flex flex-wrap items-center gap-2"><p className="basis-full text-sm">Delete this study session?</p><button className={control} type="button" onClick={()=>{if(persist(snapshot(storageKey(userId)).filter(e=>e.id!==entry.id),"Study session deleted.")){setRemove(null);if(draft?.id===entry.id)setDraft(null);}}}>Delete session</button><button className={control} type="button" onClick={()=>setRemove(null)}>Keep session</button></div> :
                <div className="flex flex-wrap gap-2">{entry.status==="done"||entry.status==="skipped" ? <button className={control} type="button" onClick={()=>mark(entry,entry.movedFrom?"moved":"planned")}>Reopen</button> : <><button className={control} type="button" onClick={()=>mark(entry,"done")}>Mark done</button>{entry.reviewStage!==undefined&&autoReview&&!entry.noReview&&!entry.reviewHandled&&<button className={control} type="button" onClick={()=>mark(entry,"done",true)}>Needs practice</button>}<button className={control} type="button" onClick={()=>mark(entry,"skipped")}>Skip</button><button className={control} type="button" onClick={()=>{setDraft(entry);setError("");setRemove(null);}}>Move</button></>}{entry.status!=="done"&&entry.status!=="skipped"&&<><DocumentLink className={control} href={googleCalendarUrl(entry,subject)}>Google Calendar <ExternalLink size={12} aria-hidden /></DocumentLink><button className={control} type="button" onClick={()=>download([entry],subjects,"elevateu-study-session.ics")}>Apple / .ics <Download size={13} aria-hidden /></button></>}</div>}
            </li>;
          })}
        </ul>}
      </div>
    </div>
  </section>;
}
