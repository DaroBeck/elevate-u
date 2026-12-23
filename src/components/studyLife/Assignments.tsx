"use client";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {BookOpen,CalendarDays,Check,Clock3,FileText,Link2,Paperclip,Plus,Search,Trash2,ExternalLink,ChevronRight,CheckCircle2,Sparkles} from "lucide-react";
import {useCallback,useEffect,useMemo,useState,useSyncExternalStore,type FormEvent} from "react";
import type {StudySubject} from "@/lib/studyWorkspace";
import {assignmentStatuses,assignmentProgress,assignmentSubmissionStates,repeatAssignmentDates,assignmentPriorities,assignmentKinds,assignmentClosed,assignmentHref,assignmentPlanKey,assignmentViewMatches,sortedAssignments,assignmentWorkload,safeAssignmentLink,type AssignmentPlanResult,type AssignmentSort,type AssignmentSubmission,type AssignmentStatus,type AssignmentKind,type AssignmentPriority,type AssignmentView,type StudentAssignment} from "@/lib/studentAssignments";
import {addAssignment,addAssignmentSeries,assignmentStorageReadable,emptyAssignmentSnapshot,readAssignments,removeAssignment,subscribeAssignments,updateAssignment} from "@/lib/studentAssignmentsStorage";
import { dateKey,dayAt,parsePlanner,type PlannerEntry } from "@/lib/studyPlanner";
import { plannerStorageKey } from "@/lib/plannedStudy";
import { usePlannerEntries,addPrepSessions } from "@/components/hub/StudyPlanner";
import { readPlanPreferences } from "@/components/hub/PlanPreferences";
import { readWeekPreferences } from "@/components/hub/WeekPreferences";
import { readUsualWeek } from "@/components/hub/usualWeekStorage";
import { readExternalCalendars } from "@/components/hub/externalCalendars";
import {schoolDayBusyBlocks} from "@/lib/schoolDayStorage";
import { projectUsualWeek } from "@/lib/usualWeek";
import { weekStart } from "@/lib/hubWeek";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { useNow } from "@/components/studyTimer/useStudyTimer";
import { saveNotebookQuickNote,quickNoteLength } from "@/lib/notebookQuickCapture";
import { addNotebookAttachments,deleteNotebookAttachment,deleteNotebookAttachments,displayAttachmentSize,listNotebookAttachments,prepareNotebookAttachment,type NotebookAttachment } from "@/lib/notebookAttachments";
import "./assignments.css";

const button="assignment-button";
const formatDay=(value?:string)=>value?new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",weekday:"short"}).format(dayAt(value)):"No deadline";
const addDay=(date:string,offset:number)=>{const d=dayAt(date);d.setDate(d.getDate()+offset);return dateKey(d);};
const humanMinutes=(m:number)=>m>=60?Math.floor(m/60)+"h"+(m%60?" "+m%60+"m":""):m+" min";
const field=(value?:string)=>value??"";
const activeStatuses=Object.entries(assignmentStatuses) as [AssignmentStatus,string][];
const viewTabs:readonly {id:AssignmentView;label:string}[]=[{id:"todo",label:"To-do"},{id:"all",label:"All"},{id:"upcoming",label:"Upcoming"},{id:"past",label:"Past"},{id:"today",label:"Due today"},{id:"week",label:"This week"},{id:"overdue",label:"Overdue"},{id:"no-date",label:"No deadline"},{id:"completed",label:"Submitted & completed"}];
const noDates:readonly string[]=[];
type Settings={blockMinutes:25|45|60;dailyMinutes:number;horizonDays:number};
const defaults:Settings={blockMinutes:45,dailyMinutes:120,horizonDays:28};
type Preview={plan:AssignmentPlanResult;ids:string[];settings:Settings;signature:string};
const sig=(rows:readonly Omit<PlannerEntry,"id">[])=>JSON.stringify(rows.map(r=>[r.planKey,r.title,r.date,r.time,r.duration,r.subjectKey??"",r.sourceHref??""]));

function readPlan(owner:string,items:StudentAssignment[],settings:Settings,examDates:readonly string[],now=Date.now()){
  const raw=localStorage.getItem(plannerStorageKey(owner));
  if(raw!==null&&!Array.isArray(JSON.parse(raw)))throw new Error("The planner cannot be read safely.");
  const entries=parsePlanner(raw??"[]");
  if(raw&&JSON.parse(raw).length!==entries.length)throw new Error("Some existing calendar entries cannot be read safely. No assignment blocks were scheduled.");
  const today=dateKey(new Date(now));
  const dates=Array.from({length:settings.horizonDays+1},(_,i)=>addDay(today,i-1));
  const usual=projectUsualWeek(readUsualWeek(owner),dates);
  const external=readExternalCalendars(owner).flatMap(calendar=>calendar.events.map(e=>({...e,time:e.allDay?"00:00":e.time,duration:e.allDay?Math.max(1440,e.duration):e.duration})));
  const busy=[...schoolDayBusyBlocks(owner),...usual.filter(e=>e.kind!=="free").map(e=>({date:e.date,time:e.start,duration:e.duration})),...external.map(e=>({date:e.date,time:e.time,duration:e.duration}))];
  const busyDays=dates.filter(date=>readWeekPreferences(owner,weekStart(date)).busy);
  const pausedSubjects=Object.fromEntries(dates.map(date=>[date,readWeekPreferences(owner,weekStart(date)).paused]));
  return assignmentWorkload(items,{...settings,now,entries,busy,free:usual.filter(e=>e.kind==="free").map(e=>({...e,time:e.start})),examDates,busyDays,pausedSubjects,availability:readPlanPreferences(owner).availability});
}

