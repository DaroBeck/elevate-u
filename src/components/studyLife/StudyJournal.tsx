"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, CalendarCheck, Clock3, FileText, Search, Pencil, Undo2, Trash2, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useOwnedHubActivity } from "@/components/hub/hubActivityStorage";
import { usePlannerEntries } from "@/components/hub/StudyPlanner";
import { readAssignments, subscribeAssignments } from "@/lib/studentAssignmentsStorage";
import type { StudySubject } from "@/lib/studyWorkspace";
import { journalPlanOptions,journalSearch,journalSessionOptions,saveJournalEntry,type JournalDraft,type StudyJournalEntry } from "@/lib/studyJournal";
import { updateStudyJournal,useStudyJournal } from "@/lib/studyJournalStorage";
import "./study-life-notes.css";

const blank:JournalDraft={accomplishment:"",difficulty:"",nextStep:"",subjectPath:"",topic:""};
const noAssignments:ReturnType<typeof readAssignments>=[];
const dateLabel=(at:number)=>new Date(at).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
const timeLabel=(seconds:number)=>seconds<60?seconds+" sec":Math.floor(seconds/60)+" min";
const dayLabel=(date:string)=>new Date(date+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
function editDraft(row:StudyJournalEntry):JournalDraft{return {accomplishment:row.accomplishment,difficulty:row.difficulty,nextStep:row.nextStep,subjectPath:row.subjectPath??"",topic:row.topic??"",activityId:row.activity?.id??"",planId:row.plan?.id??"",assignmentId:row.assignment?.id??""};}

export function StudyJournal({owner,subjects}:{owner:string;subjects:readonly StudySubject[]}){
  const rows=useStudyJournal(owner),activities=useOwnedHubActivity(),plans=usePlannerEntries(owner);
  const assignments=useSyncExternalStore(subscribeAssignments,()=>readAssignments(owner),()=>noAssignments);
  const searchParams=useSearchParams(),requestedSession=searchParams.get("session");
  const [draft,setDraft]=useState<JournalDraft>(blank),[editing,setEditing]=useState<string>(),[query,setQuery]=useState(""),[subjectFilter,setSubjectFilter]=useState(""),[feedback,setFeedback]=useState(""),[deleteId,setDeleteId]=useState<string>(),[deleted,setDeleted]=useState<StudyJournalEntry>();
  const [clock,setClock]=useState(()=>Date.now());
  useEffect(()=>{const interval=window.setInterval(()=>setClock(Date.now()),30_000);return ()=>window.clearInterval(interval);},[]);
  const sessionOptions=useMemo(()=>journalSessionOptions(activities,clock),[activities,clock]);
  const planOptions=useMemo(()=>journalPlanOptions(plans),[plans]);
  const assignmentOptions=useMemo(()=>assignments.map(row=>({id:row.id,title:row.title,subjectPath:row.subjectPath})),[assignments]);
  const names=useMemo(()=>Object.fromEntries(subjects.map(s=>[s.path,s.name+" · "+s.level+" · "+s.board])),[subjects]);
  const editorRef=useRef<HTMLFormElement>(null);
  useEffect(()=>{if(editing)editorRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();},[editing]);
  const editingRow=rows.find(row=>row.id===editing),requested=sessionOptions.find(row=>row.id===requestedSession);
  const previouslyReflected=requested&&rows.find(row=>row.activity?.id===requested.id);
  const activityId=draft.activityId??(requested&&!previouslyReflected?requested.id:"");
  const activeSession=sessionOptions.find(row=>row.id===activityId)??(editingRow?.activity&&editingRow.activity.id===activityId?editingRow.activity:undefined);
  const activePlan=planOptions.find(row=>row.id===draft.planId)??(editingRow?.plan&&editingRow.plan.id===draft.planId?editingRow.plan:undefined);
  const activeAssignment=assignmentOptions.find(row=>row.id===draft.assignmentId)??(editingRow?.assignment&&editingRow.assignment.id===draft.assignmentId?editingRow.assignment:undefined);
  const linkedSubject=activeSession?.subjectPath??activePlan?.subjectPath??activeAssignment?.subjectPath;
  const selectedSubject=linkedSubject??draft.subjectPath??"";
  const shown=journalSearch(rows,query,subjectFilter,names);
  function startEdit(row:StudyJournalEntry){
    setDraft(editDraft(row));setEditing(row.id);setFeedback("Editing reflection.");setDeleteId(undefined);
  }
  function save(event:FormEvent){
    event.preventDefault();
    const ok=updateStudyJournal(owner,existing=>saveJournalEntry(existing,{...draft,activityId,subjectPath:selectedSubject},{activities:sessionOptions,plans:planOptions,assignments:assignmentOptions},editing??crypto.randomUUID(),Date.now()));
    if(ok){setFeedback(editing?"Reflection updated.":"Reflection saved. No extra study time or XP added.");setDraft({...blank,activityId:""});setEditing(undefined);}
    else setFeedback("Could not save. Add a thought, check the session has no other reflection, linked resources share a subject, and browser storage is available.");
  }
  function deleteEntry(row:StudyJournalEntry){
    if(updateStudyJournal(owner,existing=>existing.filter(item=>item.id!==row.id))){setDeleted(row);setDeleteId(undefined);if(editing===row.id){setEditing(undefined);setDraft({...blank,activityId:""});}setFeedback("Reflection removed; undo available.");}
    else setFeedback("Couldn't remove reflection.");
  }
  return <div className="sl-life">
    <section className="sl-hero sl-journal-hero"><div><p className="sl-eyebrow"><BookOpen size={16}/> Reflection and improvement</p><h2>Study journal</h2><p>Take a minute to record what you achieved, where you got stuck, and one next step. Over time, your reflections become a useful map of your learning.</p></div><Link href="/hub?view=progress" className="sl-action">See study progress <ArrowRight size={16}/></Link></section>
    <div className="sl-stats"><div className="hub-card"><span>Reflections</span><strong>{rows.length}</strong><small>Your private notebook</small></div><div className="hub-card"><span>Linked sessions</span><strong>{rows.filter(row=>row.activity).length}</strong><small>Actual recorded study</small></div><div className="hub-card"><span>Next steps noted</span><strong>{rows.filter(row=>row.nextStep.trim()).length}</strong><small>Suggestions for you, not a backlog</small></div></div>
    {requestedSession&&!requested&&<p className="hub-card sl-panel sl-muted">The requested session isn’t present in this profile’s activity history. You can still write a personal reflection.</p>}
    {previouslyReflected&&!editing&&<section className="hub-card sl-panel sl-linked"><div><h3>You’ve reflected on this session</h3><p>{requested?.title} · {requested&&dateLabel(requested.endedAt)}</p></div><button className="sl-action" onClick={()=>startEdit(previouslyReflected)}><Pencil size={16}/> Edit reflection</button></section>}
    <form ref={editorRef} className="hub-card sl-panel sl-editor" onSubmit={save} aria-label="Write a reflection">
      <header><div><h3>{editing?"Edit your reflection":"A minute to reflect"}</h3><p className="sl-muted">One thought is enough. All fields are optional except at least one reflection.</p></div>{editing&&<button type="button" className="sl-action" onClick={()=>{setEditing(undefined);setDraft({...blank,activityId:""});}}>Cancel edit</button>}</header>
      <div className="sl-fields">
        <label>Recorded study session (optional)<select value={activityId} onChange={e=>setDraft({...draft,activityId:e.target.value})}><option value="">No linked session</option>{sessionOptions.filter(row=>!rows.some(entry=>entry.id!==editing&&entry.activity?.id===row.id)).map(row=><option key={row.id} value={row.id}>{dateLabel(row.endedAt)} · {row.subject?row.subject+" · ":""}{row.title} ({timeLabel(row.seconds)})</option>)}{editingRow?.activity&&!sessionOptions.some(row=>row.id===editingRow.activity?.id)&&<option value={editingRow.activity.id}>{editingRow.activity.title} (historical session)</option>}</select></label>
        <label>Planner block or resource (optional)<select value={draft.planId??""} onChange={e=>setDraft({...draft,planId:e.target.value})}><option value="">No linked block</option>{planOptions.map(row=><option key={row.id} value={row.id}>{dayLabel(row.date)} · {row.title}{row.completedOn?" · completed":""}</option>)}{editingRow?.plan&&!planOptions.some(row=>row.id===editingRow.plan?.id)&&<option value={editingRow.plan.id}>{editingRow.plan.title} (historical block)</option>}</select></label>
        <label>Assignment (optional)<select value={draft.assignmentId??""} onChange={e=>setDraft({...draft,assignmentId:e.target.value})}><option value="">No assignment</option>{assignmentOptions.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}{editingRow?.assignment&&!assignmentOptions.some(row=>row.id===editingRow.assignment?.id)&&<option value={editingRow.assignment.id}>{editingRow.assignment.title} (historical assignment)</option>}</select></label>
        <label>Subject<select value={selectedSubject} disabled={Boolean(linkedSubject)} onChange={e=>setDraft({...draft,subjectPath:e.target.value})}><option value="">General / personal</option>{subjects.map(s=><option key={s.path} value={s.path}>{names[s.path]}</option>)}{selectedSubject&&!subjects.some(s=>s.path===selectedSubject)&&<option value={selectedSubject}>{activeSession?.subject??"Linked or previously saved subject"}</option>}</select></label>
        <label className="sl-wide">Topic or skill (optional)<input value={draft.topic??""} maxLength={150} placeholder="e.g. Enzyme kinetics or essay structure" onChange={e=>setDraft({...draft,topic:e.target.value})}/></label>
      </div>
      {activeSession&&<div className="sl-context"><Clock3 size={16}/> Recorded session: {activeSession.title} · {timeLabel(activeSession.seconds)} · {dateLabel(activeSession.endedAt)}</div>}
      {activePlan&&<div className="sl-context"><CalendarCheck size={16}/> Planned resource: {activePlan.title}{activePlan.sourceHref&&<Link href={activePlan.sourceHref} className="hub-link">Open linked resource</Link>}</div>}
      <label>What did I accomplish?<textarea rows={3} maxLength={2000} value={draft.accomplishment} onChange={e=>setDraft({...draft,accomplishment:e.target.value})} placeholder="What can I do now that I couldn't before?"/></label>
      <label>What was difficult?<textarea rows={3} maxLength={2000} value={draft.difficulty} onChange={e=>setDraft({...draft,difficulty:e.target.value})} placeholder="One thing I need to practise again…"/></label>
      <label>What is my next step?<textarea rows={2} maxLength={1000} value={draft.nextStep} onChange={e=>setDraft({...draft,nextStep:e.target.value})} placeholder="A small, achievable next action"/></label>
      <div className="sl-inline"><button className="sl-primary" type="submit" disabled={![draft.accomplishment,draft.difficulty,draft.nextStep].some(value=>value.trim())}>{editing?"Update reflection":"Save reflection"}</button><span className="sl-muted">Private to this profile and browser. No XP or extra time is recorded.</span></div>
    </form>
    <p className="sl-feedback" role="status">{feedback}</p>
    {deleted&&<button className="sl-action" onClick={()=>{if(updateStudyJournal(owner,existing=>existing.some(row=>row.id===deleted.id)?existing:[deleted,...existing].sort((a,b)=>b.createdAt-a.createdAt))){setDeleted(undefined);setFeedback("Reflection restored.");}else setFeedback("Couldn't restore.");}}><Undo2 size={16}/> Undo remove</button>}
    <section className="hub-card sl-panel">
      <header><div><h3><BookOpen size={19}/> Reflection history</h3><p className="sl-muted">{shown.length} {shown.length===1?"entry":"entries"} shown</p></div></header>
      <div className="sl-fields"><label><Search size={16}/> Search reflections<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search notes, topics or assignments"/></label><label>Filter subject<select value={subjectFilter} onChange={e=>setSubjectFilter(e.target.value)}><option value="">All subjects</option><option value="none">General</option>{subjects.map(s=><option key={s.path} value={s.path}>{names[s.path]}</option>)}{[...new Set(rows.map(row=>row.subjectPath).filter((p):p is string=>Boolean(p&&!names[p])))].map(p=><option value={p} key={p}>{p.split("/").slice(2).join(" · ").replaceAll("-"," ")}</option>)}</select></label></div>
      {shown.length?shown.map(row=><article key={row.id} className="sl-journal-entry"><header><div><p className="sl-eyebrow">{dateLabel(row.activity?.endedAt??row.createdAt)}</p><h4>{row.topic||row.activity?.title||row.plan?.title||row.assignment?.title||"Personal reflection"}</h4><p className="sl-muted">{row.subjectPath?names[row.subjectPath]??row.activity?.subject??"Linked subject":"General"}{row.activity?" · "+timeLabel(row.activity.seconds):""}</p></div><div className="sl-inline"><button className="sl-icon" aria-label="Edit reflection" onClick={()=>startEdit(row)}><Pencil size={16}/></button><button className="sl-icon" aria-label="Remove reflection" onClick={()=>setDeleteId(row.id)}><Trash2 size={16}/></button></div></header>
        {row.accomplishment&&<div className="sl-reflection"><strong>Accomplished</strong><p>{row.accomplishment}</p></div>}{row.difficulty&&<div className="sl-reflection"><strong>Difficulties</strong><p>{row.difficulty}</p></div>}{row.nextStep&&<div className="sl-reflection sl-next-step"><strong>Next step</strong><p>{row.nextStep}</p></div>}
        <div className="sl-inline">{row.plan&&<Link className="sl-action" href={row.plan.sourceHref??"/hub?view=plan&day="+encodeURIComponent(row.plan.date)+"#plan-entry-"+encodeURIComponent(row.plan.id)}><CalendarCheck size={14}/>{row.plan.title}</Link>}{row.assignment&&<Link className="sl-action" href={"/hub?view=assignments&assignmentId="+encodeURIComponent(row.assignment.id)}><FileText size={14}/>{row.assignment.title}</Link>}</div>
        {deleteId===row.id&&<div className="sl-inline"><span>Remove this private reflection?</span><button className="sl-action" onClick={()=>deleteEntry(row)}>Remove entry</button><button className="sl-action" onClick={()=>setDeleteId(undefined)}>Keep entry</button></div>}
      </article>):<div className="sl-empty"><BookOpen size={25}/><h4>{rows.length?"No matching reflections":"The first page is yours"}</h4><p>{rows.length?"Try a shorter search or another subject.":"Save one short reflection after a study session. You can search your history later."}</p></div>}
    </section>
  </div>;
}
