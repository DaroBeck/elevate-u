"use client";
import Link from "next/link";
import {useState} from "react";
import {BookOpen,Check,ClipboardList,NotebookPen,Plus} from "lucide-react";
import {preparationChecks,saveLessonLog,useLessonLogs,readLessonLogs,deleteLessonLog,type LessonLog,type PreparationCheck} from "@/lib/schoolLessonLog";
import {assignmentClosed,assignmentHref,type StudentAssignment} from "@/lib/studentAssignments";
import {saveNotebookQuickNote} from "@/lib/notebookQuickCapture";
import {addStudyInboxTask} from "@/lib/studyInboxStorage";
import type {SchoolDayItem} from "@/lib/schoolDay";
import type {StudySubject} from "@/lib/studyWorkspace";
import {dayAt} from "@/lib/studyPlanner";
const btn="hub-soft min-h-11 inline-flex items-center gap-2";
export function SchoolLessonDesk({owner,item,subjects,assignments,onClose}:{owner:string;item:SchoolDayItem;subjects:readonly StudySubject[];assignments:readonly StudentAssignment[];onClose:()=>void}){
 const rows=useLessonLogs(owner),stored=rows.find(r=>r.id===item.id);
 const [reflection,setReflection]=useState(stored?.reflection??""),[message,setMessage]=useState(""),[remove,setRemove]=useState(false);
 const subject=subjects.find(s=>s.path===item.subjectHref);
 const related=subject?assignments.filter(a=>a.subjectPath===subject.path&&!assignmentClosed(a)).slice(0,6):[];
 const title=item.title+" · "+dayAt(item.date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
 function update(patch:Partial<LessonLog>){
   const latest=readLessonLogs(owner).find(r=>r.id===item.id);
   if(latest?.updatedAt!==stored?.updatedAt){setMessage("The lesson record changed elsewhere. Reopen it before editing.");return false;}
   const ok=saveLessonLog(owner,item.id,patch,stored?.updatedAt);setMessage(ok?"Saved to your personal lesson record.":"Could not save. Your previous record is unchanged.");return ok;
 }
 function toNotebook(){
   if(stored?.notebookId){setMessage("A Notebook page is already linked below.");return;}
   if(!reflection.trim()){setMessage("Write a short lesson reflection first.");return;}
   if(!update({reflection}))return;
   const result=saveNotebookQuickNote(owner,{id:crypto.randomUUID(),title:title.slice(0,100),body:reflection,coursePath:subject?.path??""},subjects);
   if(!result.ok){setMessage(result.error);return;}
   const latest=readLessonLogs(owner).find(r=>r.id===item.id);
   const ok=saveLessonLog(owner,item.id,{notebookId:result.noteId},latest?.updatedAt);
   setMessage(ok?"Notebook page created and linked.":"Notebook page created, but the link could not be saved. Open My Notebook to find it.");
 }
 function review(){
   if(stored?.reviewTaskId){setMessage("Review already added; open your Study Inbox.");return;}
   const result=addStudyInboxTask(owner,{title:("Review: "+item.title+" · "+item.date).slice(0,100),duration:15,subjectKey:subject?.path,sourceHref:stored?.notebookId?"/hub?view=notebook&noteId="+stored.notebookId:undefined});
   if(!result.ok){setMessage(result.message);return;}
   const ok=update({reviewTaskId:result.id});if(ok)setMessage("15-minute review added to your Study Inbox.");
 }
 return <section className="hub-card p-4 sm:p-5 space-y-3" aria-label="Class desk">
  <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-accent uppercase">Class desk</p><h3 className="font-bold text-lg">{item.title}</h3><p className="text-sm text-secondary">{title.slice(item.title.length+3)} · {item.time??"Time not recorded"}{item.detail?" · "+item.detail:""}</p></div><button className={btn} onClick={onClose}>Close</button></div>
  <p className="text-sm text-secondary">Prepare for this exact lesson and keep your own follow-up. This is not an official school attendance record.</p>
  <div className="grid gap-3 lg:grid-cols-2">
    <div className="rounded-xl border border-[var(--surface-border)] p-3"><h4 className="font-semibold flex items-center gap-2"><ClipboardList size={17}/>Before class</h4>
      <div className="space-y-1 mt-2">{Object.entries(preparationChecks).map(([key,label])=><label key={key} className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={stored?.checked.includes(key as PreparationCheck)??false} onChange={e=>{const old=stored?.checked??[],k=key as PreparationCheck;update({checked:e.target.checked?[...old,k]:old.filter(x=>x!==k)});}}/>{label}</label>)}</div>
      <progress className="w-full" aria-label="Lesson preparation" value={stored?.checked.length??0} max={3}/><small>{stored?.checked.length??0} of 3 ready</small>
      <div className="flex flex-wrap gap-2 mt-3">{subject&&<><Link href={subject.path} className={btn}><BookOpen size={16}/>Subject resources</Link><Link href={subject.path+"/question-bank"} className={btn}>Practise</Link></>}{item.onlineHref&&<a href={item.onlineHref} className={btn} rel="noreferrer">Open class link</a>}</div>
      <h4 className="font-semibold mt-3">Open assignments for this subject</h4>{related.length?<ul className="space-y-2 mt-2">{related.map(a=><li key={a.id} className="text-sm"><Link className="text-accent hover:underline" href={assignmentHref(a.id)}>{a.title}</Link> · {a.dueDate??"No deadline"}</li>)}</ul>:<p className="text-xs text-secondary mt-1">{subject?"No open assignments linked.":"Add an exact subject when editing the lesson to connect its homework."}</p>}
    </div>
    <div className="rounded-xl border border-[var(--surface-border)] p-3"><h4 className="font-semibold flex items-center gap-2"><NotebookPen size={17}/>After class</h4><label className="block text-sm mt-2">Personal attendance<select className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] min-h-11 p-2" value={stored?.attendance??"not-recorded"} onChange={e=>update({attendance:e.target.value as LessonLog["attendance"]})}><option value="not-recorded">Not recorded</option><option value="attended">I attended</option><option value="missed">I missed this class</option></select></label>
      <label className="block text-sm mt-2">Lesson reflection<textarea rows={5} maxLength={3500} className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] p-2 mt-1" value={reflection} onChange={e=>setReflection(e.target.value)} placeholder="What did I learn? What should I ask or review?"/></label><div className="flex flex-wrap gap-2 mt-2"><button className={btn} onClick={()=>update({reflection})}><Check size={16}/>Save reflection</button>{stored?.notebookId?<Link className={btn} href={"/hub?view=notebook&noteId="+stored.notebookId}>Open linked note</Link>:<button className={btn} onClick={toNotebook}>Save to Notebook</button>}</div>
      <button className={btn+" mt-2"} onClick={review} disabled={Boolean(stored?.reviewTaskId)}><Plus size={16}/>{stored?.reviewTaskId?"Review added":"Add 15-minute review"}</button>{stored?.reviewTaskId&&<Link href="/hub?view=plan" className="hub-link mt-2">Open Study Inbox in Plan</Link>}
    </div>
  </div>
  <p role="status" className="text-sm text-secondary">{message}</p>{stored&&<details className="text-xs text-secondary"><summary className="cursor-pointer py-2">Manage personal lesson record</summary><p>Removing this record will not remove any separate Notebook page or scheduled work.</p>{remove?<div className="flex flex-wrap gap-2"><button className={btn} onClick={()=>{const ok=deleteLessonLog(owner,item.id,stored.updatedAt);if(ok){setReflection("");setRemove(false);}setMessage(ok?"Personal lesson record removed.":"Could not remove this record safely.");}}>Confirm removal</button><button className={btn} onClick={()=>setRemove(false)}>Keep record</button></div>:<button className={btn} onClick={()=>setRemove(true)}>Remove personal record</button>}</details>}
 </section>;
}
