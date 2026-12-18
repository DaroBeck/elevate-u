"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Pencil, Plus, X } from "lucide-react";
import { useCallback, useState, useSyncExternalStore, type FormEvent } from "react";
import data from "@/lib/examRunway2027.json";
import { examRouteHref, applyExamRoutesToRunway, examRoutePaperCodes, meiCodes, type ExamRoutes } from "@/lib/myExamRoute";
import { useExamRoutes } from "@/lib/myExamRouteBrowser";
import { cleanExam, emptyRunway, examDaysLeft, examPrep, finalWeek, mergeRunway, nominalBoardTime, parseRunway, personalTimingChanged, restoreBoardExam, runwayOrigin, type BoardExam, type Exam, type Runway } from "@/lib/examRunway";
import { dayAt } from "@/lib/studyPlanner";
import { slotsOverlap } from "@/lib/revisionGuide";
import type { StudySubject } from "@/lib/studyWorkspace";
import { TopicReadiness } from "./TopicReadiness";
import { ExamTimetableTools } from "./ExamTimetableTools";
import { nextTopic } from "@/lib/topicReadiness";
import { addPrepSessions, usePlannerEntries } from "./StudyPlanner";

const changed="elevateu:runway-changed";
const key=(id:string)=>"elevateu:exam-runway:v1:"+id;
const rows=data.exams as BoardExam[];
const sources:Record<string,string>=data.sources;
const cache=new Map<string,{raw:string|null;value:Runway}>();
const input="min-h-11 w-full min-w-0 rounded-xl border border-[var(--surface-border-strong)] bg-primary px-3 py-2 text-base";
const section="hub-card p-4 sm:p-5";
function subscribe(fn:()=>void) {
  window.addEventListener("storage",fn);window.addEventListener(changed,fn);
  return ()=>{window.removeEventListener("storage",fn);window.removeEventListener(changed,fn);};
}
function read(userId:string) {
  try{
    const raw=localStorage.getItem(key(userId)), previous=cache.get(userId);
    if(previous&&previous.raw===raw)return previous.value;
    const value=parseRunway(raw);cache.set(userId,{raw,value});return value;
  }catch{return emptyRunway;}
}
function useRunway(userId:string) {
  const snapshot=useCallback(()=>read(userId),[userId]);
  return useSyncExternalStore(subscribe,snapshot,()=>emptyRunway);
}
function update(userId:string, transform:(state:Runway)=>Runway) {
  try{
    localStorage.setItem(key(userId),JSON.stringify(transform(read(userId))));
    window.dispatchEvent(new Event(changed));return true;
  }catch{return false;}
}
const headingDate=(date:string)=>dayAt(date).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
const countdown=(days:number)=>days===0?"Today":days===1?"Tomorrow":`In ${days} days`;
const originLabel={board:"Official board timetable",adjusted:"School / personal adjustment",manual:"Manual entry"};
type Matched = ReturnType<typeof mergeRunway>[number];
function dateAndTime({exam,official}:Matched) {
  if(exam.time)return `${headingDate(exam.date)} · ${exam.time}${official?" (your time)":""}`;
  if(official&&exam.date===official.date)return `${headingDate(exam.date)} · ${nominalBoardTime(official)} UK (${official.session}, published start)`;
  return `${headingDate(exam.date)} · Time not set`;
}
function matching(state:Runway, subjects:readonly StudySubject[], preferences:ExamRoutes) {
  const paths=subjects.map(s=>s.path);
  return mergeRunway(applyExamRoutesToRunway(state,rows,preferences,paths),rows,paths);
}
export function useQuickRunway(userId:string, subjects:readonly StudySubject[]) {
  const state=useRunway(userId);
  const preferences=useExamRoutes(userId);
  return {runway:matching(state,subjects,preferences),confidence:state.confidence};
}
export function RunwayTeaser({userId,subjects,today}:{userId:string;subjects:readonly StudySubject[];today:string}) {
  const state=useRunway(userId);
  const preferences=useExamRoutes(userId);
  const next=matching(state,subjects,preferences).find(r=>r.exam.date>=today);
  return <Link className="hub-shortcut" href="/hub?view=exams">
    <CalendarDays className="size-5 shrink-0 text-accent" aria-hidden="true" />
    <span className="min-w-0 flex-1">
      <strong className="block text-sm">Exam Runway</strong>
      <span className="mt-0.5 block break-words text-xs text-secondary">{next?`${countdown(examDaysLeft(next.exam.date,today))} · ${next.exam.title}`:"See your timetable and build a final-week revision plan."}</span>
    </span>
    <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
  </Link>;
}
export function ExamRunway({userId,subjects,today,now,calendarExport}:{userId:string;subjects:readonly StudySubject[];today:string;now:number;calendarExport?:React.ReactNode}) {
  const state=useRunway(userId);
  const preferences=useExamRoutes(userId);
  const planner=usePlannerEntries(userId);
  const [draft,setDraft]=useState<Exam|null>(null);
  const [draftOfficial,setDraftOfficial]=useState(false);
  const [message,setMessage]=useState("");
  const [editingPlan,setEditingPlan]=useState<string>();
  const [prepTime,setPrepTime]=useState("17:00");
  const paths=new Set(subjects.map(s=>s.path));
  const routedPaths=subjects.filter(s=>Object.hasOwn(meiCodes,s.path)&&examRoutePaperCodes(s.path,preferences[s.path]));
  const exams=matching(state,subjects,preferences);
  const upcoming=exams.filter(r=>r.exam.date>=today), earlier=exams.filter(r=>r.exam.date<today);
  const available=rows.filter(r=>r.date>=today&&paths.has(r.subjectPath));
  const optional=available.filter(r=>r.optional&&!routedPaths.some(s=>s.path===r.subjectPath));
  const unmatched=subjects.filter(s=>!available.some(row=>row.subjectPath===s.path));
  const hiddenCount=available.filter(r=>state.hidden.includes(r.id)).length;
  const next=upcoming[0];
  const optionalSubjects=subjects.map(subject=>({
    subject, choices:optional.filter(row=>row.subjectPath===subject.path),
  })).filter(group=>group.choices.length>0);
  function write(transform:(before:Runway)=>Runway, success=""){
    const ok=update(userId,transform);setMessage(ok?success:"Couldn’t save this change in this browser.");return ok;
  }
  function startForm(match?:Matched){
    setDraftOfficial(Boolean(match?.official));
    setDraft(match?{...match.exam}:{id:crypto.randomUUID(),title:"",date:today,done:[]});
    setMessage("");
  }
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const published=rows.find(r=>r.id===draft?.id);
    const value=cleanExam(draft&&{...draft,detailsEdited:draftOfficial&&personalTimingChanged(draft,published)});
    if(!value){setMessage("Enter an exam name, a valid date and an optional start time.");return;}
    if(write(previous=>{
      const source=draftOfficial?"overrides":"manual";
      return {...previous,[source]:[...previous[source].filter(e=>e.id!==value.id),value]};
    },"Exam saved."))setDraft(null);
  }
  function tick(match:Matched, task:string, checked:boolean){
    write(prev=>{
      const source=match.official?"overrides":"manual";
      const exam=prev[source].find(x=>x.id===match.exam.id)??match.exam;
      const done=checked?[...new Set([...exam.done,task])]:exam.done.filter(x=>x!==task);
      return {...prev,[source]:[...prev[source].filter(x=>x.id!==exam.id),{...exam,done}]};
    });
  }
  function addPlan(exam:Exam, priorityTopic?:string){
    const draft=finalWeek(exam,today,prepTime,priorityTopic);
    const added=addPrepSessions(userId,draft,now);
    setMessage(added<0?"Couldn’t save these sessions in this browser.":added===0?"No free future sessions at that time. Try a different start time.":`${added} ${added===1?"session":"sessions"} added to your Study Plan.`);
  }
  function examCard(match:Matched) {
    const {exam,official}=match;
    const origin=runwayOrigin(match);
    const boardSubject=subjects.find(s=>s.path===exam.subjectPath);
    const priority=nextTopic(official,state.confidence)?.[1];
    const prep=editingPlan===exam.id?finalWeek(exam,today,prepTime,priority):[];
    const startsAfterNow=(slot:typeof prep[number])=>+new Date(slot.date+"T"+slot.time)>now;
    return <li key={exam.id} className={section}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-accent">{originLabel[origin]}{boardSubject?` · ${boardSubject.level} · ${boardSubject.board}`:""}</p>
          <h3 className="mt-1 break-words text-lg font-bold">{exam.title}</h3>

        </div>
        <button className="hub-soft" type="button" onClick={()=>startForm(match)} aria-label={`Edit ${exam.title}`}><Pencil className="size-4" aria-hidden="true" /> Edit</button>
      </div>
      <dl aria-label="Personal exam-day card" className="mt-3 grid min-w-0 gap-2 sm:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-[var(--surface-border)] px-3 py-2">
          <dt className="text-xs font-bold">Official exam board</dt>
          <dd className="mt-1 break-words text-sm text-secondary">{official ? <><span className="block">{headingDate(official.date)} · {official.session} · {nominalBoardTime(official)} UK published start</span><span className="block text-xs">{official.codes.join(" / ")} · <DocumentLink className="font-semibold text-accent underline" href={sources[official.source]}>Official timetable</DocumentLink></span></> : "No linked board timetable."}</dd>
        </div>
        <div className="min-w-0 rounded-xl border border-[var(--surface-border)] px-3 py-2">
          <dt className="text-xs font-bold">School details</dt>
          <dd className="mt-1 break-words text-sm text-secondary">
            {exam.school ? <>{exam.school.venue&&<span className="block">Room / venue: {exam.school.venue}</span>}{exam.school.seat&&<span className="block">Seat: {exam.school.seat}</span>}{exam.school.arrival&&<span className="block">Arrive by {exam.school.arrival}</span>}</> : "No room, seat or arrival time entered."}
            <span className="block text-xs">Check with your school or exam centre.</span>
          </dd>
        </div>
        <div className="min-w-0 rounded-xl border border-[var(--surface-border)] px-3 py-2">
          <dt className="text-xs font-bold">Your timetable entry</dt>
          <dd className="mt-1 break-words text-sm text-secondary">{origin==="board"?"Using the published board date and time.":<>{dateAndTime(match)}<span className="block text-xs">{official?"Your edit, used for countdown and export.":"Added by you. It isn’t a verified board entry."}</span></>}</dd>
        </div>
      </dl>
      <details className="mt-3 border-t border-[var(--surface-border)] pt-1">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold"><Check className="size-4 text-accent" aria-hidden="true" /> Paper checklist <span className="text-xs font-normal text-secondary">{exam.done.length} / {examPrep.length}</span></summary>
        <div className="grid gap-1 pb-2 sm:grid-cols-2">
          {examPrep.map(([id,label])=><label key={id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--surface-border)] px-2 text-xs">
            <input type="checkbox" className="size-4 shrink-0 accent-accent" checked={exam.done.includes(id)} onChange={e=>tick(match,id,e.target.checked)} />{label}
          </label>)}
        </div>
      </details>
      {official && <TopicReadiness exam={official} ratings={state.confidence} setRating={(key,value)=>write(prev=>{
        const confidence={...prev.confidence};
        if(value)confidence[key]=value;
        else delete confidence[key];
        return {...prev,confidence};
      })} />}
      <div className="flex flex-wrap gap-2">
        {exam.date>today && <button className="hub-soft" type="button" aria-expanded={editingPlan===exam.id} onClick={()=>setEditingPlan(editingPlan===exam.id?undefined:exam.id)}>Final-week plan</button>}
        {exam.subjectPath && <Link className="hub-link min-h-11 px-2" href={exam.subjectPath+"/past-papers"}>Past papers <ArrowRight className="size-4" aria-hidden="true" /></Link>}
      </div>
      {editingPlan===exam.id && <section className="mt-3 rounded-xl border border-[var(--surface-border)] p-3">
        <h4 className="font-semibold">Your final week</h4>
        <p className="my-1 text-xs text-secondary">Preview the sessions below. Adding them skips clashes and sessions whose start time has already passed.</p>
        <label className="my-2 block max-w-44 text-xs font-semibold">Preferred start<input type="time" className={input} value={prepTime} onChange={e=>setPrepTime(e.target.value)} /></label>
        {prep.length ? <ul className="mb-2 divide-y divide-[var(--surface-border)]">{prep.map(slot=>{
          const busy=planner.some(e=>slotsOverlap(slot,e)), past=!startsAfterNow(slot);
          return <li key={slot.date} className="py-2 text-sm"><strong>{slot.title.split(" · ")[0]}</strong><p className="text-xs text-secondary">{headingDate(slot.date)} · {slot.time} · {slot.duration} min{busy?" · Already booked":past?" · Start time passed":""}</p></li>;
        })}</ul> : <p className="mb-2 text-sm text-secondary">Choose a valid time to see suggested sessions.</p>}
        <button className="hub-primary" type="button" disabled={!prep.some(slot=>startsAfterNow(slot)&&!planner.some(e=>slotsOverlap(slot,e)))} onClick={()=>addPlan(exam,priority)}>Add to Study Plan</button>
        <Link className="hub-link ml-2" href="/hub?view=plan">Open Study Plan <ArrowRight className="size-4" aria-hidden="true" /></Link>
        {message && <p className="mt-2 text-xs text-secondary">{message}</p>}
      </section>}
    </li>;
  }
  return <div className="space-y-4">
    <header className="hub-hero">
      <p className="text-xs font-bold uppercase tracking-wider text-brain">Your exam timetable</p>
      <h2 className="mt-1 text-3xl font-extrabold">Exam Runway</h2>
      {state.auto && routedPaths.length>0 && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 rounded-xl border border-[var(--surface-border)] p-3 text-sm">
        <span className="font-semibold">Using your saved exam routes:</span>
        {routedPaths.map(subject=><Link key={subject.path} href={examRouteHref(subject.path)} className="text-accent underline">{subject.name}</Link>)}
      </div>}
      {state.auto && optionalSubjects.length>0 && <section aria-labelledby="runway-optional" className="mt-3 rounded-xl border border-[var(--surface-border)] bg-primary-light p-3">
        <h3 id="runway-optional" className="text-sm font-bold">Choose your optional papers</h3>
        <p className="mt-1 text-xs text-secondary">Check the modules on your school timetable. Until selected, optional papers won’t appear in your countdown or calendar. Compulsory papers stay included.</p>
        {optionalSubjects.map(({subject,choices})=>{
          const count=choices.filter(row=>state.selected.includes(row.id)&&!state.hidden.includes(row.id)).length;
          return <fieldset key={subject.path} className="mt-2 min-w-0 border-t border-[var(--surface-border)]">
            <legend className="py-2 text-sm font-semibold">{subject.name} · {subject.level} · {subject.board} · {count?count+" selected":"Not chosen yet"}</legend>
            <div className="grid gap-1 sm:grid-cols-2">{choices.map(o=><label key={o.id} className="flex min-h-11 cursor-pointer items-center gap-2 text-xs">
              <input type="checkbox" className="size-4 shrink-0 accent-accent" checked={state.selected.includes(o.id)&&!state.hidden.includes(o.id)} onChange={e=>{
                const checked=e.target.checked;
                write(s=>({...s,selected:checked?[...new Set([...s.selected,o.id])]:s.selected.filter(x=>x!==o.id),hidden:s.hidden.filter(x=>x!==o.id)}));
              }} />
              <span>{o.codes.join(" / ")} · {o.title.split(" · ").at(-1)}<span className="block text-secondary">{headingDate(o.date)} · {o.session}</span></span>
            </label>)}</div>
          </fieldset>;
        })}
      </section>}
      {next ? <p className="mt-2 break-words text-sm text-secondary"><strong className="mr-2 text-foreground">{countdown(examDaysLeft(next.exam.date,today))}</strong>{next.exam.title} · {dateAndTime(next)} <span className="block text-xs">{originLabel[runwayOrigin(next)]}</span></p> : <p className="mt-2 text-sm text-secondary">See what’s coming up, tick off each paper’s preparation, and make a final-week plan.</p>}
      <button type="button" className="hub-primary mt-3" onClick={()=>startForm()}><Plus className="size-4" aria-hidden="true" /> Add exam manually</button>
      <ExamTimetableTools entries={upcoming} hideCalendar={Boolean(calendarExport)} />
    </header>
    {calendarExport}
    <section className={section}>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold"><input type="checkbox" className="size-4 accent-accent" checked={state.auto}
        onChange={e=>write(s=>({...s,auto:e.target.checked}))} /> Automatically show exams for subjects on my desk</label>
      <p className="text-sm text-secondary">Verified May/June 2027 entries from AQA, OCR and Pearson Edexcel appear for matching courses. These aren’t proof you’re entered. For UK exams, the published time is shown; check your school’s timetable for the actual start, clashes, and room.</p>
      {hiddenCount>0 && <button className="hub-link mt-1" type="button" onClick={()=>write(s=>({...s,hidden:[]}),"Hidden board exams restored.")}>Restore hidden exams ({hiddenCount})</button>}
      {unmatched.length>0 && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">{unmatched.length} saved {unmatched.length===1?"course has":"courses have"} no automatic dates</summary><ul className="list-disc space-y-1 pl-5 text-xs text-secondary">{unmatched.map(s=><li key={s.path}>{s.name} · {s.level} · {s.board}</li>)}</ul></details>}
      {!subjects.length && <Link className="hub-link mt-1" href="/hub?view=subjects#browse-qualifications">Add your subjects <ArrowRight className="size-4" aria-hidden="true" /></Link>}

    </section>
    <p role="status" className={message?"text-sm text-secondary":"sr-only"}>{message}</p>
    {draft && <form onSubmit={save} className={section+" space-y-3"} aria-label={draftOfficial?"Edit board exam":"Edit manual exam"}>
      <div className="flex items-center justify-between"><h3 className="font-bold">{draftOfficial?"Adjust a board exam":"Your exam details"}</h3><button type="button" className="hub-soft" aria-label="Cancel exam editor" onClick={()=>setDraft(null)}><X className="size-4" aria-hidden="true" /></button></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold">Exam name<input className={input} autoFocus required maxLength={100} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="e.g. Biology Paper 1" /></label>
        <label className="grid gap-1 text-xs font-semibold">Subject<select className={input} value={draft.subjectPath??""} disabled={draftOfficial} onChange={e=>setDraft({...draft,subjectPath:e.target.value||undefined})}>
          <option value="">No subject selected</option>
          {draft.subjectPath&&!paths.has(draft.subjectPath)&&<option value={draft.subjectPath}>Previously saved subject</option>}
          {subjects.map(s=><option value={s.path} key={s.path}>{s.name} · {s.level} · {s.board}</option>)}</select></label>
        <label className="grid gap-1 text-xs font-semibold">Exam date<input type="date" className={input} required value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})} /></label>
        <label className="grid gap-1 text-xs font-semibold">Your actual start time (optional)<input type="time" className={input} value={draft.time??""} onChange={e=>setDraft({...draft,time:e.target.value||undefined})} /></label>
      </div>
      <fieldset className="rounded-xl border border-[var(--surface-border)] p-3">
        <legend className="px-1 text-sm font-bold">School details (optional)</legend>
        <p className="mb-2 text-xs text-secondary">Copy these from your school timetable. They don’t change the published date or your exported start time.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="grid min-w-0 gap-1 text-xs font-semibold">Room or venue<input className={input} maxLength={80} value={draft.school?.venue??""} onChange={e=>setDraft({...draft,school:{...draft.school,venue:e.target.value}})} /></label>
          <label className="grid min-w-0 gap-1 text-xs font-semibold">Seat<input className={input} maxLength={24} value={draft.school?.seat??""} onChange={e=>setDraft({...draft,school:{...draft.school,seat:e.target.value}})} /></label>
          <label className="grid min-w-0 gap-1 text-xs font-semibold">Arrive by<input className={input} type="time" value={draft.school?.arrival??""} onChange={e=>setDraft({...draft,school:{...draft.school,arrival:e.target.value}})} /></label>
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2"><button type="submit" className="hub-primary">Save exam</button>
        {draftOfficial && draft.detailsEdited && <button type="button" className="hub-soft" onClick={()=>{if(write(s=>restoreBoardExam(s,draft.id),"Official timetable details restored."))setDraft(null);}}>Use official date and time</button>}
        {draftOfficial ? <button type="button" className="hub-soft" onClick={()=>{if(write(s=>({...s,hidden:[...new Set([...s.hidden,draft.id])]}),"Board exam hidden. You can restore it above."))setDraft(null);}}>Hide this board exam</button> :
          state.manual.some(e=>e.id===draft.id) && <button type="button" className="hub-soft" onClick={()=>{if(window.confirm("Remove this exam from your timetable?")&&write(s=>({...s,manual:s.manual.filter(e=>e.id!==draft.id)}),"Exam removed."))setDraft(null);}}>Remove exam</button>}
      </div>
    </form>}
    <section aria-labelledby="runway-upcoming">
      <h3 id="runway-upcoming" className="mb-2 font-bold">Upcoming exams · {upcoming.length}</h3>
      {upcoming.length ? <ul className="grid gap-3">{upcoming.map(examCard)}</ul> : <p className={section+" text-sm text-secondary"}>No upcoming exams yet. Save a matching subject or add a date manually.</p>}
    </section>
    {earlier.length>0 && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">Past exams · {earlier.length}</summary><ul className="grid gap-3">{earlier.map(examCard)}</ul></details>}
  </div>;
}
