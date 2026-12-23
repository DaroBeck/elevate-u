"use client";

import Link from "next/link";
import {Bookmark, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock3, Copy, ListFilter, Plus, Search, Settings, Undo2, X} from "lucide-react";
import {useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent, type ReactNode} from "react";
import type {PlanExam} from "@/lib/realisticPlan";
import {calendarDays,dayAt,type PlannerEntry,type PlannerSubject} from "@/lib/studyPlanner";
import {asMinutes,atMinute,calendarViews,displayDays,layoutCalendarBlocks,moveCalendar,subjectCalendarColor,type CalendarBlock,type CalendarView,type PlannerColor} from "@/lib/plannerCalendar";
import {matchesCalendarStatus,type CalendarStatus,type StudyCalendarPreferences} from "@/lib/calendarEnhancements";
import {InteractiveStudyBlock} from "./InteractiveStudyBlock";
import {readStudyInboxDrop, STUDY_INBOX_DRAG_TYPE} from "@/lib/studyInboxStorage";
import type {UsualWeekEvent,UsualWeekLetter} from "@/lib/usualWeek";
import type {ExternalBlock} from "./externalCalendars";
import "./study-calendar.css";

const weekdays=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const standard="planner-button";
type OnInboxDrop=(id:string,date:string,time?:string)=>void;
type AdjustBlock=(entry:PlannerEntry,slot:Pick<PlannerEntry,"date"|"time"|"duration">)=>void;
const hourTicks=Array.from({length:24},(_,i)=>i);
function shiftDay(date:string,days:number){const d=dayAt(date);d.setDate(d.getDate()+days);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function label(date:string,opts:Intl.DateTimeFormatOptions) {return new Intl.DateTimeFormat("en-GB",opts).format(dayAt(date));}
const longDay=(date:string)=>label(date,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
const endTime=(time:string,duration:number)=>atMinute(Math.min(1440,asMinutes(time)+duration));
const shortDay=(date:string)=>label(date,{day:"numeric",month:"short"});
type DisplayBlock=CalendarBlock & {color:PlannerColor;entry?:PlannerEntry;usual?:UsualWeekEvent;external?:ExternalBlock};

function atPoint(e:PointerEvent<HTMLElement>) {
  if(e.target!==e.currentTarget)return;
  const bounds=e.currentTarget.getBoundingClientRect();
  return Math.min(1435,Math.max(0,Math.floor((e.clientY-bounds.top)*1440/bounds.height/5)*5));
}

function inboxDropTarget({ onInboxDrop, day, hourly = false }: { onInboxDrop?: OnInboxDrop; day: string; hourly?: boolean }) {
  if (!onInboxDrop) return {};
  const clear = (e: DragEvent<HTMLDivElement>) => { delete e.currentTarget.dataset.inboxDrop; };
  return {
    onDragOver(e: DragEvent<HTMLDivElement>) {
      if (!e.dataTransfer.types.includes(STUDY_INBOX_DRAG_TYPE)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      e.currentTarget.dataset.inboxDrop = "true";
    },
    onDragLeave(e: DragEvent<HTMLDivElement>) {
      if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) clear(e);
    },
    onDrop(e: DragEvent<HTMLDivElement>) {
      clear(e);
      const id = readStudyInboxDrop(e.dataTransfer);
      if (!id) return;
      e.preventDefault();
      const bounds = e.currentTarget.getBoundingClientRect();
      const time = hourly && bounds.height ? atMinute(Math.min(1435, Math.max(0, Math.floor((e.clientY - bounds.top) * 1440 / bounds.height / 5) * 5))) : undefined;
      onInboxDrop(id, day, time);
    },
  };
}

function DayLane({day,blocks,nowMinute,onCreate,onEdit,onUsual,onAdjust,onInboxDrop}:{day:string;blocks:DisplayBlock[];nowMinute?:number;onCreate:(date:string,time?:string,duration?:number)=>void;onEdit:(entry:PlannerEntry)=>void;onUsual:(id:string)=>void;onAdjust:AdjustBlock;onInboxDrop?:OnInboxDrop}) {
  const start=useRef<number|null>(null);
  const touched=useRef(false);
  const [selection,setSelection]=useState<{from:number;to:number}>();
  function pointerDown(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0)return;
    const minute=atPoint(e);if(minute===undefined)return;
    touched.current=e.pointerType==="touch";start.current=minute;
    if(!touched.current)e.currentTarget.setPointerCapture(e.pointerId);
  }
  function pointerMove(e:PointerEvent<HTMLDivElement>){
    if(start.current===null||touched.current)return;
    const minute=atPoint(e);
    if(minute!==undefined&&Math.abs(start.current-minute)>=10)setSelection({from:Math.min(start.current,minute),to:Math.max(start.current,minute)});
  }
  function pointerUp(e:PointerEvent<HTMLDivElement>){
    const first=start.current;start.current=null;setSelection(undefined);
    if(first===null)return;
    const last=atPoint(e);
    if(last===undefined)return;
    const earlier=Math.min(first,last);
    const duration=Math.abs(first-last);
    onCreate(day,atMinute(earlier),Math.min(1440-earlier,duration>=10?duration:30));
  }
  return <div className="planner-day-lane" data-planner-date={day} {...inboxDropTarget({onInboxDrop,day,hourly:true})} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={()=>{start.current=null;setSelection(undefined);}}>
    {selection&&<div className="planner-selection" aria-hidden="true" style={{top:selection.from/1440*100+"%",height:(selection.to-selection.from)/1440*100+"%"}}/>}
    {nowMinute!==undefined&&<div className="planner-now" aria-hidden="true" style={{top:nowMinute/1440*100+"%"}}/>}
    {layoutCalendarBlocks(blocks).map(({entry:b,lane,columns})=>{
      const clipped=Math.min(1440-asMinutes(b.time),b.duration);
      const name=(b.external?b.external.calendarName+": ":b.usual?b.usual.changed?"Moved timetable occurrence: ":b.usual.kind==="free"?"Free period: ":"Usual week: ":"")+b.title+(b.external?.location?" ("+b.external.location+")":"");
      const blockLabel=name+", "+longDay(day)+", "+b.time+" to "+endTime(b.time,b.duration);
      const title=name+" · "+b.time+"–"+endTime(b.time,b.duration);
      const style={top:asMinutes(b.time)/1440*100+"%",height:clipped/1440*100+"%",left:`calc(${lane/columns*100}% + 2px)`,width:`calc(${100/columns}% - 4px)`};
      const content=<><span className="planner-block-title">{b.title}</span>{clipped>=35&&<small>{b.time}–{endTime(b.time,b.duration)}</small>}{b.entry?.status==="done"&&clipped>=50&&<small>Done</small>}</>;
      if(b.entry) return <InteractiveStudyBlock key={b.id} entry={b.entry} label={blockLabel} title={title} color={b.color} style={style}
        onEdit={()=>onEdit(b.entry!)} onAdjust={onAdjust}>{content}</InteractiveStudyBlock>;
      if(b.external) return <div key={b.id} role="img" aria-label={blockLabel} title={title} data-color={b.color} data-external="true" className="planner-block" style={style}>{content}</div>;
      return <button type="button" key={b.id} aria-label={blockLabel} title={title} data-color={b.color} data-usual={b.usual?.kind}
        className="planner-block" style={style} onClick={()=>{if(b.usual)onUsual(b.usual.templateId);}}>{content}</button>;
    })}
  </div>;
}

export function StudyCalendarGrid({date,view,setDate,setView,today,entries,subjects,usual,exams,onCreate,onEdit,onAdjust,onFind,onTemplates,onUndo,onUsual,onCopy,onSettings,settings,notice,subjectColors,onSubjectColor,headerExtra,rotation,preferences,statusFilter,onStatusFilter,onUsualVisibility,inbox,onInboxDrop,external=[],calendars}:{
  external?:ExternalBlock[];calendars?:ReactNode;
  date:string;view:CalendarView;setDate:(date:string)=>void;setView:(view:CalendarView)=>void;today:string;
  entries:PlannerEntry[];subjects:PlannerSubject[];usual:UsualWeekEvent[];exams:readonly PlanExam[];
  onCreate:(date:string,time?:string,duration?:number)=>void;onEdit:(entry:PlannerEntry)=>void;
  onUsual:(id?:string)=>void;onCopy:()=>void;onSettings:()=>void;settings?:ReactNode;notice?:string;
  onAdjust:AdjustBlock;onFind:()=>void;onTemplates:()=>void;onUndo?:()=>void;
  preferences:StudyCalendarPreferences;statusFilter:CalendarStatus;onStatusFilter:(value:CalendarStatus)=>void;onUsualVisibility:(value:boolean)=>void;
  subjectColors:Record<string,PlannerColor>;onSubjectColor:(key:string,color:PlannerColor)=>void;headerExtra?:ReactNode;rotation?:UsualWeekLetter;inbox?:ReactNode;onInboxDrop?:OnInboxDrop;
}) {
  const [hidden,setHidden]=useState<string[]>([]);
  const showUsual=preferences.usual;
  const hourHeight=preferences.compact?38:54;
  const [clock,setClock]=useState<number>();
  const dates=displayDays(view,date).slice(0,view==="week"&&preferences.weekdays?5:undefined);
  const month=date.slice(0,7);
  const monthDates=calendarDays(month);
  const dateSet=new Set(dates);
  const week=displayDays("week",date);
  const viewport=useRef<HTMLDivElement>(null);
  const mini=useRef<HTMLDetailsElement>(null);
  const filters=useRef<HTMLDetailsElement>(null);
  const range=view==="week"||view==="three";
  const title=range&&dates[0].slice(0,7)!==dates.at(-1)?.slice(0,7)?shortDay(dates[0])+" – "+shortDay(dates.at(-1)!)+" "+dates.at(-1)!.slice(0,4):
    label(date,view==="day"?{weekday:"short",day:"numeric",month:"long",year:"numeric"}:{month:"long",year:"numeric"});
  const currentEntries=useMemo(()=>entries.filter(e=>(!e.subjectKey||!hidden.includes(e.subjectKey))&&matchesCalendarStatus(e,statusFilter)),[entries,hidden,statusFilter]);
  const activeExams=preferences.exams?exams.filter(entry=>dateSet.has(entry.exam.date)):[];
  const openBlocks=entries.filter(e=>week.includes(e.date)&&e.status!=="skipped");
  const minutes=openBlocks.reduce((n,e)=>n+e.duration,0);
  const done=openBlocks.filter(e=>e.status==="done").length;
  const shown=(day:string):DisplayBlock[]=>[
    ...currentEntries.filter(e=>e.date===day).map(entry=>({...entry,entry,color:entry.color??subjectColors[entry.subjectKey??""]??subjectCalendarColor(entry.subjectKey??"")})),
    ...(showUsual?usual.filter(u=>u.date===day).map(item=>({id:item.id,title:item.title,date:item.date,time:item.start,duration:item.duration,color:item.color,usual:item})):[]),
    ...external.filter(e=>!e.allDay&&e.date===day).map(e=>({id:"ext:"+e.calendarId+":"+e.uid,title:e.title,date:e.date,time:e.time,duration:Math.min(e.duration,1440-asMinutes(e.time)),color:e.color,external:e})),
  ];
  const allDay=(day:string)=>external.filter(e=>e.allDay&&e.date<=day&&day<shiftDay(e.date,Math.max(1,Math.round(e.duration/1440))));
  useEffect(()=>{
    function refresh(){const now=new Date();setClock(now.getHours()*60+now.getMinutes());}
    refresh();
    if(window.matchMedia("(max-width: 770px)").matches){if(mini.current)mini.current.open=false;if(filters.current)filters.current.open=false;}
    const t=window.setInterval(refresh,60_000);return()=>window.clearInterval(t);
  },[]);
  useEffect(()=>{
    const scroll=viewport.current;if(!scroll)return;
    // Open on the morning, but keep the early/late hours available by scrolling.
    scroll.scrollTop=hourHeight*preferences.startHour;
  },[view,hourHeight,preferences.startHour]);
  useEffect(()=>{
    const el=viewport.current;
    if(!el||el.scrollWidth<=el.clientWidth||view!=="week")return;
    const index=displayDays("week",date).indexOf(date);
    if(index>=0)el.scrollLeft=Math.max(0,Math.min(index,dates.length-1)*(el.scrollWidth-52)/dates.length-el.clientWidth/2+88);
  },[date,view,dates.length]);
  function openDay(day:string){setDate(day);setView("day");}
  const displayTimes=(blocks:DisplayBlock[])=>blocks.sort((a,b)=>a.time.localeCompare(b.time));
  return <section className="study-calendar" id="study-plan-calendar" tabIndex={-1} aria-label="Study calendar" onKeyDown={e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||!(e.target instanceof HTMLElement)||e.target.closest("input,select,textarea,[contenteditable=true]"))return;
    if(e.key.toLowerCase()==="c"){e.preventDefault();onCreate(date);}
    if(e.key.toLowerCase()==="t"){e.preventDefault();setDate(today);}
    if(e.key==="/"){e.preventDefault();onFind();}
    // The same single keys as Google Calendar: d, x, w, m and a for views; j/n and k/p to move.
    const views:Record<string,CalendarView>={d:"day",x:"three",w:"week",m:"month",a:"agenda"};
    const key=e.key.toLowerCase();
    if(!e.shiftKey&&views[key]){e.preventDefault();setView(views[key]);}
    if(key==="j"||key==="n"){e.preventDefault();setDate(moveCalendar(view,date,1));}
    if(key==="k"||key==="p"){e.preventDefault();setDate(moveCalendar(view,date,-1));}
  }}>
    <aside className="planner-rail" aria-label="Calendar sidebar">
      {inbox}
      <div className="planner-quick">
        <button type="button" className="planner-create" aria-keyshortcuts="C" onClick={()=>onCreate(date)}><Plus size={19} aria-hidden />Create</button>
        <button type="button" className="planner-button planner-templates-button" onClick={onTemplates}><Bookmark size={16} aria-hidden/>Templates</button>
        <button type="button" className="planner-usual-button" onClick={()=>onUsual()}><Clock3 size={17} aria-hidden/><span><strong>My usual week</strong><small>Lessons, clubs and free periods</small></span></button>
      </div>
      <details ref={mini} className="planner-mini" open>
        <summary><CalendarDays size={15} aria-hidden/> Jump to a date</summary>
        <div className="planner-mini-toolbar"><strong>{label(date,{month:"long",year:"numeric"})}</strong>
          <button type="button" className="planner-icon" aria-label="Previous mini-calendar month" onClick={()=>setDate(moveCalendar("month",date,-1))}><ChevronLeft size={15} aria-hidden/></button>
          <button type="button" className="planner-icon" aria-label="Next mini-calendar month" onClick={()=>setDate(moveCalendar("month",date,1))}><ChevronRight size={15} aria-hidden/></button>
        </div>
        <div className="planner-mini-grid">{weekdays.map(d=><span key={d}>{d[0]}</span>)}
          {monthDates.map(day=><button type="button" key={day} aria-label={longDay(day)} aria-current={day===today?"date":undefined}
            data-in-month={day.startsWith(month)} data-range={dates.includes(day)} aria-pressed={day===date} onClick={()=>setDate(day)}>{Number(day.slice(-2))}</button>)}
        </div>
      </details>
      <details ref={filters} className="planner-subjects" open>
        <summary>My subjects</summary>
        <Link href="/hub?view=subjects" className="planner-rail-link"><Plus size={14} aria-hidden/> Add a subject</Link>
        <div className="planner-filters">{subjects.map(subject=>{
          const color=subjectColors[subject.key]??subjectCalendarColor(subject.key);
          const total=entries.filter(e=>e.subjectKey===subject.key&&week.includes(e.date)&&e.status!=="skipped").reduce((s,e)=>s+e.duration,0);
          return <div key={subject.key} className="planner-filter" data-color={color}>
            <label title={subject.label}><input type="checkbox" checked={!hidden.includes(subject.key)} onChange={()=>setHidden(values=>values.includes(subject.key)?values.filter(x=>x!==subject.key):[...values,subject.key])}/><span>{subject.label}</span></label>
            {total>0&&<small title="Planned time this week">{total>=60?Math.floor(total/60)+"h ":""}{total%60?total%60+"m":""}</small>}
            <span className="planner-filter-colour"><span aria-hidden="true"/><ChevronDown size={12} aria-hidden="true"/><select aria-label={subject.label+" colour"} title="Change subject colour" value={color} onChange={e=>onSubjectColor(subject.key,e.target.value as PlannerColor)}>
              {["blue","mint","lavender","peach","rose","slate"].map(c=><option key={c} value={c}>{c}</option>)}
            </select></span>
          </div>;
        })}{!subjects.length&&<small>Save subjects to colour and filter your plan.</small>}</div>
      </details>
      {calendars}
      <p className="planner-grid-hint">Drag a block to move it. Pull its lower edge to change the length.</p>
    </aside>
    <div className="planner-main">
      <header className="planner-toolbar">
        <div className="planner-toolbar-day">
          <button className={standard} type="button" aria-keyshortcuts="T" onClick={()=>setDate(today)}>Today</button>
          <button className="planner-icon" type="button" aria-label={"Previous "+calendarViews[view].toLowerCase()} onClick={()=>setDate(moveCalendar(view,date,-1))}><ChevronLeft size={18} aria-hidden/></button>
          <button className="planner-icon" type="button" aria-label={"Next "+calendarViews[view].toLowerCase()} onClick={()=>setDate(moveCalendar(view,date,1))}><ChevronRight size={18} aria-hidden/></button>
          <h2 aria-live="polite">{title}</h2>{rotation&&<small className="text-xs text-secondary">Week {rotation}</small>}
        </div>
        <div className="planner-toolbar-controls">
          <button type="button" className="planner-icon" title="Find a block or jump to a date" aria-label="Find in your calendar" aria-keyshortcuts="/" onClick={onFind}><Search size={19} aria-hidden/></button>
          {onUndo&&<button type="button" className="planner-icon" title="Undo last calendar change" aria-label="Undo last calendar change" onClick={onUndo}><Undo2 size={19} aria-hidden/></button>}
          <button type="button" className="planner-icon" aria-label="Planner settings" onClick={onSettings}><Settings size={18} aria-hidden/></button>
          <button type="button" className={standard} onClick={onCopy}><Copy size={15} aria-hidden/> Copy week</button>
          <select className="planner-button" value={view} aria-label="Calendar view" onChange={e=>setView(e.target.value as CalendarView)}>
            {Object.entries(calendarViews).map(([key,value])=><option key={key} value={key}>{value}</option>)}
          </select>
        </div>
      </header>
      {settings}
      {headerExtra}
      <div className="planner-context-bar">
        <p><strong>{openBlocks.length}</strong> {openBlocks.length===1?"block":"blocks"} this week{minutes>0&&<> · {Math.floor(minutes/60)>0?`${Math.floor(minutes/60)}h `:""}{minutes%60>0?`${minutes%60}m`:""}</>}{done>0&&<> · {done} done</>}</p>
        <label><ListFilter size={15} aria-hidden/><select aria-label="Filter blocks by status" value={statusFilter} onChange={e=>onStatusFilter(e.target.value as CalendarStatus)}>
          <option value="all">All blocks</option><option value="open">Not finished</option><option value="done">Done</option><option value="skipped">Skipped</option>
        </select></label>
      </div>
      <p role="status" className={notice?"planner-notice":"sr-only"}>{notice}</p>
      {!currentEntries.some(e=>dateSet.has(e.date))&&!headerExtra&&!notice&&<p className="planner-empty">No matching study blocks in this view. Click a time or use <strong>Create</strong> to get started.</p>}
      {usual.some(e=>dateSet.has(e.date))&&<label className="planner-overlay-toggle"><input type="checkbox" checked={showUsual} onChange={e=>onUsualVisibility(e.target.checked)}/> Show my usual week</label>}
      {view==="month"?<div className="planner-month" role="group" aria-label="Month calendar">
        {weekdays.map(d=><span key={d} className="planner-month-name">{d}</span>)}
        {dates.map(day=><div key={day} data-other={!day.startsWith(month)} data-planner-date={day} className="planner-month-day" {...inboxDropTarget({onInboxDrop,day})}>
          <button type="button" title={longDay(day)} aria-label={"Open "+longDay(day)} aria-current={day===today?"date":undefined} onClick={()=>openDay(day)} className="planner-date-number">{Number(day.slice(-2))}</button>
          {displayTimes(shown(day)).slice(0,3).map(b=><button type="button" id={b.entry?"plan-entry-"+b.entry.id:undefined} key={b.id} className="planner-month-item" data-color={b.color}
            onClick={()=>b.entry?onEdit(b.entry):b.usual&&onUsual(b.usual.templateId)} data-external={b.external?"true":undefined} title={(b.external?b.external.calendarName+": ":"")+b.title}><span>{b.title}</span></button>)}
          {activeExams.some(e=>e.exam.date===day)&&<Link className="planner-month-item" data-color="rose" href="/hub?view=exams">Exam</Link>}
          {allDay(day).slice(0,1).map(e=><span key={e.calendarId+e.uid} className="planner-month-item planner-allday" data-color={e.color} title={e.calendarName+": "+e.title}><span>{e.title}</span></span>)}
          {shown(day).length>3&&<button type="button" className="planner-more" onClick={()=>openDay(day)}>+{shown(day).length-3} more</button>}
        </div>)}
      </div>:view==="agenda"?<div className="planner-agenda" aria-label="Schedule">
        {dates.filter(day=>shown(day).length||allDay(day).length||activeExams.some(e=>e.exam.date===day)).map(day=><section key={day}><h3>{longDay(day)}</h3>
          {allDay(day).map(e=><div key={e.calendarId+e.uid} className="planner-agenda-item" data-color={e.color} data-external="true"><span>All day</span><strong>{e.title}</strong><span>{e.calendarName}</span></div>)}
          {displayTimes(shown(day)).map(b=><button type="button" className="planner-agenda-item" data-color={b.color} data-external={b.external?"true":undefined} key={b.id} id={b.entry?"plan-entry-"+b.entry.id:undefined} onClick={()=>b.entry?onEdit(b.entry):b.usual&&onUsual(b.usual.templateId)}><span>{b.time}</span><strong>{b.title}</strong><span>{b.external?b.external.calendarName:b.duration+" min"}</span></button>)}
          {activeExams.filter(e=>e.exam.date===day).map(e=><Link href="/hub?view=exams" key={e.exam.id} className="planner-agenda-item" data-color="rose"><span>{e.official?.session??"Exam"}</span><strong>{e.exam.title}</strong><span>Exam</span></Link>)}
        </section>)}
      </div>:<div ref={viewport} className="planner-timed-scroll" tabIndex={0} aria-label={calendarViews[view]+" hourly calendar, scroll for earlier and later times"}>
        <div className="planner-timed" style={{"--planner-days":dates.length,"--planner-hour":hourHeight+"px"} as React.CSSProperties}>
          <div className="planner-date-header">
            <span className="planner-time-gutter" aria-hidden/>
            {dates.map(day=><div key={day} data-today={day===today} className="planner-date-cell" {...inboxDropTarget({onInboxDrop,day})}>
              <button type="button" onClick={()=>openDay(day)} aria-label={"Open "+longDay(day)} aria-current={day===today?"date":undefined}><small>{label(day,{weekday:"short"})}</small><span>{Number(day.slice(-2))}</span></button>
              <button type="button" onClick={()=>onCreate(day)} className="planner-day-add" aria-label={"Add a block on "+longDay(day)}><Plus size={15} aria-hidden/></button>
              {activeExams.filter(e=>e.exam.date===day).map(e=><Link className="planner-exam-tag" key={e.exam.id} href="/hub?view=exams" title={e.exam.title}>{e.official?.session??"Exam"} · {e.exam.title}</Link>)}
              {allDay(day).slice(0,2).map(e=><span key={e.calendarId+e.uid} className="planner-allday" data-color={e.color} title={e.calendarName+": "+e.title}>{e.title}</span>)}
            </div>)}
          </div>
          <div className="planner-day-body" style={{height:hourHeight*24}}>
            <div className="planner-time-gutter" aria-hidden="true">{hourTicks.map(h=><span key={h} style={{top:h/24*100+"%"}}>{atMinute(h*60)}</span>)}</div>
            {dates.map(day=><DayLane key={day} day={day} blocks={shown(day)} nowMinute={day===today?clock:undefined} onCreate={onCreate} onEdit={onEdit} onUsual={onUsual} onAdjust={onAdjust} onInboxDrop={onInboxDrop}/>)}
          </div>
        </div>
      </div>}
    </div>
  </section>;
}

export function PlannerDialog({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null);
  const initial=useRef<HTMLElement|null>(null);
  useEffect(()=>{
    const d=ref.current;
    initial.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    if(!d?.open)d?.showModal();
    return ()=>{d?.close();initial.current?.focus();};
  },[]);
  return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();onClose();}} className="planner-dialog">
    <div className="planner-dialog-heading"><h3>{title}</h3><button className="planner-icon" type="button" aria-label="Close dialog" onClick={onClose}><X size={19} aria-hidden/></button></div>
    {children}
  </dialog>;
}
