"use client";
import Link from "next/link";
import {useCallback,useMemo,useState,useSyncExternalStore} from "react";
import {ArrowRight,CalendarDays,CalendarClock,ClipboardList,GraduationCap,Plus,Bell,Clock,ChevronLeft,ChevronRight} from "lucide-react";
import {SchoolWeekCoach} from "./SchoolWeekCoach";
import {SchoolLessonDesk} from "./SchoolLessonDesk";
import {addStudyInboxTask} from "@/lib/studyInboxStorage";
import {StudyPlannerAssistant} from "@/components/hub/StudyPlannerAssistant";
import {SchoolSupporterBriefing} from "@/components/hub/SchoolSupporterBriefing";
import {useUsualWeek} from "@/components/hub/usualWeekStorage";
import {useExternalCalendars} from "@/components/hub/externalCalendars";
import {projectUsualWeek,schoolClosureForDate,academicTermForDate,setUsualWeekException,restoreUsualWeekOccurrence,originalUsualOccurrence,usualWeekDayIndex,usualWeekLimit,cleanUsualWeekSlot,type UsualWeekException} from "@/lib/usualWeek";
import {useSchoolEvents,saveSchoolEvent,deleteSchoolEvent} from "@/lib/schoolDayStorage";
import {schoolDateRange,schoolDayClashes,sortSchoolDay,schoolAgendaIcs,type SchoolDayItem,type SchoolEvent} from "@/lib/schoolDay";
import {addAssignment,addAssignmentSeries,emptyAssignmentSnapshot,readAssignments,subscribeAssignments} from "@/lib/studentAssignmentsStorage";
import {assignmentClosed,assignmentHref,assignmentProgress} from "@/lib/studentAssignments";
import {emptyAssessmentDraft,internalAssessmentSlots} from "@/lib/schoolAssessments";
import {useSchoolAssessments,saveSchoolAssessment} from "@/lib/schoolAssessmentsStorage";
import {addSchoolReminder,useSchoolNoticeboard} from "@/lib/schoolNoticeboardStorage";
import {schoolDraftValid,type SchoolAgendaItem,type SchoolDraft} from "@/lib/studyPlannerAssistant";
import {dateKey,dayAt,type PlannerEntry} from "@/lib/studyPlanner";
import type {RunwayEntry} from "@/lib/examRunway";
import type {StudySubject} from "@/lib/studyWorkspace";
import styles from "./SchoolDay.module.css";