function safeLabel(s?:StudySubject){return s?s.name+" · "+s.level+" · "+s.board:"General";}
function HomeworkBadge({row,today,now}:{row:StudentAssignment;today:string;now:number}){
  const late=assignmentViewMatches(row,"overdue",today,today,now);return <span className={"assignment-badge "+(late?"late":row.priority==="high"?"high":"")}>{assignmentClosed(row)?assignmentStatuses[row.status]:late?"Overdue":row.priority==="high"?"High priority":assignmentStatuses[row.status]}</span>;
}
function EditAssignment({owner,subjects,onSaved,onClose,row,template}:{owner:string;subjects:readonly StudySubject[];onSaved:(row:StudentAssignment)=>void;onClose:()=>void;row?:StudentAssignment;template?:StudentAssignment}){
  const initial=row??template;
  const [title,setTitle]=useState(initial?.title??"");
  const [examContext,setExamContext]=useState(initial?.examContext??"");
  const [frequency,setFrequency]=useState<"once"|"daily"|"weekly"|"fortnightly"|"monthly">("once");
  const [count,setCount]=useState(4);

  const [subject,setSubject]=useState(field(initial?.subjectPath));
  const [due,setDue]=useState(field(row?.dueDate));
  const [dueTime,setDueTime]=useState(field(row?.dueTime));
  const [estimate,setEstimate]=useState(initial?.estimateMinutes??60);
  const [kind,setKind]=useState<AssignmentKind>(initial?.kind??"homework");
  const [priority,setPriority]=useState<AssignmentPriority>(initial?.priority??"normal");
  const [instructions,setInstructions]=useState(initial?.instructions??"");
  const [link,setLink]=useState(field(initial?.submissionLink));
  const [error,setError]=useState("");
  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!title.trim()||!Number.isInteger(estimate)||estimate<5||estimate>6000||link.trim()&&!safeAssignmentLink(link.trim())){setError("Use a name, a duration from 5 to 6000 minutes and a valid HTTP(S) or ElevateU link.");return;}
    const patch={title:title.trim(),examContext,dueAt:row?.dueDate===due&&field(row?.dueTime)===dueTime?row?.dueAt:undefined,subjectPath:subject||undefined,dueDate:due||undefined,dueTime:due?dueTime||undefined:undefined,estimateMinutes:estimate,kind,priority,instructions,submissionLink:link.trim()||undefined};
    const r=row?updateAssignment(owner,row.id,patch,row.updatedAt):frequency!=="once"?addAssignmentSeries(owner,patch,frequency,count):addAssignment(owner,patch);
    if(r.ok)onSaved(r.assignment);else setError(r.error);
  }
  return <form className="assignment-card assignment-editor" onSubmit={save}>
    <div className="assignment-section-heading"><div><p className="assignment-eyebrow">{row?"Update details":"Your next deadline"}</p><h3>{row?"Edit assignment":"Add an assignment"}</h3></div><button type="button" className={button} onClick={onClose}>Cancel</button></div>
    <label className="assignment-field">Assignment title<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Chemistry amounts of substance worksheet" maxLength={100}/></label>
    <div className="assignment-form-grid">
      <label className="assignment-field">Subject<select value={subject} onChange={e=>setSubject(e.target.value)}><option value="">General / independent study</option>{subject&&!subjects.some(s=>s.path===subject)&&<option value={subject}>{subject}</option>}{subjects.map(s=><option key={s.path} value={s.path}>{safeLabel(s)}</option>)}</select></label>
      <label className="assignment-field">Type<select value={kind} onChange={e=>setKind(e.target.value as AssignmentKind)}>{Object.entries(assignmentKinds).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label className="assignment-field">Deadline date <small>Optional — separate from when you work</small><input type="date" value={due} min="2000-01-01" max="2099-12-31" onChange={e=>setDue(e.target.value)}/></label>
      <label className="assignment-field">Deadline time <small>Optional</small><input type="time" value={dueTime} disabled={!due} onChange={e=>setDueTime(e.target.value)}/></label>
      <label className="assignment-field">Estimated work (minutes)<input type="number" required min={5} max={6000} value={estimate} onChange={e=>setEstimate(Number(e.target.value))}/></label>
      <label className="assignment-field">Priority<select value={priority} onChange={e=>setPriority(e.target.value as AssignmentPriority)}>{Object.entries(assignmentPriorities).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    </div>
    <label className="assignment-field">Linked exam or class assessment <small>Optional context, e.g. Paper 2 / December mock. This does not add an official exam.</small><input value={examContext} onChange={e=>setExamContext(e.target.value)} maxLength={160} placeholder="Paper, mock or test"/></label>
    {!row&&<div className="assignment-form-grid"><label className="assignment-field">Repeat deadline<select value={frequency} onChange={e=>setFrequency(e.target.value as typeof frequency)}><option value="once">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="fortnightly">Every two weeks</option><option value="monthly">Monthly</option></select></label>{frequency!=="once"&&<label className="assignment-field">Number of occurrences<input type="number" min={1} max={24} required value={count} onChange={e=>setCount(Number(e.target.value))}/></label>}</div>}
    {!row&&frequency!=="once"&&<p className="assignment-muted">Each deadline is a separate task, with its own progress. {due?repeatAssignmentDates(due,frequency,count).map(d=>formatDay(d)).join(" · "):"Choose the first deadline."}</p>}
    <label className="assignment-field">Instructions / brief<textarea value={instructions} onChange={e=>setInstructions(e.target.value)} maxLength={12000} rows={4} placeholder="Paste the teacher’s instructions, success criteria or required reading."/></label>
    <label className="assignment-field">Hand-in / submission link<input value={link} onChange={e=>setLink(e.target.value)} maxLength={2048} placeholder="https://…" inputMode="url"/><small>Opens the website you supply. ElevateU never submits your work for you.</small></label>
    {error&&<p role="alert" className="assignment-alert">{error}</p>}
    <button className={button+" primary"} type="submit"><Check size={17}/>{row?"Save changes":"Create assignment"}</button>
  </form>;
}

function AssignmentFiles({owner,id,onError}:{owner:string;id:string;onError:(message:string)=>void}){
  // The same validated IndexedDB attachment store as Notebook, with a separate assignment namespace.
  const scope="assignment:"+owner;
  const [files,setFiles]=useState<NotebookAttachment[]>([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{let current=true;void listNotebookAttachments(scope,id).then(rows=>{if(current)setFiles(rows);}).catch(()=>{if(current)setError("Local files could not be opened in this browser.");});return()=>{current=false;};},[scope,id]);
  async function upload(file:File){
    setLoading(true);setError("");
    try{const prepared=await prepareNotebookAttachment(file,file.name);await addNotebookAttachments(scope,id,[prepared]);setFiles(await listNotebookAttachments(scope,id));}
    catch(e){setError(e instanceof Error?e.message:"Could not save this file.");}
    finally{setLoading(false);}
  }
  function download(file:NotebookAttachment){const url=URL.createObjectURL(file.blob),a=document.createElement("a");a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
  async function remove(file:NotebookAttachment){setLoading(true);try{await deleteNotebookAttachment(scope,id,file.id);setFiles(await listNotebookAttachments(scope,id));}catch{onError("Could not remove the attachment.");}finally{setLoading(false);}}
  return <div>
    <p className="assignment-subtitle">Local attachments <small>PDF and images, up to 8 MB each</small></p>
    <label className="assignment-file-input"><Paperclip size={16}/><span>Attach a file</span><input disabled={loading} aria-label="Attach assignment file" type="file" accept="application/pdf,image/png,image/jpeg,image/webp,image/gif" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void upload(f);}}/></label>
    {files.map(file=><div key={file.id} className="assignment-resource"><FileText size={18}/><div><button type="button" className="assignment-textbutton" onClick={()=>download(file)}>{file.name}</button><small>{displayAttachmentSize(file.size)} · on this device</small></div><button type="button" className={button} disabled={loading} aria-label={"Remove "+file.name} onClick={()=>void remove(file)}><Trash2 size={15}/></button></div>)}
    {loading&&<p role="status" className="assignment-muted">Working with local files…</p>}
    {error&&<p role="alert" className="assignment-alert">{error}</p>}
    <p className="assignment-muted">Files stay in this browser; for Word, Slides or other documents, attach their link below.</p>
  </div>;
}

type LocalDraft={version:number;draft:string;finalWork:string;feedback:string;remaining:string};
const localDraftKey=(owner:string,id:string)=>"elevateu:assignment-draft:v1:"+encodeURIComponent(owner)+":"+id;
function readLocalDraft(owner:string,row:StudentAssignment):LocalDraft|undefined{
  try{const raw=sessionStorage.getItem(localDraftKey(owner,row.id));if(!raw||raw.length>100000)return;const x=JSON.parse(raw);
    if(!Number.isSafeInteger(x.version)||typeof x.draft!=="string"||x.draft.length>25000||typeof x.finalWork!=="string"||x.finalWork.length>25000||
      typeof x.feedback!=="string"||x.feedback.length>12000||typeof x.remaining!=="string"||x.remaining.length>10)return;
    return x;
  }catch{return;}
}
function writeLocalDraft(owner:string,id:string,data:LocalDraft){try{sessionStorage.setItem(localDraftKey(owner,id),JSON.stringify(data));return true;}catch{return false;}}
function clearLocalDraft(owner:string,id:string){try{sessionStorage.removeItem(localDraftKey(owner,id));}catch{/* Saved record remains authoritative. */}}
function AssignmentWorkspace({owner,row,subjects,entries,requestPlan,onMessage,onRemove}:{owner:string;row:StudentAssignment;subjects:readonly StudySubject[];entries:readonly PlannerEntry[];requestPlan:()=>void;onMessage:(message:string)=>void;onRemove:()=>void}){
  const [subtask,setSubtask]=useState("");
  const [linkTitle,setLinkTitle]=useState("");
  const [link,setLink]=useState("");
  const [initialDraft]=useState(()=>readLocalDraft(owner,row));
  const [version,setVersion]=useState(initialDraft?.version??row.updatedAt);
  const [draft,setDraft]=useState(initialDraft?.draft??row.draft);
  const [finalWork,setFinalWork]=useState(initialDraft?.finalWork??row.finalWork);
  const [feedback,setFeedback]=useState(initialDraft?.feedback??row.feedback);
  const [remaining,setRemaining]=useState(initialDraft?.remaining??(row.remainingMinutes===undefined?"":String(row.remainingMinutes)));
  const now=useNow(true,30000);
  const [deleteAsk,setDeleteAsk]=useState(false);
  const [fileWarning,setFileWarning]=useState("");
  const [receiptLink,setReceiptLink]=useState(row.receiptLink??"");
  const [receiptNote,setReceiptNote]=useState(row.receiptNote??"");
  const [privateNote,setPrivateNote]=useState("");
  const [progress,setProgress]=useState(row.progressPercent===undefined?"":String(row.progressPercent));
  const matching=entries.filter(e=>e.planKey===assignmentPlanKey(row.id)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const future=matching.filter(e=>e.status!=="done"&&e.status!=="skipped"&&+new Date(e.date+"T"+e.time)>=now);
  const complete=matching.filter(e=>e.status==="done").reduce((sum,e)=>sum+e.duration,0);
  const subject=subjects.find(s=>s.path===row.subjectPath);
  const dirty=draft!==row.draft||finalWork!==row.finalWork||feedback!==row.feedback||remaining!==(row.remainingMinutes===undefined?"":String(row.remainingMinutes));
  const stale=version!==row.updatedAt;
  const [pendingSave,setPendingSave]=useState<string>();
  function remember(patch:Partial<LocalDraft>={}){
    const success=writeLocalDraft(owner,row.id,{version,draft,finalWork,feedback,remaining,...patch});
    setPendingSave(success?"Draft kept on this device; save to the assignment when ready.":"Local draft could not be kept. Save the workspace before leaving.");
  }
  function update(patch:Partial<StudentAssignment>,message:string){
    // Actions on a stale workspace must not replace drafts from another tab.
    const result=updateAssignment(owner,row.id,patch,version);
    if(result.ok){setVersion(result.assignment.updatedAt);if(dirty)remember({version:result.assignment.updatedAt});onMessage(message);return result.assignment;}
    onMessage(result.error);return undefined;
  }
  function saveWorkspace(){
    const n=remaining.trim()===""?undefined:Number(remaining);
    if(n!==undefined&&(!Number.isInteger(n)||n<0||n>6000)){onMessage("Enter between 0 and 6000 minutes, or leave the remaining estimate blank.");return;}
    const notes=[...(row.history??[])];
    for(const [kind,value,previous] of [["draft",draft,row.draft],["feedback",feedback,row.feedback]] as const){if(value!==previous&&value.trim())notes.unshift({id:crypto.randomUUID(),kind,text:value.slice(0,5000),createdAt:Date.now()});}
    const saved=update({draft,finalWork,feedback,remainingMinutes:n,history:notes.slice(0,40)},"Assignment workspace saved.");
    if(saved){clearLocalDraft(owner,row.id);setPendingSave("Saved to this browser");}
  }
  function reload(){setVersion(row.updatedAt);setDraft(row.draft);setFinalWork(row.finalWork);setFeedback(row.feedback);setRemaining(row.remainingMinutes===undefined?"":String(row.remainingMinutes));clearLocalDraft(owner,row.id);setPendingSave(undefined);}
  function addSubtask(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!subtask.trim())return;if(row.subtasks.length>=100){onMessage("This checklist is full.");return;}if(update({subtasks:[...row.subtasks,{id:crypto.randomUUID(),label:subtask.trim(),done:false}]},"Checklist item added."))setSubtask("");}
  function addLink(event:FormEvent<HTMLFormElement>){event.preventDefault();const href=safeAssignmentLink(link.trim());if(!linkTitle.trim()||!href){onMessage("Enter a resource name and a valid HTTP(S) or ElevateU link.");return;}if(row.links.length>=40){onMessage("This assignment already has 40 links.");return;}if(update({links:[...row.links,{id:crypto.randomUUID(),label:linkTitle.trim(),href}]},"Resource linked.")){setLinkTitle("");setLink("");}}
  function createNote(){
    if(dirty){onMessage("Save your workspace before creating its Notebook page.");return;}
    const body=["Assignment workspace",row.dueDate?"Deadline: "+formatDay(row.dueDate)+(row.dueTime?" "+row.dueTime:""):"No deadline",row.instructions?"Instructions\n"+row.instructions:"",row.draft?"Draft\n"+row.draft:"",row.finalWork?"Final work\n"+row.finalWork:"",row.feedback?"Feedback\n"+row.feedback:"",row.subtasks.length?"Checklist\n"+row.subtasks.map(t=>(t.done?"✓ ":"□ ")+t.label).join("\n"):""].filter(Boolean).join("\n\n");
    if(body.length>quickNoteLength){onMessage("The workspace is too long for a quick Notebook copy. Create a new page in My Notebook or shorten the copy.");return;}
    const note=saveNotebookQuickNote(owner,{id:row.id,title:row.title,body,coursePath:subject?.path??""},subjects);
    if(!note.ok){onMessage(note.error);return;}
    if(!update({notebookId:note.noteId},"Notebook page created. Your assignment now links to it."))onMessage("Notebook page was saved; the assignment link could not be saved. The page is available in My Notebook.");
  }
  async function deleteRow(){
    if(dirty){onMessage("Save or reload the workspace before removing it.");return;}
    if(!removeAssignment(owner,row.id,version)){onMessage("Could not remove the assignment. It may have changed elsewhere.");return;}
    clearLocalDraft(owner,row.id);try{await deleteNotebookAttachments("assignment:"+owner,row.id);}catch{setFileWarning("Assignment removed, but local attachment cleanup failed.");onMessage("Assignment removed; local attachment cleanup failed. Your calendar blocks and Notebook pages were kept.");}
    onRemove();
  }
  return <section className="assignment-workspace" aria-label="Assignment workspace">
    {stale&&<p role="alert" className="assignment-alert">This assignment was changed elsewhere. Your local draft remains here. <button className="assignment-textbutton" type="button" onClick={reload}>Discard draft and reload</button> <button className="assignment-textbutton" type="button" onClick={()=>{setVersion(row.updatedAt);remember({version:row.updatedAt});}}>Keep my draft on current version</button></p>}
    <div className="assignment-workspace-grid">
      <div className="assignment-card">
        <div className="assignment-section-heading"><div><p className="assignment-eyebrow">Workspace</p><h3>Instructions & checklist</h3></div><BookOpen size={22} aria-hidden/></div>
        <p className="assignment-instructions">{row.instructions||"No instructions yet. Edit the assignment to add the teacher’s brief."}</p>
        <div className="assignment-section-heading"><h4>Checklist</h4><small>{row.subtasks.filter(t=>t.done).length}/{row.subtasks.length} done</small></div>
        {row.subtasks.map(t=><div key={t.id} className="assignment-check"><label><input type="checkbox" checked={t.done} disabled={stale} onChange={e=>update({subtasks:row.subtasks.map(old=>old.id===t.id?{...old,done:e.target.checked}:old)},"Checklist updated.")}/><span className={t.done?"done":""}>{t.label}</span></label><button className="assignment-textbutton" type="button" disabled={stale} aria-label={"Remove checklist item "+t.label} onClick={()=>update({subtasks:row.subtasks.filter(old=>old.id!==t.id)},"Checklist item removed.")}><Trash2 size={15}/></button></div>)}
        <form onSubmit={addSubtask} className="assignment-inline"><input aria-label="New checklist item" placeholder="Break this into a smaller step" value={subtask} onChange={e=>setSubtask(e.target.value)} maxLength={180} required/><button className={button} disabled={!subtask.trim()||stale}><Plus size={16}/>Add</button></form>
      </div>
      <div className="assignment-card">
        <div className="assignment-section-heading"><div><p className="assignment-eyebrow">Calendar</p><h3>Time to work</h3></div><CalendarDays size={22} aria-hidden/></div>
        <div className="assignment-mini-stats"><span><strong>{humanMinutes(row.estimateMinutes)}</strong>Estimated</span><span><strong>{humanMinutes(complete)}</strong>Done blocks</span><span><strong>{humanMinutes(future.reduce((s,e)=>s+e.duration,0))}</strong>Future blocks</span></div>
        <p className="assignment-muted">Calendar blocks are not submissions. Mark the assignment submitted only when you actually hand it in.</p>
        {matching.length?<ul className="assignment-sessions">{matching.map(e=><li key={e.id}><div><strong>{formatDay(e.date)} · {e.time}</strong><small>{humanMinutes(e.duration)} · {e.status==="done"?"Done":e.status==="skipped"?"Skipped":+new Date(e.date+"T"+e.time)<now?"Needs review":"Planned"}</small></div><Link href={"/hub?view=plan&day="+e.date+"#plan-entry-"+encodeURIComponent(e.id)} className="assignment-textbutton">View</Link></li>)}</ul>:<p className="assignment-muted">No work blocks scheduled yet.</p>}
        {!assignmentClosed(row)&&<div className="assignment-actions"><button className={button+" primary"} type="button" onClick={requestPlan}><Sparkles size={16}/>Plan work</button><Link className={button} href={"/hub?view=focus&assignmentId="+encodeURIComponent(row.id)}><Clock3 size={16}/>Start studying</Link></div>}
      </div>
      <div className="assignment-card">
        <div className="assignment-section-heading"><div><p className="assignment-eyebrow">Resources</p><h3>Files & links</h3></div><Paperclip size={22} aria-hidden/></div>
        <AssignmentFiles owner={owner} id={row.id} onError={onMessage}/>
        {fileWarning&&<p role="alert" className="assignment-alert">{fileWarning}</p>}
        {row.links.map(r=><div key={r.id} className="assignment-resource"><Link2 size={17}/><a href={r.href} rel="noreferrer" className="assignment-textbutton">{r.label}</a><button type="button" disabled={stale} className={button} aria-label={"Remove link "+r.label} onClick={()=>update({links:row.links.filter(old=>old.id!==r.id)},"Resource removed.")}><Trash2 size={15}/></button></div>)}
        <form className="assignment-link-form" onSubmit={addLink}><label className="assignment-field">Link title<input value={linkTitle} onChange={e=>setLinkTitle(e.target.value)} required maxLength={160} placeholder="Source or worksheet"/></label><label className="assignment-field">Resource link<input value={link} onChange={e=>setLink(e.target.value)} required maxLength={2048} placeholder="https://…"/></label><button className={button} disabled={stale}><Plus size={16}/>Attach link</button></form>
        {row.subjectPath&&<Link className="assignment-textbutton" href={row.subjectPath}><BookOpen size={16}/> Open subject resources</Link>}
      </div>
      <div className="assignment-card">
        <div className="assignment-section-heading"><div><p className="assignment-eyebrow">My Notebook</p><h3>One place for your work</h3></div><FileText size={22} aria-hidden/></div>
        <p className="assignment-muted">Keep a rich Notebook page for this assignment, alongside the quick draft, final work and teacher feedback here.</p>
        <div className="assignment-actions">{row.notebookId?<Link className={button+" primary"} href={"/hub?view=notebook&noteId="+encodeURIComponent(row.notebookId)}><BookOpen size={16}/>Open assignment note</Link>:<button type="button" className={button+" primary"} disabled={stale||dirty} onClick={createNote}><Plus size={17}/>Create Notebook page</button>}<Link className={button} href="/hub?view=notebook">Browse Notebook <ChevronRight size={14}/></Link></div>
        {row.submissionLink&&<a className={button} href={row.submissionLink} rel="noreferrer">Open submission page <ExternalLink size={16}/></a>}
        <p className="assignment-muted">This opens your hand-in link; we never submit or message your teacher for you.</p>
        <label className="assignment-field">Personal task status<select value={row.status} disabled={stale} onChange={e=>update({status:e.target.value as AssignmentStatus},"Personal assignment status updated.")}>{activeStatuses.filter(([id])=>!["submitted","returned"].includes(id)||id===row.status).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        <label className="assignment-field">Your hand-in record<select value={row.submissionState??"unrecorded"} disabled={stale} onChange={e=>update({submissionState:e.target.value as AssignmentSubmission,history:[{id:crypto.randomUUID(),kind:"submission" as const,text:assignmentSubmissionStates[e.target.value as AssignmentSubmission],createdAt:Date.now()},...(row.history??[])].slice(0,40)},"Personal hand-in record updated. Nothing was sent.")}>{Object.entries(assignmentSubmissionStates).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        {row.submittedAt&&<p className="assignment-muted">Hand-in recorded {new Date(row.submittedAt).toLocaleString("en-GB")}. Not verified by your school.</p>}
        <label className="assignment-field">Receipt or hand-in evidence link<input value={receiptLink} onChange={e=>setReceiptLink(e.target.value)} placeholder="https://…" maxLength={2048}/></label><label className="assignment-field">Receipt notes<textarea value={receiptNote} onChange={e=>setReceiptNote(e.target.value)} rows={2} maxLength={4000}/></label>
        <button className={button} type="button" disabled={stale} onClick={()=>{if(receiptLink.trim()&&!safeAssignmentLink(receiptLink.trim())){onMessage("Enter a valid receipt link.");return;}update({receiptLink:receiptLink.trim()||undefined,receiptNote},"Personal receipt saved.");}}>Save receipt</button>
        {row.receiptLink&&<a href={row.receiptLink} rel="noreferrer">Open saved receipt</a>}
        <label className="assignment-field">Progress (%) <small>Leave blank to estimate from your checklist. Does not change remaining minutes automatically.</small><input type="number" min={0} max={100} value={progress} onChange={e=>setProgress(e.target.value)} placeholder={String(assignmentProgress(row))}/></label>
        <button className={button} type="button" disabled={stale} onClick={()=>{const n=progress===""?undefined:Number(progress);if(n!==undefined&&(!Number.isInteger(n)||n<0||n>100)){onMessage("Enter 0–100.");return;}update({progressPercent:n},"Progress saved.");}}>Save progress</button><p className="assignment-muted">{assignmentProgress(row)}% complete</p><progress value={assignmentProgress(row)} max={100}/>
      </div>
    </div>
    <div className="assignment-card">
      <div className="assignment-section-heading"><div><p className="assignment-eyebrow">Working notes</p><h3>Draft, final work & feedback</h3></div><FileText size={22} aria-hidden/></div>
      <div className="assignment-form-grid assignment-writing">
        <label className="assignment-field">Draft and working<textarea rows={8} value={draft} onChange={e=>{setDraft(e.target.value);remember({draft:e.target.value});}} maxLength={25000} placeholder="Plan, draft paragraphs, capture calculations…"/></label>
        <label className="assignment-field">Final work<textarea rows={8} value={finalWork} onChange={e=>{setFinalWork(e.target.value);remember({finalWork:e.target.value});}} maxLength={25000} placeholder="Store your final text or submission notes here."/></label>
      </div>
      <label className="assignment-field">Teacher feedback<textarea rows={4} value={feedback} onChange={e=>{setFeedback(e.target.value);remember({feedback:e.target.value});}} maxLength={12000} placeholder="What went well? What should you improve next time?"/></label>
      <label className="assignment-field assignment-remaining">Updated remaining work estimate (minutes)<input type="number" min={0} max={6000} value={remaining} onChange={e=>{setRemaining(e.target.value);remember({remaining:e.target.value});}} placeholder="Use original estimate minus done blocks"/><small>Override only if your estimate changed. Future scheduled blocks are accounted for separately.</small></label>
      <button type="button" className={button+" primary"} disabled={!dirty||stale} onClick={saveWorkspace}><Check size={16}/>Save workspace</button>{pendingSave&&<span className="assignment-muted" role="status"> {pendingSave}</span>}
      {dirty&&<p className="assignment-muted">Your working draft is separate from the saved workspace. Save when ready; browser-local drafts are kept when you switch assignments.</p>}
    </div>
    <div className="assignment-card"><h3>Private notes & activity history</h3><p className="assignment-muted">Your own notes and saved draft/feedback versions, not messages from or to your school. Keeps the latest 40 entries.</p><label className="assignment-field">New private note<textarea rows={3} value={privateNote} onChange={e=>setPrivateNote(e.target.value)} maxLength={5000}/></label><button type="button" className={button} disabled={stale||!privateNote.trim()} onClick={()=>{if(update({history:[{id:crypto.randomUUID(),kind:"note" as const,text:privateNote.trim(),createdAt:Date.now()},...(row.history??[])].slice(0,40)},"Private note saved."))setPrivateNote("");}}>Add note</button><div className="assignment-history">{row.history?.map(h=><details key={h.id}><summary>{h.kind} · {new Date(h.createdAt).toLocaleString("en-GB")}</summary><p>{h.text}</p></details>)}</div></div>
    <div className="assignment-card assignment-danger">
      <h4>Remove assignment</h4><p className="assignment-muted">Removing keeps your existing calendar study blocks and Notebook pages. Locally attached files are removed.</p>
      {deleteAsk?<div className="assignment-actions"><button className={button} type="button" disabled={stale||dirty} onClick={()=>void deleteRow()}>Remove assignment and attachments</button><button className={button} type="button" onClick={()=>setDeleteAsk(false)}>Keep it</button></div>:<button type="button" className={button} onClick={()=>setDeleteAsk(true)}><Trash2 size={16}/>Remove…</button>}
    </div>
  </section>;
}

export function Assignments({owner,subjects,examDates=noDates}:{owner:string;subjects:readonly StudySubject[];examDates?:readonly string[]}){
  return <AssignmentsOwner key={owner} owner={owner} subjects={subjects} examDates={examDates}/>;
}
function AssignmentsOwner({owner,subjects,examDates}:{owner:string;subjects:readonly StudySubject[];examDates:readonly string[]}){
  const identity=useAccountOwner(),read=useCallback(()=>readAssignments(owner),[owner]);
  const rows=useSyncExternalStore(subscribeAssignments,read,emptyAssignmentSnapshot);
  const entries=usePlannerEntries(owner);
  const params=useSearchParams();
  const initial=params.get("assignmentId");
  const [pick,setPick]=useState<{query:string|null;id:string|null}>({query:initial,id:initial});
  const selection=pick.query===initial?pick.id:initial;
  const setSelection=(id:string|null)=>setPick({query:initial,id});
  const [query,setQuery]=useState("");
  const [view,setView]=useState<AssignmentView>("todo");
  const [subjectFilter,setSubjectFilter]=useState("");
  const [sort,setSort]=useState<AssignmentSort>("deadline");
  const [editing,setEditing]=useState<"new"|"existing"|"duplicate"|null>(null);
  const [message,setMessage]=useState("");
  const [settings,setSettings]=useState<Settings>(defaults);
  const [preview,setPreview]=useState<Preview>();
  const [excluded,setExcluded]=useState<Set<number>>(new Set());
  const [showPlan,setShowPlan]=useState(false);
  const now=useNow(true,30000);
  const today=dateKey(new Date(now));
  const selected=rows.find(row=>row.id===selection);
  const effectiveSelection=selected;
  const dueToday=rows.filter(r=>assignmentViewMatches(r,"today",today,addDay(weekStart(today),6),now)).length;
  const dueWeek=rows.filter(r=>assignmentViewMatches(r,"week",today,addDay(weekStart(today),6),now)).length;
  const overdue=rows.filter(r=>assignmentViewMatches(r,"overdue",today,addDay(weekStart(today),6),now)).length;
  const completed=rows.filter(assignmentClosed).length;
  const sorted=useMemo(()=>sortedAssignments(rows,today,sort),[rows,today,sort]);
  const filtered=sorted.filter(r=>assignmentViewMatches(r,view,today,addDay(weekStart(today),6),now)&&(!subjectFilter||(subjectFilter==="general"?!r.subjectPath:r.subjectPath===subjectFilter))&&(!query.trim()||[r.title,r.instructions,r.source,subjects.find(s=>s.path===r.subjectPath)?.name].filter(Boolean).join(" ").toLowerCase().includes(query.trim().toLowerCase())));
  function showPreview(onlySelected:boolean){
    const candidates=onlySelected&&selected?[selected]:rows.filter(row=>!assignmentClosed(row));
    try{const plan=readPlan(owner,candidates,settings,examDates);setPreview({plan,ids:candidates.map(a=>a.id),settings,signature:sig(plan.drafts)});setExcluded(new Set());setShowPlan(true);setMessage("A suggested schedule is ready to review. Nothing has been added yet.");requestAnimationFrame(()=>document.getElementById("assignment-plan-preview")?.scrollIntoView({behavior:"smooth",block:"start"}));}
    catch(e){setMessage(e instanceof Error?e.message:"Your planner could not be read safely.");}
  }
  function confirmPlan(){
    if(!preview||identity!==owner)return;
    try{
      const fresh=readAssignments(owner).filter(a=>preview.ids.includes(a.id)&&!assignmentClosed(a));
      const recalculated=readPlan(owner,fresh,preview.settings,examDates);
      if(sig(recalculated.drafts)!==preview.signature){setPreview(undefined);setMessage("Your plan or deadlines changed. Generate a fresh preview before scheduling.");return;}
      const chosen=preview.plan.drafts.filter((_,i)=>!excluded.has(i));
      if(!chosen.length)return;
      const count=addPrepSessions(owner,chosen,Date.now());
      setPreview(undefined);
      setMessage(count===chosen.length?count+" work block"+(count===1?"":"s")+" added to your existing study calendar.":count>=0?count+" of "+chosen.length+" reviewed blocks were added; others now conflict. Generate a fresh preview.":"Could not add your blocks. No schedule was changed.");
    }catch{setMessage("Could not validate your current calendar. Nothing was scheduled.");}
  }
  function onSaved(row:StudentAssignment){setSelection(row.id);setEditing(null);setMessage("Assignment saved.");if(assignmentClosed(row))setView("completed");else setView("todo");}
  if(identity!==owner)return <p role="status" className="assignment-card">Waiting for your private study space…</p>;
  return <div className="assignment-page">
    <section className="assignment-hero"><div><p className="assignment-eyebrow">My Desk / school work</p><h2>Assignments & Homework</h2><p>Collect deadlines, break big work into realistic steps and keep your drafts, resources and feedback together.</p></div><button className={button+" primary"} type="button" onClick={()=>{setEditing("new");setMessage("");}}><Plus size={20}/>New assignment</button></section>
    {message&&<div role="status" className="assignment-notice">{message}</div>}
    {!assignmentStorageReadable(owner)&&<p role="alert" className="assignment-alert">Saved assignments could not be read safely. The original data has not been overwritten.</p>}
    <div className="assignment-dashboard-stats"><button type="button" onClick={()=>setView("today")}><CalendarDays size={21}/><span><strong>{dueToday}</strong>Due today</span></button><button type="button" onClick={()=>setView("week")}><Clock3 size={21}/><span><strong>{dueWeek}</strong>This week</span></button><button type="button" onClick={()=>setView("overdue")}><FileText size={21}/><span><strong>{overdue}</strong>Overdue</span></button><button type="button" onClick={()=>setView("completed")}><CheckCircle2 size={21}/><span><strong>{completed}</strong>Submitted & completed</span></button></div>
    <div className="assignment-card assignment-planner-teaser"><div><p className="assignment-eyebrow">Deadline ≠ work session</p><h3>Make a realistic workload plan</h3><p>Preview shorter work blocks around your usual timetable, imported calendars, saved availability and exams. Review before anything goes on your calendar.</p></div><button type="button" className={button} onClick={()=>setShowPlan(!showPlan)}>{showPlan?"Close planner":"Workload planner"} <ChevronRight size={16}/></button></div>
    {showPlan&&<section id="assignment-plan-preview" className="assignment-card assignment-plan-preview" aria-label="Assignment workload planner">
      <div className="assignment-section-heading"><div><p className="assignment-eyebrow">Calendar preview</p><h3>Work in manageable blocks</h3></div><Sparkles size={25} aria-hidden/></div>
      <p className="assignment-muted">The planner protects exam days, clashes, paused subjects and busy weeks. A deadline date without a time is treated as a morning hand-in; it will not plan on that date. Change your saved availability in <Link className="assignment-textbutton" href="/hub?view=plan">Study Plan</Link>.</p>
      <div className="assignment-form-grid"><label className="assignment-field">Preferred block length<select value={settings.blockMinutes} onChange={e=>{setSettings({...settings,blockMinutes:Number(e.target.value) as 25|45|60});setPreview(undefined);}}><option value={25}>25 min</option><option value={45}>45 min</option><option value={60}>60 min</option></select></label><label className="assignment-field">Maximum total planned study per day<select value={settings.dailyMinutes} onChange={e=>{setSettings({...settings,dailyMinutes:Number(e.target.value)});setPreview(undefined);}}><option value={60}>1 hour</option><option value={90}>1.5 hours</option><option value={120}>2 hours</option><option value={180}>3 hours</option></select></label><label className="assignment-field">Preview horizon<select value={settings.horizonDays} onChange={e=>{setSettings({...settings,horizonDays:Number(e.target.value)});setPreview(undefined);}}><option value={7}>Next 7 days</option><option value={14}>Next 14 days</option><option value={28}>Next 4 weeks</option><option value={56}>Next 8 weeks</option></select></label></div>
      <div className="assignment-actions"><button className={button+" primary"} type="button" onClick={()=>showPreview(false)}>Preview all open assignments</button>{selected&&!assignmentClosed(selected)&&<button className={button} type="button" onClick={()=>showPreview(true)}>Preview selected assignment</button>}</div>
      {preview&&<div className="assignment-plan-output"><h4>Workload through {formatDay(preview.plan.horizonEnd)}</h4>{preview.plan.rows.length===0&&<p>No open assignments yet.</p>}
        {preview.plan.rows.map(r=>{const a=rows.find(a=>a.id===r.assignmentId);return <div key={r.assignmentId} className="assignment-plan-result"><div><strong>{a?.title??"Assignment"}</strong><small>{humanMinutes(r.alreadyPlanned)} already scheduled · {humanMinutes(r.scheduled)} proposed</small></div>{r.shortfall>0?<span className="assignment-badge late">{r.reason==="no-deadline"?"Set a deadline":r.reason==="deadline-passed"?"Deadline passed":humanMinutes(r.shortfall)+" unscheduled"}{r.reason==="outside-preview"?" beyond preview":""}</span>:<span className="assignment-badge"><Check size={13}/>Covered</span>}</div>;})}
        {preview.plan.drafts.length>0?<><p className="assignment-muted">Only checked blocks will be added; uncheck anything that doesn’t fit.</p><div className="assignment-plan-blocks">{preview.plan.drafts.map((b,i)=><label key={b.planKey+b.date+b.time} className="assignment-plan-block"><input type="checkbox" checked={!excluded.has(i)} onChange={e=>setExcluded(before=>{const next=new Set(before);if(e.target.checked)next.delete(i);else next.add(i);return next;})}/><span><strong>{b.title.replace(/^Assignment: /,"")}</strong><small>{formatDay(b.date)} · {b.time} · {humanMinutes(b.duration)}</small></span></label>)}</div><button type="button" className={button+" primary"} disabled={excluded.size===preview.plan.drafts.length} onClick={confirmPlan}>Add {preview.plan.drafts.length-excluded.size} selected block{preview.plan.drafts.length-excluded.size===1?"":"s"} to calendar</button></>:<p className="assignment-muted">No suitable new blocks in this preview. Adjust your estimate, availability or deadline without overloading your week.</p>}
      </div>}
    </section>}
    {editing&&<EditAssignment key={editing+":"+(selected?.id??"new")} owner={owner} subjects={subjects} row={editing==="existing"?selected:undefined} template={editing==="duplicate"?selected:undefined} onSaved={onSaved} onClose={()=>setEditing(null)}/>}
    <div className="assignment-content-grid">
      <section className="assignment-card assignment-list" aria-label="Assignment list"><div className="assignment-section-heading"><h3>Homework desk</h3><span className="assignment-count">{filtered.length}</span></div>
        <nav className="assignment-tabs" aria-label="Assignment filters">{viewTabs.map(tab=><button type="button" key={tab.id} aria-pressed={view===tab.id} onClick={()=>setView(tab.id)}>{tab.label}</button>)}</nav>
        <label className="assignment-search"><Search size={17}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search assignments" aria-label="Search assignments"/></label>
        <label className="assignment-field">Filter by subject<select value={subjectFilter} onChange={e=>setSubjectFilter(e.target.value)}><option value="">All subjects</option><option value="general">General</option>{subjects.map(s=><option value={s.path} key={s.path}>{safeLabel(s)}</option>)}</select></label>
        <label className="assignment-field">Sort by<select value={sort} onChange={e=>setSort(e.target.value as AssignmentSort)}><option value="deadline">Deadline</option><option value="priority">Priority</option><option value="recent">Recently updated</option><option value="title">Name</option><option value="progress">Least progress</option></select></label>
        {filtered.length?<ul>{filtered.map(row=><li key={row.id}><button type="button" className={"assignment-row "+(effectiveSelection?.id===row.id?"selected":"")} aria-pressed={effectiveSelection?.id===row.id} onClick={()=>{if(selection!==row.id){setSelection(row.id);setEditing(null);}}}><span className="assignment-row-icon"><FileText size={19}/></span><span><strong>{row.title}</strong><small>{subjects.find(s=>s.path===row.subjectPath)?.name??"General"} · {assignmentKinds[row.kind]}</small><small>{row.dueDate?formatDay(row.dueDate)+(row.dueTime?" "+row.dueTime:""):"No deadline"} · {humanMinutes(row.estimateMinutes)}</small><HomeworkBadge row={row} today={today} now={now}/><small>{assignmentProgress(row)}% complete</small><progress aria-label="Assignment progress" value={assignmentProgress(row)} max={100}/></span><ChevronRight size={16}/></button></li>)}</ul>:<div className="assignment-empty"><BookOpen size={32}/><strong>No assignments here</strong><p>{rows.length?"Try a different filter.":"Add your first task or import school deadlines."}</p>{!rows.length&&<button type="button" className={button} onClick={()=>setEditing("new")}>Add your first assignment</button>}</div>}
      </section>
      <div className="assignment-details">{effectiveSelection?<><section className="assignment-card assignment-selected-heading"><div><p className="assignment-eyebrow">{safeLabel(subjects.find(s=>s.path===effectiveSelection.subjectPath))}</p><h3>{effectiveSelection.title}</h3><p className="assignment-muted">{assignmentKinds[effectiveSelection.kind]} · {effectiveSelection.dueDate?"Deadline "+formatDay(effectiveSelection.dueDate)+(effectiveSelection.dueTime?" at "+effectiveSelection.dueTime:""):"No deadline"}</p><HomeworkBadge row={effectiveSelection} today={today} now={now}/>{effectiveSelection.examContext&&<p className="assignment-muted">Assessment: {effectiveSelection.examContext} · <Link href="/hub?view=exams">Exam timetable</Link></p>}{effectiveSelection.source&&<span className="assignment-badge">Imported · {effectiveSelection.source}</span>}</div><div className="assignment-actions"><button type="button" className={button} onClick={()=>setEditing("existing")}>Edit details</button><button type="button" className={button} onClick={()=>setEditing("duplicate")}>Reuse as new</button><Link href={assignmentHref(effectiveSelection.id)} className="assignment-textbutton">Workspace link</Link></div></section>
        <AssignmentWorkspace key={effectiveSelection.id+":"+String(editing==="existing")} owner={owner} row={effectiveSelection} subjects={subjects} entries={entries} requestPlan={()=>showPreview(true)} onMessage={setMessage} onRemove={()=>{setSelection(null);setEditing(null);setMessage("Assignment removed. Your calendar and Notebook were kept.");}}/></>:<section className="assignment-card assignment-empty"><FileText size={42}/><h3>Select an assignment</h3><p>Its instructions, checklist, time blocks, resources and work will appear here.</p><Link className="assignment-textbutton" href="/hub?view=school-imports">Import school assignments</Link></section>}</div>
    </div>
  </div>;
}
