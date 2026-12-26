"use client";

import Link from "next/link";
import { Bell, CalendarDays, Check, ChevronRight, Clock, ExternalLink, Eye, EyeOff, Inbox, Moon, Plus, RotateCcw, Search, Settings, Trash2, Pencil, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { emptyAssignmentSnapshot, readAssignments, subscribeAssignments } from "@/lib/studentAssignmentsStorage";
import { useSchoolAssessments } from "@/lib/schoolAssessmentsStorage";
import { usePlannerEntries } from "@/components/hub/StudyPlanner";
import { useExternalCalendars } from "@/components/hub/externalCalendars";
import { useUsualWeek } from "@/components/hub/usualWeekStorage";
import { useSchoolEvents } from "@/lib/schoolDayStorage";
import type { RunwayEntry } from "@/lib/examRunway";
import type { StudySubject } from "@/lib/studyWorkspace";
import {
  boardItems, emptyNoticeDraft, noticeFilters, noticeIsDue, noticeIsSnoozed, noticeKinds, noticeMatches, noticeSnoozeUntil,
  noticeSources, quietHoursActive, reminderLeads, sortBoardItems, type BoardItem, type BoardPreferences,
  type NoticeAction, type NoticeDraft, type NoticeFilter, type NoticeKind, type NoticeOrigin, type NoticeSource,
  type NoticeStatus, type ReminderLead, type SchoolNotice,
} from "@/lib/schoolNoticeboard";
import {
  deleteSchoolNotice, saveNoticePreferences, saveSchoolNotice, undoSchoolNoticeStatus, updateSchoolNoticeStatus, useSchoolNoticeboard,
} from "@/lib/schoolNoticeboardStorage";
import styles from "./SchoolNoticeboard.module.css";

type Props={owner:string;subjects:readonly StudySubject[];runway?:readonly RunwayEntry[]};
const filterName:Record<NoticeFilter,string>={all:"Inbox",unread:"Unread",due:"Reminders due",upcoming:"Upcoming",snoozed:"Snoozed",dismissed:"Dismissed"};
const origins:Record<NoticeOrigin,string>={manual:"My recorded items",assignment:"Assignments",assessment:"School assessments",planner:"Planner",calendar:"Saved calendars",timetable:"School timetable",exam:"Official exam boards"};
const leadText=(lead:ReminderLead)=>lead===0?"At chosen time":lead===15?"15 minutes before":lead===30?"30 minutes before":lead===60?"1 hour before":lead===1440?"1 day before":"1 week before";
const prettyDate=(date:string)=>new Date(date+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
const prettyInstant=(at:number)=>new Date(at).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"});
const isManualSource=(source:NoticeSource)=>source==="personal";
function NoticeForm({owner,subjects,notice,onClose,onSaved}:Props&{notice?:SchoolNotice;onClose:()=>void;onSaved:(notice:SchoolNotice)=>void}){
  const [draft,setDraft]=useState<NoticeDraft>(()=>notice?{
    title:notice.title,body:notice.body,kind:notice.kind,source:notice.source,subjectPath:notice.subjectPath,date:notice.date,time:notice.time,
    href:notice.href,reminderLead:notice.reminderLead,
  }:emptyNoticeDraft());
  const [error,setError]=useState("");
  function patch(next:Partial<NoticeDraft>){setDraft(old=>({...old,...next}));setError("");}
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");
    if(draft.kind==="reminder"&&(!draft.date||draft.reminderLead===undefined)){setError("Choose a date and when this personal reminder should become ready.");return;}
    if(draft.subjectPath&&!subjects.some(s=>s.path===draft.subjectPath)){setError("Choose a saved subject or General.");return;}
    const result=saveSchoolNotice(owner,draft,notice?{id:notice.id,updatedAt:notice.updatedAt}:undefined);
    if(result.ok)onSaved(result.notice);else setError(result.error);
  }
  return <form className={styles.editor} onSubmit={submit} aria-label={notice?"Edit personal notice":"Record a notice or reminder"}>
    <div className={styles.toolbar}><div><span className={styles.eyebrow}>PERSONAL RECORD</span><h3>{notice?"Edit item":"Record something"}</h3></div><button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close editor"><X size={19}/></button></div>
    <p className={styles.note}>This is your own record, even when you choose a school or platform as the source. It does not post to the school, contact a teacher, or create a school-issued notice.</p>
    <div className={styles.formGrid}>
      <label className={styles.field}>Type<select value={draft.kind} onChange={e=>{const kind=e.target.value as NoticeKind;patch({kind,...(kind==="reminder"?{reminderLead:draft.reminderLead??0}:{})});}}>
        {Object.entries(noticeKinds).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <label className={styles.field}>Source<select value={draft.source} onChange={e=>patch({source:e.target.value as NoticeSource})}>
        {Object.entries(noticeSources).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <label className={styles.field}>Subject (optional)<select value={draft.subjectPath??""} onChange={e=>patch({subjectPath:e.target.value||undefined})}>
        <option value="">General / school-wide</option>
        {draft.subjectPath&&!subjects.some(s=>s.path===draft.subjectPath)&&<option value={draft.subjectPath} disabled>Subject no longer saved</option>}
        {subjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.level} · {s.board}</option>)}
      </select></label>
      <label className={styles.field}>Title<input required maxLength={120} value={draft.title} onChange={e=>patch({title:e.target.value})} placeholder="e.g. Bring lab coat tomorrow"/></label>
      <label className={styles.field}>Date {draft.kind==="reminder"?"(required)":"(optional)"}<input type="date" required={draft.kind==="reminder"} value={draft.date??""} min="2000-01-01" max="2099-12-31" onChange={e=>patch({date:e.target.value||undefined,...(!e.target.value?{time:undefined,reminderLead:undefined}:draft.kind==="reminder"?{reminderLead:draft.reminderLead??0}:{})})}/></label>
      <label className={styles.field}>Time (optional)<input type="time" disabled={!draft.date} value={draft.time??""} onChange={e=>patch({time:e.target.value||undefined})}/></label>
      <label className={styles.field}>In-app reminder<select disabled={!draft.date} value={draft.reminderLead??"none"} onChange={e=>patch({reminderLead:e.target.value==="none"?undefined:Number(e.target.value) as ReminderLead})}>
        {draft.kind!=="reminder"&&<option value="none">No reminder</option>}
        {reminderLeads.map(n=><option key={n} value={n}>{leadText(n)}</option>)}
      </select></label>
      <label className={styles.field}>Original source link (optional)<input type="url" value={draft.href??""} maxLength={1500} onChange={e=>patch({href:e.target.value||undefined})} placeholder="https://…"/></label>
    </div>
    {draft.date&&!draft.time&&draft.reminderLead!==undefined&&<p className={styles.hint}><Clock size={15}/> For a date-only reminder, readiness is calculated from 09:00 in this browser’s local time. No school deadline time is inferred.</p>}
    {!isManualSource(draft.source)&&<p className={styles.hint}><Inbox size={15}/> You’re recording something from this source yourself. It will be labelled as your recording.</p>}
    <label className={styles.field}>Details / notes<textarea rows={4} maxLength={5000} value={draft.body} onChange={e=>patch({body:e.target.value})} placeholder="What do you need to know, bring, or prepare?"/></label>
    {error&&<p role="alert" className={styles.error}>{error}</p>}
    <div className={styles.row}><button type="submit" className={styles.primary}><Check size={16}/> Save {draft.kind}</button><button type="button" className={styles.secondary} onClick={onClose}>Cancel</button></div>
  </form>;
}
function ReminderSettings({owner,initial,onClose,onSaved}:{owner:string;initial:BoardPreferences;onClose:()=>void;onSaved:()=>void}){
  const [preferences,setPreferences]=useState(initial),[error,setError]=useState("");
  const update=(next:Partial<BoardPreferences>)=>{setPreferences(old=>({...old,...next}));setError("");};
  function save(e:FormEvent){e.preventDefault();if(saveNoticePreferences(owner,preferences))onSaved();else setError("Could not save these settings. Check your quiet-hour times are different, and browser storage is available.");}
  return <form className={styles.editor} onSubmit={save} aria-label="Reminder preferences">
    <div className={styles.toolbar}><h3>Reminder preferences</h3><button type="button" className={styles.iconButton} aria-label="Close preferences" onClick={onClose}><X size={18}/></button></div>
    <fieldset className={styles.settingsGroup}><legend>Include automatic in-app reminders from</legend>
      {([
        ["assignmentAlerts","Assignment due dates · one day before"],
        ["assessmentAlerts","Recorded school assessment dates · one day before"],
        ["officialExamAlerts","Official exam-board dates · one day before"],
        ["plannerAlerts","Planned study blocks · 15 minutes before"],
        ["timetableAlerts","Recurring and one-off classes · 15 minutes before; school activities · 30 minutes before"],
        ["calendarAlerts","Visible, already-saved calendar events · 30 minutes before (date-only events at 09:00)"],
      ] as const).map(([key,label])=><label key={key} className={styles.checkLine}><input type="checkbox" checked={preferences[key]} onChange={e=>update({[key]:e.target.checked})}/>{label}</label>)}
    </fieldset>
    <fieldset className={styles.settingsGroup}><legend><Moon size={16}/> Quiet hours</legend>
      <label className={styles.checkLine}><input type="checkbox" checked={preferences.quietEnabled} onChange={e=>update({quietEnabled:e.target.checked})}/> Hide the urgent reminder indicator during quiet hours</label>
      <div className={styles.formGrid}>
        <label className={styles.field}>From<input type="time" required={preferences.quietEnabled} disabled={!preferences.quietEnabled} value={preferences.quietStart} onChange={e=>update({quietStart:e.target.value})}/></label>
        <label className={styles.field}>Until<input type="time" required={preferences.quietEnabled} disabled={!preferences.quietEnabled} value={preferences.quietEnd} onChange={e=>update({quietEnd:e.target.value})}/></label>
      </div><p className={styles.small}>Uses your local device clock, including an overnight window. Items remain accessible; quiet hours never delay an actual deadline.</p>
    </fieldset>
    <p className={styles.note}>No email, mobile push, background task or school-system messages are sent. Reminder badges become ready while this page is open or when it next loads.</p>
    {error&&<p role="alert" className={styles.error}>{error}</p>}
    <div className={styles.row}><button type="submit" className={styles.primary}><Check size={16}/> Save preferences</button><button type="button" className={styles.secondary} onClick={onClose}>Cancel</button></div>
  </form>;
}
function NoticeCard({item,status,now,quiet,subject,onAction,onEdit,onDelete}:{item:BoardItem;status?:NoticeStatus;now:number;quiet:boolean;subject?:StudySubject;
  onAction:(id:string,action:NoticeAction)=>void;onEdit?:()=>void;onDelete?:()=>void}){
  const isSnoozed=noticeIsSnoozed(status,now),isDue=noticeIsDue(item,status,now),dismissed=status?.dismissedAt!==undefined,unread=status?.readAt===undefined;
  const Icon=item.kind==="reminder"?Bell:item.kind==="event"?CalendarDays:Inbox;
  return <article className={styles.card} data-due={isDue&&!quiet} data-unread={unread}>
    <div className={styles.cardTop}><div className={styles.cardIcon}><Icon size={21}/></div><div className={styles.cardMain}>
      <div className={styles.badges}><span>{item.sourceLabel}</span>{unread&&!dismissed&&<span className={styles.unread}>Unread</span>}{isDue&&!quiet&&<span className={styles.due}>Reminder ready</span>}{dismissed&&<span>Dismissed</span>}</div>
      <h3>{item.title}</h3>
      <p className={styles.meta}>{subject?.name?subject.name+" · ":item.subjectPath?"Saved course · ":""}{item.date?prettyDate(item.date)+(item.time?" · "+item.time:" · Date only"):"No date set"}</p>
    </div></div>
    {item.body&&<p className={styles.cardBody}>{item.body}</p>}
    {isSnoozed&&status?.snoozeUntil&&<p className={styles.timing}><Clock size={16}/> Snoozed until {prettyInstant(status.snoozeUntil)}. The original date has not changed.</p>}
    {!dismissed&&!isSnoozed&&item.reminderAt!==undefined&&!isDue&&<p className={styles.timing}><Bell size={15}/> Reminder becomes ready {prettyInstant(item.reminderAt)}</p>}
    <div className={styles.cardActions}>
      {item.href&&(item.href.startsWith("/")?<Link href={item.href} className={styles.textLink}>Open {item.origin==="assignment"?"assignment":item.origin==="assessment"?"assessment log":item.origin==="timetable"?"School planner":item.origin==="exam"?"Exam timetable":"Planner"} <ChevronRight size={15}/></Link>:<a href={item.href} className={styles.textLink}>Open recorded source <ExternalLink size={14}/></a>)}
      {dismissed?<button type="button" className={styles.secondary} onClick={()=>onAction(item.id,{kind:"restore"})}><RotateCcw size={15}/> Restore</button>:<>
        <button type="button" className={styles.secondary} onClick={()=>onAction(item.id,{kind:unread?"read":"unread"})}>{unread?<Eye size={15}/>:<EyeOff size={15}/>} {unread?"Mark read":"Mark unread"}</button>
        {isSnoozed?<button type="button" className={styles.secondary} onClick={()=>onAction(item.id,{kind:"wake"})}><Bell size={15}/> End snooze</button>:<label className={styles.snoozeLabel}><Clock size={15}/><span className={styles.srOnly}>Snooze {item.title}</span><select value="" onChange={e=>{const choice=e.target.value;if(choice==="15m"||choice==="1h"||choice==="tomorrow")onAction(item.id,{kind:"snooze",until:noticeSnoozeUntil(choice,now)});}}>
          <option value="">Snooze…</option><option value="15m">15 minutes</option><option value="1h">1 hour</option><option value="tomorrow">Tomorrow at 09:00</option>
        </select></label>}
        <button type="button" className={styles.secondary} onClick={()=>onAction(item.id,{kind:"dismiss"})}><X size={15}/> Dismiss</button>
      </>}
      {onEdit&&<button type="button" className={styles.iconButton} aria-label={"Edit "+item.title} title="Edit personal record" onClick={onEdit}><Pencil size={16}/></button>}
      {onDelete&&<button type="button" className={styles.iconButton} aria-label={"Delete "+item.title} title="Permanently remove personal record" onClick={onDelete}><Trash2 size={16}/></button>}
    </div>
  </article>;
}
function useLocalClock(){
  const [now,setNow]=useState(0);
  useEffect(()=>{
    const tick=()=>setNow(Date.now()),first=window.setTimeout(tick,0),interval=window.setInterval(tick,15_000);
    window.addEventListener("focus",tick);
    return ()=>{window.clearTimeout(first);window.clearInterval(interval);window.removeEventListener("focus",tick);};
  },[]);
  return now;
}
function useBoardItems(owner:string,now:number,runway?:readonly RunwayEntry[]){
  const {state,corrupt}=useSchoolNoticeboard(owner);
  const assignments=useSyncExternalStore(subscribeAssignments,useCallback(()=>readAssignments(owner),[owner]),emptyAssignmentSnapshot);
  const assessments=useSchoolAssessments(owner),planned=usePlannerEntries(owner),calendars=useExternalCalendars(owner);
  const {timetable}=useUsualWeek(owner),schoolEvents=useSchoolEvents(owner);
  const rows=useMemo(()=>now?sortBoardItems(boardItems(state,{assignments,assessments,planned,calendars,timetable,schoolEvents,runway,now}),state.status,now):[],[state,assignments,assessments,planned,calendars,timetable,schoolEvents,runway,now]);
  return {state,corrupt,rows};
}
function SchoolReminderCardBody({owner,now,runway}:{owner:string;now:number;runway?:readonly RunwayEntry[]}){
  const {state,corrupt,rows}=useBoardItems(owner,now,runway),quiet=now>0&&quietHoursActive(state.preferences,now);
  const due=rows.filter(item=>noticeMatches(item,state.status[item.id],"due",now));
  return <Link className={styles.todayCard} href="/hub?view=notices" aria-label="Open my personal noticeboard">
    <span className={styles.todayIcon}>{quiet?<Moon size={21}/>:<Bell size={21}/>}</span><div><strong>School reminders</strong><p>{corrupt?"Local records unavailable":quiet?"Quiet hours · reminder badges paused":now?due.length?due.length+" "+(due.length===1?"reminder ready":"reminders ready"):"No reminders ready":"Loading local reminders…"}</p><small>My personal Noticeboard · in-app only</small></div><ChevronRight size={20}/>
  </Link>;
}
export function SchoolReminderCard({owner,now,runway}:{owner:string;now:number;runway?:readonly RunwayEntry[]}){return owner?<SchoolReminderCardBody key={owner} owner={owner} now={now} runway={runway}/>:null;}
function SchoolBoard({owner,subjects,runway}:Props){
  const now=useLocalClock(),{state,corrupt,rows}=useBoardItems(owner,now,runway);
  const [filter,setFilter]=useState<NoticeFilter>("all"),[origin,setOrigin]=useState<NoticeOrigin|"all">("all"),[subjectFilter,setSubjectFilter]=useState("all"),[query,setQuery]=useState("");
  const [editor,setEditor]=useState<SchoolNotice|"new"|null>(null),[settings,setSettings]=useState(false),[deleting,setDeleting]=useState<SchoolNotice|null>(null);
  const [message,setMessage]=useState(""),[error,setError]=useState(""),[undo,setUndo]=useState<{id:string;before?:NoticeStatus;after?:NoticeStatus}|null>(null);
  const counts=Object.fromEntries(noticeFilters.map(f=>[f,rows.filter(item=>noticeMatches(item,state.status[item.id],f,now)).length])) as Record<NoticeFilter,number>;
  const quiet=now>0&&quietHoursActive(state.preferences,now);
  const visible=rows.filter(item=>noticeMatches(item,state.status[item.id],filter,now)&&(origin==="all"||item.origin===origin)&&
    (subjectFilter==="all"||(subjectFilter==="general"?!item.subjectPath:item.subjectPath===subjectFilter))&&
    [item.title,item.body,item.sourceLabel,subjects.find(s=>s.path===item.subjectPath)?.name??""].join(" ").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const subjectOptions=[...new Map([...subjects.map(s=>[s.path,s.name+" · "+s.board] as const),...rows.filter(r=>r.subjectPath&&!subjects.some(s=>s.path===r.subjectPath)).map(r=>[r.subjectPath!,"Saved course: "+r.subjectPath!.split("/").at(-2)?.replaceAll("-"," ")] as const)])];
  function acted(id:string,action:NoticeAction){
    const outcome=updateSchoolNoticeStatus(owner,id,action);
    if(!outcome.ok){setError(outcome.error);return;}
    setError("");setUndo({id,before:outcome.before,after:outcome.after});
    setMessage(action.kind==="dismiss"?"Dismissed from your inbox only.":action.kind==="snooze"?"Snoozed in this browser; date unchanged.":action.kind==="restore"?"Restored to your inbox.":action.kind==="wake"?"Snooze ended.":action.kind==="read"?"Marked read.":"Marked unread.");
  }
  function undoAction(){
    if(!undo)return;
    if(undoSchoolNoticeStatus(owner,undo.id,undo.before,undo.after)){setMessage("Last action undone.");setUndo(null);setError("");}
    else {setError("This item changed elsewhere, so its old state could not be restored safely.");setUndo(null);}
  }
  function showForm(){setEditor("new");setSettings(false);setDeleting(null);setMessage("");setError("");}
  return <div className={styles.page}>
    <header className={styles.hero}><div><span className={styles.eyebrow}>MY DESK · SCHOOL LIFE</span><h2>School Noticeboard</h2><p>Keep track of things you need to remember, school updates you record, assignments and upcoming events, all in one personal inbox.</p><div className={styles.heroActions}>
      <button type="button" className={styles.primary} onClick={showForm} disabled={corrupt}><Plus size={18}/> Add notice or reminder</button>
      <button type="button" className={styles.secondary} onClick={()=>{setSettings(value=>!value);setEditor(null);setDeleting(null);}}><Settings size={17}/> Preferences</button>
    </div></div><div className={styles.heroArt} aria-hidden><Bell size={44}/><span><CalendarDays size={24}/></span></div></header>
    <p className={styles.notice}><Inbox size={18}/><span><strong>Your personal board, not a school messaging service.</strong> Notices from a school or platform are manually recorded by you. The board reads only items already saved in My Desk. No teacher messaging, live school account access, email or push notifications.</span></p>
    {corrupt&&<p role="alert" className={styles.error}>Noticeboard data could not be read safely. Previous records have not been replaced.</p>}
    <section className={styles.metrics} aria-label="Noticeboard overview">
      <button type="button" className={styles.metric} onClick={()=>setFilter("unread")}><Eye size={18}/><strong>{now?counts.unread:"—"}</strong><span>Unread items</span></button>
      <button type="button" className={styles.metric} onClick={()=>setFilter("due")}><Bell size={18}/><strong>{quiet?"Quiet":now?counts.due:"—"}</strong><span>{quiet?"Quiet hours active":"Reminders ready"}</span></button>
      <button type="button" className={styles.metric} onClick={()=>setFilter("upcoming")}><CalendarDays size={18}/><strong>{now?counts.upcoming:"—"}</strong><span>Upcoming</span></button>
      <button type="button" className={styles.metric} onClick={()=>setFilter("snoozed")}><Clock size={18}/><strong>{now?counts.snoozed:"—"}</strong><span>Snoozed</span></button>
    </section>
    {quiet&&<p className={styles.hint}><Moon size={17}/> Quiet hours are active until {state.preferences.quietEnd}. Your reminder list is still available if you choose to open it.</p>}
    {settings&&<ReminderSettings owner={owner} initial={state.preferences} onClose={()=>setSettings(false)} onSaved={()=>{setSettings(false);setMessage("Reminder preferences saved.");setError("");}}/>}
    {editor&&<NoticeForm key={editor==="new"?"new":editor.id} owner={owner} subjects={subjects} notice={editor==="new"?undefined:editor}
      onClose={()=>setEditor(null)} onSaved={()=>{setMessage(editor==="new"?"Personal record saved.":"Personal record updated.");setEditor(null);setFilter("all");setOrigin("all");setSubjectFilter("all");setQuery("");setUndo(null);setError("");}}/>}
    {message&&<div className={styles.success} role="status"><Check size={16}/><span>{message}</span>{undo&&<button className={styles.textLink} type="button" onClick={undoAction}>Undo</button>}</div>}
    {error&&<p className={styles.error} role="alert">{error}</p>}
    {deleting&&<div className={styles.editor} role="group" aria-label="Confirm permanent deletion"><h3>Remove this personal record?</h3><p className={styles.note}>{deleting.title} will be removed from this browser’s noticeboard. Nothing is removed from your school or any calendar.</p>
      <div className={styles.row}><button type="button" className={styles.secondary} onClick={()=>setDeleting(null)}>Keep record</button>
      <button type="button" className={styles.danger} onClick={()=>{if(deleteSchoolNotice(owner,deleting.id,deleting.updatedAt)){setMessage("Personal record removed.");setUndo(null);setError("");setDeleting(null);}else setError("This item changed or could not be removed safely. Reopen it first.");}}>Delete personal record</button></div>
    </div>}
    <section className={styles.list} aria-label="My school noticeboard">
      <div className={styles.toolbar}><h3>{filterName[filter]}</h3><span className={styles.counter}>{visible.length} {visible.length===1?"item":"items"}</span></div>
      <nav className={styles.tabs} aria-label="Noticeboard filter">{noticeFilters.map(id=><button key={id} type="button" aria-pressed={filter===id} onClick={()=>setFilter(id)}>{filterName[id]}{now&&!(quiet&&id==="due")?<span>{counts[id]}</span>:null}</button>)}</nav>
      <div className={styles.filters}><label className={styles.search}><Search size={17}/><span className={styles.srOnly}>Search notices</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search notices, events, deadlines…"/></label>
        <label className={styles.field}><span className={styles.srOnly}>Source filter</span><select value={origin} onChange={e=>setOrigin(e.target.value as NoticeOrigin|"all")}><option value="all">All sources</option>{Object.entries(origins).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label className={styles.field}><span className={styles.srOnly}>Subject filter</span><select value={subjectFilter} onChange={e=>setSubjectFilter(e.target.value)}><option value="all">All subjects</option><option value="general">General / school-wide</option>{subjectOptions.map(([path,label])=><option key={path} value={path}>{label}</option>)}</select></label>
      </div>
      {!visible.length?<div className={styles.empty}><Inbox size={30}/><h4>{now?"Nothing here yet":"Loading your local records…"}</h4><p>{now?filter==="all"?"Record a notice or reminder, or add an assignment, assessment or calendar event.":"Try a different filter or return to your inbox.":"Checking items saved on this device."}</p>{now?<button type="button" className={styles.secondary} onClick={()=>{setFilter("all");setQuery("");setOrigin("all");setSubjectFilter("all");}}>{filter==="all"?"Clear filters":"Go to inbox"}</button>:null}</div>:
      <div className={styles.cardList}>{visible.map(item=>{
        const manual=item.manualId?state.notices.find(n=>n.id===item.manualId):undefined;
        return <NoticeCard key={item.id} item={item} status={state.status[item.id]} now={now} quiet={quiet&&filter!=="due"} subject={subjects.find(s=>s.path===item.subjectPath)} onAction={acted}
          onEdit={manual?()=>{setEditor(manual);setSettings(false);setDeleting(null);}:undefined} onDelete={manual?()=>{setDeleting(manual);setEditor(null);setSettings(false);}:undefined}/>;
      })}</div>}
      <p className={styles.small}>Automatic items use saved dates within the next 14 days, plus open assignments up to 30 days overdue. Your current recurring timetable honours recorded terms, holidays and rotation. Read, snooze and dismiss affect this board only; they never complete an assignment, change a calendar or mark an assessment.</p>
    </section>
    <footer className={styles.footer}><span>Private to this profile · stored in the current browser only</span><div className={styles.row}><Link href="/hub?view=assignments">Assignments <ChevronRight size={15}/></Link><Link href="/hub?view=assessments">School assessments <ChevronRight size={15}/></Link><Link href="/hub?view=plan">Planner <ChevronRight size={15}/></Link></div></footer>
  </div>;
}
export function SchoolNoticeboard(props:Props){return props.owner?<SchoolBoard key={props.owner} {...props}/>:<p className={styles.note}>Your noticeboard will open when your private profile is ready.</p>;}