type Props={owner:string;today:string;now:number;subjects:readonly StudySubject[];entries:readonly PlannerEntry[];runway:readonly RunwayEntry[]};
const dateLabel=(date:string)=>new Intl.DateTimeFormat("en-GB",{weekday:"short",day:"numeric",month:"short"}).format(dayAt(date));
const field="min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-2 text-sm";
const btn="hub-soft inline-flex items-center justify-center gap-2 min-h-11";
function move(date:string,n:number){const d=dayAt(date);d.setDate(d.getDate()+n);return dateKey(d);}
function useDayData({owner,today,subjects,entries,runway}:Props,dates:readonly string[]) {
  const assignments=useSyncExternalStore(subscribeAssignments,useCallback(()=>readAssignments(owner),[owner]),emptyAssignmentSnapshot);
  const events=useSchoolEvents(owner),{timetable,save:saveTimetable}=useUsualWeek(owner),schoolAssessments=useSchoolAssessments(owner);
  const calendars=useExternalCalendars(owner),{state:board}=useSchoolNoticeboard(owner);
  const path=(p?:string)=>subjects.find(s=>s.path===p)?.name;
  const all:SchoolDayItem[]=[
    ...projectUsualWeek(timetable,dates).map(e=>({id:e.id,title:e.title,date:e.date,time:e.start,duration:e.duration,kind:(e.kind==="free"?"Free period":e.kind==="lesson"?"Lesson":"Activity") as SchoolDayItem["kind"],detail:[path(e.subjectPath),e.room,e.teacher].filter(Boolean).join(" · "),href:"/hub?view=plan&day="+e.date,subjectHref:subjects.some(s=>s.path===e.subjectPath)?e.subjectPath:undefined,onlineHref:e.link,templateId:e.templateId,originalDate:e.originalDate??e.date,changed:e.changed})),
    ...events.map(e=>({id:"personal-"+e.id,title:e.title,date:e.date,time:e.time,duration:e.duration,kind:(e.kind==="class"?"Lesson":"Activity") as SchoolDayItem["kind"],detail:[path(e.subjectPath),e.room,e.teacher].filter(Boolean).join(" · "),personalEventId:e.id,subjectHref:subjects.some(s=>s.path===e.subjectPath)?e.subjectPath:undefined,onlineHref:e.href})),
    ...assignments.flatMap(a=>a.dueDate?[{id:"homework-"+a.id,title:a.title,date:a.dueDate,time:a.dueTime,kind:"Homework" as const,detail:[path(a.subjectPath),assignmentProgress(a)+"% complete"].filter(Boolean).join(" · "),href:assignmentHref(a.id),done:assignmentClosed(a)}]:[]),
    ...entries.filter(e=>e.status!=="skipped").map(e=>({id:"study-"+e.id,title:e.title,date:e.date,time:e.time,duration:e.duration,kind:"Study" as const,href:"/hub?view=plan&day="+e.date,done:e.status==="done"})),
    ...runway.filter(r=>r.official&&!r.exam.detailsEdited).map(r=>({id:"board-"+r.exam.id,title:r.exam.title,date:r.exam.date,time:r.official?.publishedStart,kind:"Board exam" as const,detail:r.official?.publishedStart?"Published start time":r.official?.session+" session",href:"/hub?view=exams",subjectHref:subjects.some(s=>s.path===r.exam.subjectPath)?r.exam.subjectPath:undefined})),
    ...internalAssessmentSlots(schoolAssessments).filter(a=>a.status==="scheduled").map(a=>({id:"assessment-"+a.id,title:a.title,date:a.date,time:a.allDay?undefined:a.time,duration:a.allDay?undefined:a.duration,kind:"School exam" as const,detail:a.subject,href:"/hub?view=assessments",subjectHref:subjects.some(s=>s.path===a.coursePath)?a.coursePath:undefined})),
    ...calendars.filter(c=>!c.hidden).flatMap(c=>c.events.flatMap(e=>{const days=e.allDay?dates.filter(d=>d>=e.date&&d<move(e.date,Math.max(1,Math.ceil(e.duration/1440)))):dates.includes(e.date)?[e.date]:[];return days.map(date=>({id:"calendar-"+c.id+"-"+e.uid+"-"+date,title:e.title,date,time:e.allDay?undefined:e.time,duration:e.allDay?undefined:e.duration,kind:"Calendar" as const,detail:c.name,href:"/hub?view=plan&day="+date}));})),
    ...board.notices.filter(n=>n.date&&!board.status["manual-"+n.id]?.dismissedAt).map(n=>({id:"reminder-"+n.id,title:n.title,date:n.date!,time:n.time,kind:"Reminder" as const,href:"/hub?view=notices"}))
  ];
  const rows=sortSchoolDay(all);
  const agenda:SchoolAgendaItem[]=rows.flatMap(x=>{
    const kind=x.kind==="Homework"?"homework":x.kind==="Lesson"?"class":x.kind==="Activity"?"extracurricular":x.kind==="School exam"||x.kind==="Board exam"?"exam":x.kind==="Reminder"?"reminder":undefined;
    return kind?[{id:x.id,kind,title:x.title,date:x.date,time:x.time,duration:x.duration,done:x.done}]:[];
  });
  const occupied=[...rows.filter(r=>r.kind==="Study"&&!r.done).flatMap(r=>r.time&&r.duration?[{date:r.date,time:r.time,duration:r.duration}]:[]),
    // Hidden calendar entries still occupy time, matching the planner's conflict rule.
    ...calendars.flatMap(c=>c.events.flatMap(e=>{const start=e.allDay?0:Number(e.time.slice(0,2))*60+Number(e.time.slice(3));const diff=(Date.parse(today+"T00:00:00Z")-Date.parse(e.date+"T00:00:00Z"))/86400000;if(!Number.isFinite(diff)||diff<0)return [];const duration=Math.min(diff===0?1440-start:1440,Math.max(0,start+e.duration-diff*1440-(diff===0?start:0)));return duration>0?[{date:today,time:diff===0&&!e.allDay?e.time:"00:00",duration}]:[];} ))];
  return {rows,agenda,occupied,events,assignments,schoolAssessments,timetable,saveTimetable,next:rows.find(r=>r.date>=today&&["Lesson","Activity","School exam","Board exam"].includes(r.kind))};
}
function Row({item,clash=false,onEdit,onClass,onChangeOccurrence}:{item:SchoolDayItem;clash?:boolean;onEdit?:(id:string)=>void;onClass?:(item:SchoolDayItem)=>void;onChangeOccurrence?:(item:SchoolDayItem)=>void}){
  return <li className={styles.row} data-kind={item.kind} data-done={item.done||undefined}>
    <div className={styles.time}><strong>{item.time??(item.kind==="Homework"?"Due":"All day")}</strong>{item.duration&&<small>{item.duration} min</small>}</div>
    <div className="min-w-0"><span className={styles.tag}>{item.kind}</span>{item.changed&&<span className="text-xs text-accent ml-2">Moved</span>}<p className="break-words font-semibold">{item.href?<Link href={item.href} className="hover:underline">{item.title}</Link>:item.title}</p>
      {item.detail&&<p className="break-words text-xs text-secondary">{item.detail}</p>}{(item.subjectHref||item.onlineHref)&&<div className="flex flex-wrap gap-x-3 gap-y-1 text-xs mt-1">{item.subjectHref&&<Link className="text-accent font-semibold hover:underline min-h-9 inline-flex items-center" href={item.subjectHref}>Subject resources</Link>}{item.onlineHref&&<a className="text-accent font-semibold hover:underline min-h-9 inline-flex items-center" href={item.onlineHref} rel="noreferrer">Open class link</a>}</div>}{clash&&<p className="text-xs font-semibold text-amber-500">Overlapping event</p>}{((onClass&&item.kind==="Lesson")||(onChangeOccurrence&&item.templateId))&&<div className="flex flex-wrap gap-x-3 gap-y-1 text-xs mt-1">{onClass&&item.kind==="Lesson"&&<button className="text-accent font-semibold hover:underline min-h-10" type="button" onClick={()=>onClass(item)}>Class desk</button>}{onChangeOccurrence&&item.templateId&&<button className="text-accent font-semibold hover:underline min-h-10" type="button" onClick={()=>onChangeOccurrence(item)}>Move or cancel</button>}</div>}</div>
    {item.personalEventId&&onEdit?<button className="hub-soft min-h-10" onClick={()=>onEdit(item.personalEventId!)}>Edit</button>:item.href?<Link className="min-h-10 inline-flex items-center text-accent" href={item.href} aria-label={"Open "+item.title}><ArrowRight size={16}/></Link>:null}
  </li>;
}
export function SchoolDayCard(props:Props){
  const days=schoolDateRange(props.today,8),{rows}=useDayData(props,days);
  const nowDate=new Date(props.now),clock=String(nowDate.getHours()).padStart(2,"0")+":"+String(nowDate.getMinutes()).padStart(2,"0");
  const todayRows=rows.filter(r=>r.date===props.today&&!r.done&&r.kind!=="Free period");
  const future=todayRows.filter(r=>!r.time||r.time>=clock||r.duration&&+new Date(r.date+"T"+r.time)+r.duration*60000>props.now);
  const count=todayRows.filter(r=>r.kind==="Homework").length;
  return <section className="hub-card p-4 sm:p-5" aria-label="Your school day"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold flex items-center gap-2"><CalendarDays size={18} className="text-accent"/>Your school day</h2><Link href="/hub?view=school-day" className="hub-link">School planner <ArrowRight size={14}/></Link></div>
    <p className="mt-2 text-xs text-secondary">{count?count+" assignment"+(count===1?"":"s")+" due today. ":""}{future.length?future.length+" upcoming or untimed items today.":"No more commitments recorded today."}</p>
    {future.length>0&&<ul className="mt-2 divide-y divide-[var(--surface-border)]">{future.slice(0,3).map(r=><Row key={r.id} item={r}/>)}</ul>}
    {!future.length&&<Link className="hub-soft mt-3" href="/hub?view=school-day">Set up your school day</Link>}
  </section>;
}
function EventEditor({event,subjects,onSave,onCancel,onRemove}:{event:SchoolEvent;subjects:readonly StudySubject[];onSave:(event:SchoolEvent)=>boolean;onCancel:()=>void;onRemove:()=>boolean}){
  const [draft,setDraft]=useState(event),[error,setError]=useState(""),[confirmRemove,setConfirmRemove]=useState(false);
  return <form className="hub-card p-4 space-y-3" onSubmit={e=>{e.preventDefault();if(!onSave(draft))setError("Check the event details. Nothing was overwritten.");}}><h3 className="font-bold">One-off school event</h3><div className="grid gap-3 sm:grid-cols-2">
    <label>Title<input className={field} value={draft.title} required maxLength={100} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
    <label>Type<select className={field} value={draft.kind} onChange={e=>setDraft({...draft,kind:e.target.value as SchoolEvent["kind"]})}><option value="class">Lesson / class</option><option value="extracurricular">Activity / appointment</option></select></label>
    <label>Date<input className={field} type="date" required value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})}/></label>
    <label>Start<input className={field} type="time" required value={draft.time} onChange={e=>setDraft({...draft,time:e.target.value})}/></label>
    <label>Length (min)<input className={field} type="number" min="5" max="480" required value={draft.duration} onChange={e=>setDraft({...draft,duration:Number(e.target.value)})}/></label>
    <label>Subject<select className={field} value={draft.subjectPath??""} onChange={e=>setDraft({...draft,subjectPath:e.target.value||undefined})}><option value="">General / none</option>{subjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.board}</option>)}</select></label>
    <label>Room or location<input className={field} value={draft.room??""} onChange={e=>setDraft({...draft,room:e.target.value})}/></label>
    <label>Teacher / organiser<input className={field} value={draft.teacher??""} onChange={e=>setDraft({...draft,teacher:e.target.value})}/></label>
    <label className="sm:col-span-2">Online class link (optional HTTPS)<input className={field} type="url" value={draft.href??""} onChange={e=>setDraft({...draft,href:e.target.value})}/></label>
    </div><div className="flex flex-wrap gap-2"><button className={btn} type="submit">Save event</button><button type="button" className={btn} onClick={onCancel}>Cancel</button>{confirmRemove?<><button type="button" className={btn} onClick={()=>{if(!onRemove())setError("Could not remove the event.");}}>Confirm removal</button><button type="button" className={btn} onClick={()=>setConfirmRemove(false)}>Keep event</button></>:<button type="button" className={btn} onClick={()=>setConfirmRemove(true)}>Remove event</button>}{draft.href?.startsWith("https://")&&draft.href===event.href&&<a className={btn} href={event.href}>Open class link</a>}</div><p role="status" className="text-sm text-secondary">{error}</p>
  </form>;
}
function OccurrenceEditor({item,onClose,onSave,onRestore}:{item:SchoolDayItem;onClose:()=>void;onSave:(change:UsualWeekException)=>boolean;onRestore:()=>boolean}){
  const [kind,setKind]=useState<"moved"|"cancelled">("moved"),[date,setDate]=useState(item.date),[time,setTime]=useState(item.time??"09:00"),[duration,setDuration]=useState(item.duration??50),[reason,setReason]=useState(""),[message,setMessage]=useState("");
  return <form id="school-occurrence" className="hub-card p-4 sm:p-5 space-y-3 scroll-mt-28" onSubmit={e=>{e.preventDefault();if(!item.templateId||!item.originalDate)return;const ok=onSave({templateId:item.templateId,date:item.originalDate,kind,reason:reason.trim()||undefined,...(kind==="moved"?{toDate:date,start:time,duration}:{})});if(!ok)setMessage("Could not save this change. Check the date or reopen the occurrence.");}}>
    <div className="flex gap-2 justify-between items-start"><div><p className="text-xs font-bold uppercase text-accent">One occurrence only</p><h3 className="font-bold">Change {item.title}</h3><p className="text-sm text-secondary">Original occurrence: {dateLabel(item.originalDate??item.date)}. Your repeating timetable stays unchanged.</p></div><button type="button" className={btn} onClick={onClose}>Close</button></div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Change type"><button className={btn} aria-pressed={kind==="moved"} onClick={()=>setKind("moved")} type="button">Move this class</button><button className={btn} aria-pressed={kind==="cancelled"} onClick={()=>setKind("cancelled")} type="button">Cancel this class</button></div>
    {kind==="moved"&&<div className="grid gap-3 sm:grid-cols-3"><label>New date<input className={field} type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label><label>Start<input className={field} type="time" required value={time} onChange={e=>setTime(e.target.value)}/></label><label>Minutes<input className={field} type="number" min={5} max={960} required value={duration} onChange={e=>setDuration(Number(e.target.value))}/></label></div>}
    <label className="block text-sm">Reason (optional)<input className={field} maxLength={150} value={reason} onChange={e=>setReason(e.target.value)} placeholder="School closed, room change, teacher rescheduled…"/></label>
    <p className="text-xs text-secondary">{kind==="cancelled"?"Its calendar block and future reminder will disappear. You can restore it any time.":"The original block is replaced by the new one in the calendar and conflict checks. Any clashes remain visible."} This is your own record, not a message to the school.</p>
    <div className="flex flex-wrap gap-2"><button className={btn} type="submit">{kind==="moved"?"Save move":"Confirm cancellation"}</button>{item.changed&&<button type="button" className={btn} onClick={()=>{if(!onRestore())setMessage("Could not restore this occurrence.");}}>Restore original</button>}</div><p role="status" className="text-sm text-secondary">{message}</p>
  </form>;
}
function CalendarCopy({rows,dates}:{rows:readonly SchoolDayItem[];dates:readonly string[]}){
  const options=["Lesson","Activity","Homework","Study","School exam","Board exam"] as const;
  const [choices,setChoices]=useState<SchoolDayItem["kind"][]>(["Lesson","Activity"]);
  const [status,setStatus]=useState("");
  const included=rows.filter(r=>dates.includes(r.date)&&choices.includes(r.kind)&&!r.done);
  function download(){try{const file=schoolAgendaIcs(included,choices);const url=URL.createObjectURL(new Blob([file],{type:"text/calendar;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="elevateu-school-"+dates[0]+".ics";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus("Calendar file requested. Nothing was sent.");}catch{setStatus("Could not download in this browser.");}}
  return <details className="hub-card p-4 sm:p-5"><summary className="min-h-10 font-bold cursor-pointer">Export this school agenda</summary><p className="text-sm text-secondary mt-2">Choose what goes into your calendar file ({dateLabel(dates[0])} – {dateLabel(dates.at(-1)!)}). Import it into Google, Apple or Outlook. This is a one-off copy, not a live sync.</p><div className="grid grid-cols-2 gap-2 mt-3">{options.map(kind=><label className="flex min-h-10 gap-2 items-center text-sm" key={kind}><input type="checkbox" checked={choices.includes(kind)} onChange={e=>setChoices(old=>e.target.checked?[...old,kind]:old.filter(k=>k!==kind))}/>{kind}</label>)}</div><p className="text-sm mt-2">{included.length} items. No grades, private notes, reminders, teacher details or imported external calendars.</p><button type="button" className={btn+" mt-2"} disabled={!included.length} onClick={download}>Download calendar (.ics)</button><p role="status" className="text-xs text-secondary">{status}</p></details>;
}
export function SchoolDay(props:Props){
  const {owner,today,now,subjects}=props;
  const [selected,setSelected]=useState(today),[range,setRange]=useState<1|7|30>(7),[editing,setEditing]=useState<SchoolEvent|null>(null),[filter,setFilter]=useState("all"),[search,setSearch]=useState(""),[hideCompleted,setHideCompleted]=useState(false),[hideEmpty,setHideEmpty]=useState(false),[classId,setClassId]=useState<string>(),[occurrence,setOccurrence]=useState<SchoolDayItem>(),[agendaMessage,setAgendaMessage]=useState("");
  const dates=schoolDateRange(selected,range),allDates=useMemo(()=>[...new Set([...schoolDateRange(today,90),...schoolDateRange(selected,range)])],[today,selected,range]); // days are inexpensive, memoised for stability
  const data=useDayData(props,allDates);
  const displayed=data.rows.filter(r=>dates.includes(r.date)&&(filter==="all"||filter===r.kind)&&(!hideCompleted||!r.done)&&(!search.trim()||[r.title,r.detail,r.kind].filter(Boolean).join(" ").toLowerCase().includes(search.trim().toLowerCase())));
  const clashes=schoolDayClashes(data.rows.filter(r=>dates.includes(r.date)));
  const classItem=data.rows.find(r=>r.id===classId&&r.kind==="Lesson");
  const jump=(id:string)=>requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:"start",behavior:"smooth"}));
  const pickDay=(date:string)=>{setSelected(date);setRange(1);jump("school-agenda");};
  const openClass=(item:SchoolDayItem)=>{setClassId(item.id);setOccurrence(undefined);jump("school-class-desk");};
  const changeOccurrence=(item:SchoolDayItem)=>{setOccurrence(item);setClassId(undefined);jump("school-occurrence");};
  const saveChange=(change:UsualWeekException)=>{const next=setUsualWeekException(data.timetable,change);if(!next||!data.saveTimetable(next))return false;setOccurrence(undefined);setAgendaMessage(change.kind==="cancelled"?"Occurrence cancelled. The rest of your timetable is unchanged.":"Occurrence moved. Calendar and conflict checks updated.");return true;};
  const restoreChange=(templateId:string,date:string)=>{const ok=data.saveTimetable(restoreUsualWeekOccurrence(data.timetable,templateId,date));if(ok){setOccurrence(undefined);setAgendaMessage("Original occurrence restored.");}else setAgendaMessage("Could not restore. Your timetable is unchanged.");return ok;};
  const due=data.assignments.filter(a=>!assignmentClosed(a)&&a.dueDate&&a.dueDate<=today).length;
  const nextExams=data.rows.filter(r=>r.date>=today&&(r.kind==="School exam"||r.kind==="Board exam")).slice(0,3);
  const saveDraft=(d:SchoolDraft)=>{
    if(!schoolDraftValid(d,today)||d.subjectPath&&!subjects.some(s=>s.path===d.subjectPath))return {ok:false,message:"Check the date and time."};
    if(d.kind==="homework"){const input={title:d.title,dueDate:d.date,dueTime:d.time,subjectPath:d.subjectPath,estimateMinutes:d.duration??60};const a=d.repeat==="weekly"?addAssignmentSeries(owner,input,"weekly",d.repeatCount??4):addAssignment(owner,input);return a.ok?{ok:true,message:d.repeat?"Weekly homework deadlines saved to Assignments.":"Saved to Assignments."}:{ok:false,message:a.error};}
    if(d.repeat==="weekly"&&(d.kind==="class"||d.kind==="extracurricular")){
      const slot=cleanUsualWeekSlot({id:crypto.randomUUID(),title:d.title,day:usualWeekDayIndex(d.date),start:d.time,duration:d.duration,kind:d.kind==="class"?"lesson":"club",color:d.kind==="class"?"blue":"mint",week:"both",startDate:d.date,subjectPath:d.subjectPath});
      if(!slot||data.timetable.slots.length>=usualWeekLimit)return {ok:false,message:"Invalid recurring slot or timetable limit reached."};
      if(data.timetable.slots.some(s=>s.title.toLowerCase()===slot.title.toLowerCase()&&s.day===slot.day&&s.start===slot.start&&s.duration===slot.duration&&s.week==="both"))return {ok:false,message:"A matching recurring slot already exists."};
      const ok=data.saveTimetable({...data.timetable,slots:[...data.timetable.slots,slot]});return {ok,message:ok?"Weekly slot added to My usual week. Check the calendar for conflicts.":"Could not save the timetable; previous records are unchanged."};
    }
    if(d.kind==="reminder"){const ok=addSchoolReminder(owner,{title:d.title,date:d.date,time:d.time});return {ok,message:ok?"Reminder saved to Noticeboard.":"Could not save your reminder."};}
    if(d.kind==="exam"){
      const result=saveSchoolAssessment(owner,{...emptyAssessmentDraft(d.date),title:d.title,subject:subjects.find(s=>s.path===d.subjectPath)?.name??"General / unassigned",coursePath:d.subjectPath,type:"internal-exam",status:"scheduled",scheduledTime:d.time,durationMinutes:d.duration});
      return {ok:result.ok,message:result.ok?"Saved as a school assessment, not an official exam.":"Could not save your school assessment."};
    }
    const ok=Boolean(d.time&&d.duration&&saveSchoolEvent(owner,{id:crypto.randomUUID(),kind:d.kind,title:d.title,date:d.date,time:d.time,duration:d.duration,subjectPath:d.subjectPath}));
    return {ok,message:ok?"Saved as a one-off calendar event.":"Could not save the event."};
  };
  return <div className="space-y-4">
    <section className={styles.hero}><div><p className="text-xs font-bold uppercase tracking-wider text-accent">My Desk / School planner</p><h2 className="text-2xl sm:text-3xl font-bold mt-1">School planner</h2><p className="text-sm text-secondary mt-2">Classes, deadlines, clubs, study and exams in the same place.</p></div><Link href="/hub?view=plan" className={btn}><CalendarDays size={16}/>Open calendar</Link></section>
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
      {[["Due today or earlier",String(due),"/hub?view=assignments",ClipboardList],["Upcoming exams",String(data.rows.filter(r=>r.date>=today&&(r.kind==="School exam"||r.kind==="Board exam")).length),"/hub?view=assessments",GraduationCap],["Timetable","My usual week","/hub?view=plan",CalendarClock],["Noticeboard","Reminders","/hub?view=notices",Bell]].map(([label,value,href,Icon])=>{const C=Icon as typeof ClipboardList;return <Link key={String(label)} className="hub-card p-3 min-w-0 hover:border-accent" href={String(href)}><C size={18} className="text-accent"/><p className="text-xs text-secondary mt-2">{String(label)}</p><p className="font-bold break-words">{String(value)}</p></Link>;})}
    </div>
    <SchoolWeekCoach owner={owner} today={today} now={now} rows={data.rows} assignments={data.assignments} entries={props.entries} examDates={props.runway.map(r=>r.exam.date)} onPickDay={pickDay} onClass={openClass}/>
    {classItem&&<div id="school-class-desk" className="scroll-mt-28"><SchoolLessonDesk key={classItem.id} owner={owner} item={classItem} subjects={subjects} assignments={data.assignments} onClose={()=>setClassId(undefined)}/></div>}
    {occurrence&&<OccurrenceEditor key={occurrence.id} item={occurrence} onClose={()=>setOccurrence(undefined)} onSave={saveChange} onRestore={()=>restoreChange(occurrence.templateId!,occurrence.originalDate!)}/>}
    <section id="school-agenda" className="hub-card p-4 sm:p-5 space-y-3 scroll-mt-28"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">School agenda</h3><button className={btn} onClick={()=>{setEditing({id:crypto.randomUUID(),title:"",date:selected,kind:"class",time:"09:00",duration:50});jump("school-event-editor");}}><Plus size={16}/>Add event</button></div>
      <div className="flex flex-wrap gap-2 items-center"><button className={btn} aria-label="Previous period" onClick={()=>setSelected(move(selected,-range))}><ChevronLeft size={18}/></button><button className={btn} onClick={()=>setSelected(today)}>Today</button><button className={btn} aria-label="Next period" onClick={()=>setSelected(move(selected,range))}><ChevronRight size={18}/></button><input aria-label="Agenda start date" className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] min-h-11 p-2 max-w-full" type="date" value={selected} onChange={e=>{if(e.target.value)setSelected(e.target.value);}}/><div className="flex gap-1" role="group" aria-label="Agenda range">{([1,7,30] as const).map(n=><button key={n} className={btn} aria-pressed={range===n} onClick={()=>setRange(n)}>{n===1?"Day":n===7?"7 days":"30 days"}</button>)}</div><select aria-label="Filter agenda" className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] min-h-11 p-2" value={filter} onChange={e=>setFilter(e.target.value)}>{["all","Homework","Lesson","Activity","School exam","Board exam","Study","Reminder","Calendar","Free period"].map(k=><option key={k} value={k}>{k==="all"?"All items":k}</option>)}</select></div>
      <div className="flex flex-wrap items-center gap-2"><input aria-label="Search school agenda" className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] min-h-11 p-2 flex-1 min-w-0" type="search" placeholder="Search lessons, deadlines or rooms…" value={search} onChange={e=>setSearch(e.target.value)}/><label className="min-h-11 flex items-center gap-2 text-sm"><input type="checkbox" checked={hideCompleted} onChange={e=>setHideCompleted(e.target.checked)}/>Hide completed</label><label className="min-h-11 flex items-center gap-2 text-sm"><input type="checkbox" checked={hideEmpty} onChange={e=>setHideEmpty(e.target.checked)}/>Hide empty days</label></div>
      {agendaMessage&&<p role="status" className="text-sm text-secondary">{agendaMessage}</p>}
      {clashes.size>0&&<p className="text-sm text-amber-500">{clashes.size} timed commitments overlap. Check your plan before starting.</p>}{displayed.some(e=>(e.kind==="School exam"||e.kind==="Board exam")&&!e.duration)&&<p className="text-xs text-secondary">Some exam durations are not recorded. Check times against your school or exam board before planning that day.</p>}
      <div className={styles.agenda}>{hideEmpty&&!displayed.length&&<p className="text-sm text-secondary">No matching events in this period.</p>}{dates.filter(date=>!hideEmpty||displayed.some(r=>r.date===date)).map(date=><section key={date} className={styles.day} data-today={date===today}><h4 className="font-bold">{dateLabel(date)} {date===today&&<small className="text-accent"> · Today</small>}</h4>{(schoolClosureForDate(data.timetable,date)||academicTermForDate(data.timetable,date)?.title)&&<p className="text-xs text-secondary mt-1">{schoolClosureForDate(data.timetable,date)||academicTermForDate(data.timetable,date)?.title}</p>}<ul className="divide-y divide-[var(--surface-border)]">{displayed.filter(r=>r.date===date).map(r=><Row key={r.id} item={r} clash={clashes.has(r.id)} onEdit={id=>{setEditing(data.events.find(e=>e.id===id)??null);jump("school-event-editor");}} onClass={openClass} onChangeOccurrence={changeOccurrence}/>)}</ul>{!displayed.some(r=>r.date===date)&&<p className="text-xs text-secondary py-2">Nothing recorded</p>}</section>)}</div>
    </section>
    {(data.timetable.exceptions?.length??0)>0&&<details className="hub-card p-4 sm:p-5"><summary className="font-semibold cursor-pointer min-h-10">One-off timetable changes ({data.timetable.exceptions!.length})</summary><p className="text-xs text-secondary">These only affect the dates shown. Restore any occurrence to return to your usual timetable.</p><ul className="divide-y divide-[var(--surface-border)] max-h-80 overflow-auto">{data.timetable.exceptions!.map(change=>{const original=originalUsualOccurrence(data.timetable,change.templateId,change.date);return <li key={change.templateId+change.date} className="flex flex-wrap gap-2 justify-between py-2"><span className="text-sm"><strong>{original?.title??"Previous timetable block"}</strong> · {dateLabel(change.date)} · {change.kind==="cancelled"?"Cancelled":"Moved to "+dateLabel(change.toDate!)+" at "+change.start}{change.reason&&<small className="block text-secondary">{change.reason}</small>}</span><button type="button" className={btn} onClick={()=>restoreChange(change.templateId,change.date)}>Restore</button></li>;})}</ul></details>}
    {editing&&<div id="school-event-editor" className="scroll-mt-28"><EventEditor key={editing.id} event={editing} subjects={subjects} onCancel={()=>setEditing(null)} onSave={e=>{const ok=saveSchoolEvent(owner,e);if(ok)setEditing(null);return ok;}} onRemove={()=>{const existing=data.events.some(e=>e.id===editing.id);const ok=!existing||deleteSchoolEvent(owner,editing.id);if(ok)setEditing(null);return ok;}}/></div>}
    <section className="hub-card p-4 sm:p-5"><h3 className="font-bold flex items-center gap-2"><Clock size={18} className="text-accent"/>Exam countdown</h3>{nextExams.length?<ul className="mt-2 space-y-2">{nextExams.map(e=><li key={e.id} className="flex flex-wrap gap-2 justify-between text-sm"><Link href={e.href!} className="hover:underline">{e.title}</Link><span className="flex items-center flex-wrap gap-2"><strong>{Math.round((+dayAt(e.date)-+dayAt(today))/86400000)} days · {dateLabel(e.date)}</strong><button type="button" className={btn} onClick={()=>{const r=addStudyInboxTask(owner,{title:("Prepare: "+e.title+" · "+e.date).slice(0,100),duration:25,subjectKey:e.subjectHref});setAgendaMessage(r.ok?"Exam preparation added to your Study Inbox. Schedule it in Plan.":r.message);}}>Add prep task</button></span></li>)}</ul>:<p className="mt-2 text-sm text-secondary">Add a school test or save your subject to see official exam dates.</p>}<div className="flex flex-wrap gap-2 mt-3"><Link href="/hub?view=assessments" className={btn}>School assessments</Link><Link href="/hub?view=exams" className={btn}>Official exam timetable</Link><Link href="/hub?view=plan" className={btn}>Plan revision around exams</Link></div>{agendaMessage&&<p role="status" className="text-xs text-secondary mt-2">{agendaMessage}</p>}</section>
    <StudyPlannerAssistant today={today} now={now} agenda={data.agenda} occupied={data.occupied} subjects={subjects} onConfirm={saveDraft}/>
    <CalendarCopy rows={data.rows} dates={dates}/>
    <SchoolSupporterBriefing today={today} agenda={data.agenda.filter(a=>a.kind!=="reminder")} grades={data.schoolAssessments.filter(a=>a.teacherGrade).map(a=>({subject:a.subject+" · "+a.title+" ("+a.date+")",grade:a.teacherGrade!}))}/>
    <p className="text-xs text-secondary">This school planner is saved in this browser for your current profile. Real school submissions and teacher accounts remain in your school system. <Link href="/hub?view=school-imports" className="text-accent hover:underline">Import a school export</Link> or <Link href="/hub?view=plan" className="text-accent hover:underline">manage your calendar</Link>.</p>
  </div>;
}
