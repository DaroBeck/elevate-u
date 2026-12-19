"use client";
import {useState} from "react";
import {CalendarDays,Search} from "lucide-react";
import {calendarSearch,validCalendarDate} from "@/lib/calendarEnhancements";
import {dayAt,type PlannerEntry,type PlannerSubject} from "@/lib/studyPlanner";
import {timetableStart} from "@/lib/examTimetable";
import type {PlanExam} from "@/lib/realisticPlan";
type Row={title:string;detail?:string;date:string;time?:string;entry?:PlannerEntry;exam?:PlanExam;id:string};
export function PlannerFind({entries,exams,subjects,selected,today,onJump,onEdit,onExam}:{
  entries:readonly PlannerEntry[];exams:readonly PlanExam[]; subjects:readonly PlannerSubject[];
  selected:string;today:string;onJump:(day:string)=>void;onEdit:(entry:PlannerEntry)=>void;onExam:()=>void;
}){
  const [query,setQuery]=useState("");
  const [day,setDay]=useState(selected);
  const subjectNames=new Map(subjects.map(x=>[x.key,x.label]));
  const rows:Row[]=[
    ...entries.map(entry=>({id:"plan-"+entry.id,title:entry.title,date:entry.date,time:entry.time,
      detail:[subjectNames.get(entry.subjectKey??""),entry.status??"Planned",entry.resourceKind==="paper"?"Past paper":entry.resourceKind==="topic"?"Topic":entry.resourceKind==="cards"?"Flashcards":""].filter(Boolean).join(" · "),entry})),
    ...exams.map(exam=>{const {time,published}=timetableStart(exam);return {id:"exam-"+exam.exam.id,title:exam.exam.title,date:exam.exam.date,time,
      detail:published?"Exam · published UK start":"Exam",exam};}),
  ];
  const found=calendarSearch(rows,query,today);
  return <div className="space-y-4">
    <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();if(validCalendarDate(day))onJump(day);}}>
      <label className="grid flex-1 gap-1 text-sm font-semibold">Jump to a date<input type="date" value={day} required className="planner-find-input" onChange={e=>setDay(e.target.value)}/></label>
      <button className="planner-button" type="submit" disabled={!validCalendarDate(day)}><CalendarDays size={16} aria-hidden/>Go to date</button>
    </form>
    <label className="grid gap-1 text-sm font-semibold">Find a block or exam
      <span className="relative block"><Search aria-hidden className="pointer-events-none absolute left-3 top-3 size-4 text-secondary"/><input type="search" autoFocus value={query} onChange={e=>setQuery(e.target.value)}
        maxLength={100} placeholder="Subject, block name or date" className="planner-find-input w-full pl-9!"/></span>
    </label>
    <p className="text-xs text-secondary" role="status">{query.trim()?found.length?found.length+" shown":"No matching blocks or exams.":"Upcoming blocks and exams"}</p>
    <ul className="planner-find-list">{found.map(row=><li key={row.id}><button type="button" onClick={()=>row.entry?onEdit(row.entry):onExam()}>
      <span><strong>{row.title}</strong>{row.detail&&<small>{row.detail}</small>}</span>
      <span className="text-right"><small>{new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric"}).format(dayAt(row.date))}</small><small>{row.time}</small></span>
    </button></li>)}</ul>
    {!found.length&&!query.trim()&&<p className="text-sm text-secondary">Nothing upcoming. Search for past blocks or jump straight to a date.</p>}
  </div>;
}
