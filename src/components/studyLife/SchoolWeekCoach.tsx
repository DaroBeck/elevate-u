"use client";
import {useState} from "react";
import Link from "next/link";
import {ArrowRight,CalendarClock,Check,Clock,ClipboardList,GraduationCap,Play,Target} from "lucide-react";
import {schoolWeekSummary} from "@/lib/schoolWeekCoach";
import {schoolDateRange,type SchoolDayItem} from "@/lib/schoolDay";
import {assignmentClosed,assignmentHref,type AssignmentPlanResult,type StudentAssignment} from "@/lib/studentAssignments";
import {assignmentStorageReadable,readAssignments} from "@/lib/studentAssignmentsStorage";
import {readSchoolWorkload,schoolWorkloadSignature,type SchoolWorkloadSettings} from "@/lib/schoolWorkload";
import {addPrepSessions} from "@/components/hub/StudyPlanner";
import {useAccountOwner} from "@/components/auth/AccountStatus";
import {dayAt,type PlannerEntry} from "@/lib/studyPlanner";
import styles from "./SchoolWeekCoach.module.css";

type Props={owner:string;today:string;now:number;rows:readonly SchoolDayItem[];assignments:readonly StudentAssignment[];entries:readonly PlannerEntry[];examDates:readonly string[];onPickDay:(date:string)=>void;onClass:(item:SchoolDayItem)=>void};
const mins=(n:number)=>n>=60?Math.floor(n/60)+"h"+(n%60?" "+n%60+"m":""):n+"m";
const pretty=(date:string)=>dayAt(date).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
const button="hub-soft min-h-11 inline-flex gap-2 items-center";
const field="min-h-11 rounded-xl border border-[var(--surface-border)] p-2 bg-[var(--surface)] text-sm w-full";
type Draft={result:AssignmentPlanResult;signature:string;ids:string[];settings:SchoolWorkloadSettings};
export function SchoolWeekCoach({owner,today,now,rows,assignments,entries,examDates,onPickDay,onClass}:Props){
 const identity=useAccountOwner();
 const dates=schoolDateRange(today,7);
 const summary=schoolWeekSummary(rows,assignments,entries,dates,today,now);
 const [expanded,setExpanded]=useState(false),[draft,setDraft]=useState<Draft>(),[excluded,setExcluded]=useState<number[]>([]),[message,setMessage]=useState("");
 const [settings,setSettings]=useState<SchoolWorkloadSettings>({blockMinutes:25,dailyMinutes:90,horizonDays:7});
 function update(patch:Partial<SchoolWorkloadSettings>){setSettings(old=>({...old,...patch}));setDraft(undefined);setMessage("");}
 function preview(){
   if(identity!==owner||!assignmentStorageReadable(owner)){setMessage("Your private assignments could not be read safely.");return;}
   try{const fresh=readAssignments(owner).filter(a=>!assignmentClosed(a));const result=readSchoolWorkload(owner,fresh,settings,examDates,Date.now());setDraft({result,signature:schoolWorkloadSignature(result.drafts),ids:fresh.map(a=>a.id),settings});setExcluded([]);setMessage("Your suggested blocks are ready. Nothing has been added yet.");}
   catch{setMessage("Could not read your plan safely. No changes were made.");}
 }
 function confirm(){
   if(!draft||identity!==owner)return;
   try{
     if(!assignmentStorageReadable(owner)){setMessage("Could not read your assignments safely.");return;}
     const all=readAssignments(owner).filter(a=>!assignmentClosed(a));
     if(all.length!==draft.ids.length||all.some(a=>!draft.ids.includes(a.id))){setDraft(undefined);setMessage("Assignments changed. Review a fresh draft.");return;}
     const fresh=readSchoolWorkload(owner,all,draft.settings,examDates,Date.now());
     if(schoolWorkloadSignature(fresh.drafts)!==draft.signature){setDraft(undefined);setMessage("Your deadlines or free time changed. Preview again before adding blocks.");return;}
     const chosen=draft.result.drafts.filter((_,i)=>!excluded.includes(i));
     if(!chosen.length)return;
     const count=addPrepSessions(owner,chosen,Date.now());
     setDraft(undefined);setMessage(count===chosen.length?count+" selected work block"+(count===1?"":"s")+" added to your calendar.":count<0?"Could not save; no calendar changes.":count+" of "+chosen.length+" blocks were saved; remaining blocks now conflict.");
   }catch{setMessage("Could not re-check the current plan. Nothing was scheduled.");}
 }
 const current=summary.current,next=summary.next;
 const focus=summary.actionable.find(x=>x.unplanned>0)??summary.actionable[0];
 const nowItem=current??next;
 const total=summary.dayRows.reduce((n,d)=>n+d.deadlines,0);
 return <section aria-label="School week overview" className={styles.board}>
  <div className={styles.top}><div><p className={styles.eyebrow}>Your next seven days</p><h3 className="font-bold text-xl">What’s ahead?</h3></div><span className={styles.pill}>{pretty(today)} – {pretty(dates.at(-1)!)}</span></div>
  <div className={styles.cards}>
    <article className={styles.card}><div className={styles.label}><Clock size={17}/>{current?"Happening now":"Next commitment"}</div>{nowItem?<><h4>{nowItem.title}</h4><p>{pretty(nowItem.date)} · {nowItem.time??"Time not recorded"}{nowItem.duration?" · "+mins(nowItem.duration):""}</p>{nowItem.kind==="Lesson"?<button className={button} onClick={()=>onClass(nowItem)}><ClipboardList size={16}/>Open class desk</button>:<button className={button} onClick={()=>onPickDay(nowItem.date)}>View agenda <ArrowRight size={15}/></button>}</>:<><h4>Nothing lined up</h4><p>Add classes or activities to see what’s next.</p><Link href="/hub?view=plan" className={button}>Set up timetable</Link></>}</article>
    <article className={styles.card}><div className={styles.label}><Target size={17}/>Homework to focus on</div>{focus?<><h4>{focus.a.title}</h4><p>{focus.a.dueDate?pretty(focus.a.dueDate)+(focus.a.dueTime?" · "+focus.a.dueTime:" · time not set"):"No deadline yet"} · {mins(focus.unplanned)} not allocated</p><Link href={assignmentHref(focus.a.id)} className={button}><Play size={15}/>Open assignment</Link></>:<><h4>All clear for now</h4><p>New homework will show up here.</p><Link href="/hub?view=assignments" className={button}>Assignments</Link></>}</article>
    <article className={styles.card}><div className={styles.label}><CalendarClock size={17}/>Workload</div><h4>{total} {total===1?"deadline":"deadlines"} this week</h4><p>{summary.overdue.length} overdue · {summary.undated.length} without a date{summary.unplanned>0?" · "+mins(summary.unplanned)+" not allocated":""}</p><button className={button} onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded}>{expanded?"Close workload plan":"Make a workload plan"} <ArrowRight size={15}/></button></article>
  </div>
  <div className={styles.strip} aria-label="Seven-day workload">
   {summary.dayRows.map(d=><button key={d.date} type="button" className={styles.day} data-today={d.date===today} data-pressure={d.unplanned>0} onClick={()=>onPickDay(d.date)} aria-label={pretty(d.date)+", "+d.deadlines+" deadlines, "+mins(d.unplanned)+" not allocated, "+d.exams+" exams, "+mins(d.lessonMinutes)+" lessons, "+mins(d.planned)+" planned study"}>
     <small>{dayAt(d.date).toLocaleDateString("en-GB",{weekday:"short"})}</small><strong>{Number(d.date.slice(-2))}</strong><span className={styles.dayBars}><i style={{width:Math.min(100,d.lessonMinutes/6)+"%"}}/><i style={{width:Math.min(100,d.planned/3)+"%"}}/></span><span>{d.deadlines?d.deadlines+" due":"—"}</span>{d.exams>0&&<small><GraduationCap size={13} className="inline"/> {d.exams} exam{d.exams!==1?"s":""}</small>}{d.unplanned>0&&<small>{mins(d.unplanned)} left</small>}
   </button>)}
  </div>
  <p className="text-xs text-secondary">Blue bars show scheduled lessons; green bars show planned study, not time actually studied. Minutes left use your own estimates and work blocks before each deadline.</p>
  {summary.actionable.length>0&&<details className={styles.detail}><summary className="cursor-pointer font-semibold min-h-10">Deadline breakdown · {summary.actionable.length}</summary><ul className="divide-y divide-[var(--surface-border)]">{summary.actionable.slice(0,15).map(({a,unplanned,planned,afterDeadline})=><li key={a.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-sm"><div><Link className="font-semibold hover:underline" href={assignmentHref(a.id)}>{a.title}</Link><p className="text-xs text-secondary">{a.dueDate?pretty(a.dueDate)+(a.dueTime?" "+a.dueTime:""):"No deadline"} · {mins(planned)} scheduled before deadline{afterDeadline?" · "+mins(afterDeadline)+" scheduled too late":""}</p></div><span className={styles.pill}>{unplanned?mins(unplanned)+" left":"Covered"}</span></li>)}</ul>{summary.actionable.length>15&&<Link className="hub-link" href="/hub?view=assignments">See all assignments</Link>}</details>}
  {expanded&&<section className={styles.detail} aria-label="Plan workload"><h4 className="font-bold">Plan around real commitments</h4><p className="text-sm text-secondary mt-1">Uses your usual timetable (including one-off changes), saved calendars, exam days, availability and busy-week limits. Date-only deadlines are treated conservatively.</p>
    <div className="grid gap-3 sm:grid-cols-3 mt-3"><label className="text-sm">Block length<select value={settings.blockMinutes} className={field} onChange={e=>update({blockMinutes:Number(e.target.value) as 25|45|60})}>{[25,45,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label><label className="text-sm">Daily study limit<select className={field} value={settings.dailyMinutes} onChange={e=>update({dailyMinutes:Number(e.target.value)})}>{[60,90,120,180].map(n=><option key={n} value={n}>{mins(n)}</option>)}</select></label><label className="text-sm">Horizon<select className={field} value={settings.horizonDays} onChange={e=>update({horizonDays:Number(e.target.value)})}>{[7,14,28].map(n=><option key={n} value={n}>{n} days</option>)}</select></label></div>
    <button className={button+" mt-3"} onClick={preview}>Preview workload blocks</button>
    {draft&&<div className="mt-3 space-y-2"><p className="font-semibold">{draft.result.drafts.length} suggested work blocks</p>
      <ul>{draft.result.rows.map(r=><li key={r.assignmentId} className="text-xs py-1">{assignments.find(a=>a.id===r.assignmentId)?.title??"Assignment"} · {mins(r.alreadyPlanned)} already planned · {mins(r.scheduled)} proposed{r.shortfall? " · "+mins(r.shortfall)+" unscheduled"+(r.reason==="no-deadline"?" (set deadline)":r.reason==="deadline-passed"?" (past deadline)":""):""}</li>)}</ul>
      {draft.result.drafts.length>0&&<div className={styles.blocks}>{draft.result.drafts.map((b,i)=><label key={b.planKey+b.date+b.time} className="flex gap-3 min-h-11 items-center text-sm"><input type="checkbox" checked={!excluded.includes(i)} onChange={e=>setExcluded(old=>e.target.checked?old.filter(x=>x!==i):[...old,i])}/><span><strong>{b.title.replace(/^Assignment: /,"")}</strong><br/><small>{pretty(b.date)} · {b.time} · {mins(b.duration)}</small></span></label>)}</div>}
      {draft.result.drafts.length>0&&<button disabled={excluded.length===draft.result.drafts.length} className={button} onClick={confirm}><Check size={17}/>Add {draft.result.drafts.length-excluded.length} selected blocks</button>}
      <Link href="/hub?view=plan" className="hub-link">Open study calendar</Link>
    </div>}
    <p role="status" className="text-sm text-secondary mt-2">{message}</p>
  </section>}
 </section>;
}
