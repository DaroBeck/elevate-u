"use client";

import Link from "next/link";
import { CalendarCheck, CalendarPlus, ChevronLeft, ChevronRight, Coffee, Repeat2, Plus, Pencil, Pause, Play, Check, Circle } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { addPrepSessions, usePlannerEntries } from "@/components/hub/StudyPlanner";
import { parsePlanner } from "@/lib/studyPlanner";
import { plannerStorageKey } from "@/lib/plannedStudy";
import type { StudySubject } from "@/lib/studyWorkspace";
import { cleanRoutine,markRoutineSelf,moveRoutineDate,routineDate,routineDrafts,routineOccurrence,routinePatternLabel,routineWeekDates,routineWeekdays,routineWeekStart,type StudyRoutine,type RoutinePattern,type RoutineOccurrence } from "@/lib/studyRoutines";
import { readStudyRoutines,updateStudyRoutines,useStudyRoutines } from "@/lib/studyRoutineStorage";
import "./study-life-notes.css";

type FormState={id?:string;title:string;subjectPath:string;minutes:string;time:string;startDate:string;kind:RoutinePattern["kind"];interval:string;weekdays:number[];paused:boolean};
const fresh=(today:string):FormState=>({title:"",subjectPath:"",minutes:"20",time:"17:00",startDate:today,kind:"weekly",interval:"1",weekdays:[0,1,2,3,4],paused:false});
function editForm(row:StudyRoutine):FormState{return{id:row.id,title:row.title,subjectPath:row.subjectPath??"",minutes:String(row.minutes),time:row.time,startDate:row.startDate,kind:row.pattern.kind,interval:String(row.pattern.interval),weekdays:row.pattern.kind==="weekly"?row.pattern.weekdays:[0,1,2,3,4],paused:row.paused};}
const formatDate=(date:string)=>new Date(date+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"});
const statusNames:Record<RoutineOccurrence["state"],string>={done:"Completed in plan","self-reported":"Self-reported done",rest:"Rest day",off:"Not scheduled",paused:"Paused",scheduled:"In planner",upcoming:"Upcoming",due:"Due today",missed:"Not logged"};
const listTitle=(day:string)=>new Date(day+"T12:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"short"});

export function StudyRoutines({owner,subjects,examDates=[]}:{owner:string;subjects:readonly StudySubject[];examDates?:readonly string[]}){
  const [clock,setClock]=useState(()=>Date.now());
  useEffect(()=>{const interval=window.setInterval(()=>setClock(Date.now()),30_000);return ()=>window.clearInterval(interval);},[]);
  const state=useStudyRoutines(owner),entries=usePlannerEntries(owner),today=routineDate(clock);
  const [week,setWeek]=useState(()=>routineWeekStart(today));
  const [form,setForm]=useState<FormState>(),[feedback,setFeedback]=useState(""),[showPaused,setShowPaused]=useState(false),[selected,setSelected]=useState(today);
  const editorRef=useRef<HTMLFormElement>(null), editorKey=form?(form.id??"new"):"";
  useEffect(()=>{if(editorKey)editorRef.current?.querySelector<HTMLInputElement>("input")?.focus();},[editorKey]);
  const dates=routineWeekDates(week);
  const active=state.routines.filter(row=>!row.paused);
  const todays=active.map(routine=>({routine,outcome:routineOccurrence(state,routine,today,today,entries)})).filter(({outcome})=>!["off","rest","paused"].includes(outcome.state));
  const done=todays.filter(({outcome})=>outcome.state==="done"||outcome.state==="self-reported").length;
  const activeWeek=active.flatMap(routine=>dates.map(date=>routineOccurrence(state,routine,date,today,entries))).filter(row=>!["off","rest","paused"].includes(row.state));
  const planned=activeWeek.filter(row=>["done","self-reported","scheduled"].includes(row.state)).length;
  const names=Object.fromEntries(subjects.map(s=>[s.path,s.name]));
  const change=(fn:(current:typeof state)=>typeof state|undefined,success:string)=>setFeedback(updateStudyRoutines(owner,fn)?success:"Could not save. Check available browser storage.");
  function freshEntries(){try{return parsePlanner(localStorage.getItem(plannerStorageKey(owner))??"[]");}catch{return entries;}}
  function save(event:FormEvent){
    event.preventDefault();if(!form)return;
    const row=cleanRoutine({id:form.id??crypto.randomUUID(),title:form.title,subjectPath:form.subjectPath||undefined,time:form.time,minutes:Number(form.minutes),startDate:form.startDate,paused:form.paused,pattern:form.kind==="weekly"?{kind:form.kind,interval:Number(form.interval),weekdays:form.weekdays}:{kind:form.kind,interval:Number(form.interval)}});
    if(!row){setFeedback("Enter a valid name, time, duration and repeat pattern.");return;}
    if(updateStudyRoutines(owner,current=>!form.id&&current.routines.length>=100?undefined:{...current,routines:form.id?current.routines.map(item=>item.id===row.id?row:item):[...current.routines,row]})){setFeedback(form.id?"Routine updated. Existing calendar blocks remain unchanged.":"Routine created.");setForm(undefined);}
    else setFeedback("Couldn't save the routine. Maximum 100 routines.");
  }
  function plan(routine:StudyRoutine,targetDates:readonly string[],now:number){
    const current=readStudyRoutines(owner),realRoutine=current.routines.find(row=>row.id===routine.id);
    if(!realRoutine)return;
    const drafts=routineDrafts(current,realRoutine,targetDates,freshEntries(),now,examDates);
    if(!drafts.length){setFeedback("No future unscheduled occurrences outside known exam days at that start time. Choose a later date or time.");return;}
    const added=addPrepSessions(owner,drafts,now);
    setFeedback(added<0?"Couldn't save the calendar.":added===0?"These times conflict with classes or calendar events. Try a different start time.":added+" block"+(added===1?"":"s")+" added to your planner."+(added<drafts.length?" "+(drafts.length-added)+" conflicting blocks were not added.":""));
  }
  function selfReport(routine:StudyRoutine,date:string) {
    change(current=>markRoutineSelf(current,routine.id,date,Date.now(),freshEntries()),"Marked as self-reported done. No study time or XP was added.");
  }
  function selectWeek(delta:number){const next=moveRoutineDate(week,delta*7);setWeek(next);setSelected(next);}
  function restToggle(date:string){change(current=>({...current,restDates:current.restDates.includes(date)?current.restDates.filter(day=>day!==date):[...current.restDates,date]}),"Rest-day preference saved. Existing planner blocks are unchanged.");}

  return <div className="sl-life">
    <section className="sl-hero sl-routine-hero"><div><p className="sl-eyebrow"><Repeat2 size={16}/> Personal study habits</p><h2>Study routines</h2><p>Small, repeatable habits that fit your week. Plan when you want to study, take rest days, and pick up again without losing progress.</p></div><button className="sl-primary" onClick={()=>setForm(fresh(today))}><Plus size={17}/> New routine</button></section>
    <div className="sl-stats"><div className="hub-card"><span>Today’s routines</span><strong>{done} / {todays.length}</strong><small>Completed or self-reported</small></div><div className="hub-card"><span>Active habits</span><strong>{active.length}</strong><small>{state.routines.length-active.length} paused</small></div><div className="hub-card"><span>Week coverage</span><strong>{planned} / {activeWeek.length}</strong><small>Planned or done, excluding rest days</small></div></div>
    {form&&<form ref={editorRef} className="hub-card sl-panel sl-editor" onSubmit={save} aria-label={form.id?"Edit routine":"New routine"}>
      <header><h3>{form.id?"Edit routine":"Create a routine"}</h3><button type="button" className="sl-action" onClick={()=>setForm(undefined)}>Cancel</button></header>
      {!form.id&&<div className="sl-inline"><span className="sl-muted">Quick ideas</span>{["Read for pleasure","Vocabulary recall","Homework","Practice questions","Pre-reading"].map(title=><button type="button" className="sl-chip" key={title} onClick={()=>setForm({...form,title})}>{title}</button>)}</div>}
      <div className="sl-fields"><label>Routine name<input required maxLength={100} value={form.title} placeholder="Read 10 pages" onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Subject (optional)<select value={form.subjectPath} onChange={e=>setForm({...form,subjectPath:e.target.value})}><option value="">General</option>{subjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.level} · {s.board}</option>)}{form.subjectPath&&!subjects.some(s=>s.path===form.subjectPath)&&<option value={form.subjectPath}>Previously saved subject</option>}</select></label><label>Minutes<input required type="number" min={5} max={180} value={form.minutes} onChange={e=>setForm({...form,minutes:e.target.value})}/></label><label>Preferred start time<input type="time" required value={form.time} onChange={e=>setForm({...form,time:e.target.value})}/></label><label>Starts on<input required type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></label><label>Repeat<select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value as RoutinePattern["kind"],interval:"1"})}><option value="weekly">Selected weekdays</option><option value="every-days">Every N days</option></select></label><label>Repeat every ({form.kind==="weekly"?"weeks":"days"})<input type="number" required min={1} max={form.kind==="weekly"?8:28} value={form.interval} onChange={e=>setForm({...form,interval:e.target.value})}/></label></div>
      {form.kind==="weekly"&&<fieldset className="sl-weekday"><legend>Choose days</legend>{routineWeekdays.map((day,i)=><button type="button" key={day} aria-pressed={form.weekdays.includes(i)} className="sl-chip" onClick={()=>setForm({...form,weekdays:form.weekdays.includes(i)?form.weekdays.filter(x=>x!==i):[...form.weekdays,i]})}>{day}</button>)}</fieldset>}
      <p className="sl-muted">A routine is a reminder, not a booked calendar block. You choose whether to add each occurrence. Known exam days and calendar clashes are excluded.</p><button className="sl-primary" type="submit"><Check size={17}/> Save routine</button>
    </form>}
    <section className="hub-card sl-panel">
      <header><h3><Coffee size={19}/> Rest days</h3><span className="sl-muted">No penalties or catch-up debt</span></header>
      <fieldset className="sl-weekday"><legend>Weekly rest days</legend>{routineWeekdays.map((day,i)=><button type="button" key={day} className="sl-chip" aria-pressed={state.weeklyRest.includes(i)} onClick={()=>change(current=>({...current,weeklyRest:current.weeklyRest.includes(i)?current.weeklyRest.filter(x=>x!==i):[...current.weeklyRest,i]}),"Weekly rest days updated.")}>{day}</button>)}</fieldset>
      <p className="sl-muted">For one-off rest days select a date in the weekly view below. Rest settings affect routine suggestions, not existing calendar entries.</p>
    </section>
    <section className="hub-card sl-panel">
      <header><div><h3><CalendarCheck size={18}/> Weekly rhythm</h3><p className="sl-muted">{formatDate(dates[0])} – {formatDate(dates[6])}</p></div><div className="sl-inline"><button className="sl-action" aria-label="Previous week" onClick={()=>selectWeek(-1)}><ChevronLeft size={17}/></button><button className="sl-action" onClick={()=>{setWeek(routineWeekStart(today));setSelected(today);}}>This week</button><button className="sl-action" aria-label="Next week" onClick={()=>selectWeek(1)}><ChevronRight size={17}/></button></div></header>
      <div className="sl-date-strip" role="group" aria-label="Choose a day">{dates.map(date=><button className="sl-date" type="button" key={date} aria-pressed={selected===date} onClick={()=>setSelected(date)}><span>{routineWeekdays[dates.indexOf(date)]}</span><strong>{date.slice(-2)}</strong><small>{state.restDates.includes(date)||state.weeklyRest.includes(dates.indexOf(date))?"Rest":date===today?"Today":" "}</small></button>)}</div>
      <div className="sl-inline sl-day-detail"><strong>{listTitle(selected)}</strong><button className="sl-action" aria-pressed={state.restDates.includes(selected)} onClick={()=>restToggle(selected)}><Coffee size={15}/>{state.restDates.includes(selected)?"Remove one-off rest":"Mark one-off rest"}</button></div>
      <div className="sl-routine-list">
      {(showPaused?state.routines:active).map(routine=>{
        const selectedOccurrence=routineOccurrence(state,routine,selected,today,entries);
        const onWeek=dates.map(date=>routineOccurrence(state,routine,date,today,entries));
        return <article className="sl-habit" key={routine.id}>
          <div className="sl-habit-main"><div><h4>{routine.title}</h4><p>{names[routine.subjectPath??""]??"General"} · {routine.minutes} min · {routine.time} · {routinePatternLabel(routine.pattern)}</p></div><div className="sl-inline"><button className="sl-icon" aria-label={"Edit "+routine.title} onClick={()=>setForm(editForm(routine))}><Pencil size={15}/></button><button className="sl-icon" aria-label={(routine.paused?"Resume ":"Pause ")+routine.title} onClick={()=>change(current=>({...current,routines:current.routines.map(row=>row.id===routine.id?{...row,paused:!row.paused}:row)}),routine.paused?"Routine resumed.":"Routine paused; history kept.")}>{routine.paused?<Play size={15}/>:<Pause size={15}/>}</button></div></div>
          <div className="sl-habit-week" aria-label={routine.title+" week progress"}>{onWeek.map((outcome,i)=><button key={dates[i]} type="button" className={"sl-habit-dot sl-"+outcome.state} onClick={()=>setSelected(dates[i])} title={listTitle(dates[i])+": "+statusNames[outcome.state]} aria-label={routineWeekdays[i]+": "+statusNames[outcome.state]} aria-pressed={selected===dates[i]}>{outcome.state==="done"||outcome.state==="self-reported"?<Check size={16}/>:outcome.state==="rest"?<Coffee size={15}/>:outcome.state==="scheduled"?<CalendarCheck size={15}/>:<Circle size={13}/>}</button>)}</div>
          <div className="sl-inline sl-habit-actions"><span className={"sl-status sl-"+selectedOccurrence.state}>{statusNames[selectedOccurrence.state]}{selectedOccurrence.completedOn&&selectedOccurrence.completedOn!==selected?" · completed "+formatDate(selectedOccurrence.completedOn):""}</span>{selectedOccurrence.entry&&<Link className="sl-action" href={"/hub?view=plan&day="+encodeURIComponent(selectedOccurrence.entry.date)+"#plan-entry-"+encodeURIComponent(selectedOccurrence.entry.id)}>Open planned block</Link>}{["due","upcoming"].includes(selectedOccurrence.state)&&<button className="sl-action" onClick={()=>plan(routine,[selected],Date.now())}><CalendarPlus size={16}/> Plan this day</button>}{selected<=today&&["due","missed","scheduled"].includes(selectedOccurrence.state)&&<button className="sl-action" onClick={()=>selfReport(routine,selected)}>Mark personally done</button>}{selectedOccurrence.state==="self-reported"&&<button className="sl-action" onClick={()=>change(current=>({...current,completions:current.completions.filter(row=>row.routineId!==routine.id||row.date!==selected)}),"Self-reported completion removed.")}>Undo personal mark</button>}{!routine.paused&&<button className="sl-action" onClick={()=>plan(routine,dates,Date.now())}>Plan this week</button>}</div>
        </article>;
      })}
      {!(showPaused?state.routines:active).length&&<div className="sl-empty"><Repeat2 size={26}/><h4>{state.routines.length?"All routines are paused":"Build your first habit"}</h4><p>{state.routines.length?"You can still see their history. Show paused routines to resume one.":"Try one small, flexible action. Morning vocabulary or completing a few practice questions are good starting points."}</p><button className="sl-primary" onClick={()=>state.routines.length?setShowPaused(true):setForm(fresh(today))}>{state.routines.length?"Show paused":"Create a routine"}</button></div>}
      </div>
      {state.routines.some(row=>row.paused)&&<button className="sl-action" onClick={()=>setShowPaused(!showPaused)}>{showPaused?"Hide paused":"Show paused and history"}</button>}
      <p className="sl-muted">Solid green means an exact calendar block was marked complete. Outlined green means a personal check-in only; it does not create a timer log or reward.</p>
    </section>
    <section className="hub-card sl-panel sl-linked"><div><h3>Your habits, your quests</h3><p>Finishing a dated study block or recording a qualifying real focus session counts toward existing quest goals. Personal check-ins remain private and never create XP on their own.</p></div><div className="sl-inline"><Link className="sl-action" href="/hub?view=plan">Open planner</Link><Link className="sl-action" href="/hub?view=quests">View quests</Link></div></section>
    <p className="sl-feedback" role="status">{feedback}</p>
  </div>;
}
