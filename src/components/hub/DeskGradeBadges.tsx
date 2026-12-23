"use client";

import Link from "next/link";
import { Activity, Goal, GraduationCap, Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  decodeDeskGrades, gradeFromTotal, gradeLabel, gradeRowLabel, gradeScales, rollingPracticeGrade,
  suggestedGrades, supportsCompletePracticeSets, type DeskGrades, type GradeRow, type RollingPracticeGrade,
} from "@/lib/deskGrades";
import type { SavedPaperScore } from "@/lib/paperChecklist";
import type { StudySubject } from "@/lib/studyWorkspace";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { reachedStudyTarget } from "@/lib/studyRewards";
import { recordTargetMedal } from "./studyRewardsStorage";

const browserEvent = "elevateu:desk-grades-changed";
const storageKey = (user: string, path: string) => `elevateu:desk-grades:v1:${user}:${path}`;
function subscribe(listener: () => void) {
  window.addEventListener(browserEvent,listener);
  window.addEventListener("storage",listener);
  return () => { window.removeEventListener(browserEvent,listener); window.removeEventListener("storage",listener); };
}
const getServerSnapshot = () => null;
const control = "min-h-11 w-full min-w-0 rounded-lg border border-[var(--surface-border-strong)] bg-primary px-2 py-1 text-base text-foreground";
const label = "grid min-w-0 gap-1 text-sm font-semibold";

export function DeskGradeBadges({ subject, userId, scores }: { subject: StudySubject; userId: string; scores: readonly SavedPaperScore[] }) {
  const owner=useAccountOwner();
  const key=storageKey(userId,subject.path);
  const raw=useSyncExternalStore(subscribe,()=>{try{return localStorage.getItem(key);}catch{return null;}},getServerSnapshot);
  const values=decodeDeskGrades(raw);
  const [open,setOpen]=useState(false);
  const [status,setStatus]=useState("");
  const current=values.current;
  const [loadedOptions,setLoadedOptions]=useState<{path:string; result?:OptionResponse; error?:boolean}>();
  const options=loadedOptions?.path===subject.path ? loadedOptions.result : undefined;
  const fetchError=loadedOptions?.path===subject.path && !!loadedOptions.error;
  const shouldLoad=open || (current?.kind==="paper" && supportsCompletePracticeSets(subject.path) && scores.some(score=>score.mode==="timed"));
  useEffect(()=>{
    if (!shouldLoad || options) return;
    const controller=new AbortController();
    fetch("/api/hub/grade-options?"+new URLSearchParams({course:subject.path}),{signal:controller.signal})
      .then(async response=>{if(!response.ok)throw Error("Unavailable");return await response.json() as OptionResponse;})
      .then(result=>setLoadedOptions({path:subject.path,result}))
      .catch(()=>{if(!controller.signal.aborted)setLoadedOptions({path:subject.path,error:true});});
    return ()=>controller.abort();
  },[subject.path,shouldLoad,options]);
  const practice=(current?.kind==="paper" || open) ? rollingPracticeGrade(subject,scores,options?.rows) : undefined;
  const evidence = current?.kind==="total" ? current.result : current?.kind==="paper" ? practice : undefined;
  // Only use one official, exact row's descending grades to compare above-target
  // results. If several comparable labels exist, an exact match still counts.
  const evidenceLabels=current?.kind==="total"?[current.result.label]:practice?.entries.map(entry=>entry.label)??[];
  const matchingRows=options?.rows.filter(row=>evidenceLabels.includes(gradeRowLabel(row)))??[];
  const order=matchingRows[0]?.thresholds.map(([label])=>label)??[];
  const comparableOrder=matchingRows.length>0&&matchingRows.every(row=>JSON.stringify(row.thresholds.map(([label])=>label))===JSON.stringify(order))?order:[];
  // Saved paper score history was originally device-wide. Never award a signed-in
  // account from that unowned history; a manually saved whole-qualification result
  // is explicitly scoped to the account.
  const targetHit=(owner === "visitor" || current?.kind === "total") && reachedStudyTarget(values.target,evidence,comparableOrder);
  useEffect(()=>{
    if(owner && owner===userId && targetHit) recordTargetMedal(owner,Date.now());
  },[owner,userId,targetHit]);
  const grade = current?.kind==="school" ? current.grade : evidence?.grade;
  const basis = current?.kind==="school" ? "School prediction" : evidence?.kind==="component" ? "Paper indication"
    : current?.kind==="paper" || evidence?.kind==="qualification" ? "Practice grade" : "Current";
  const CurrentIcon=current?.kind==="school" ? GraduationCap : Activity;
  function save(next: DeskGrades) {
    try {
      if (next.current || next.target) localStorage.setItem(key,JSON.stringify(next));
      else localStorage.removeItem(key);
      window.dispatchEvent(new Event(browserEvent));
      setStatus("Grades saved.");
      setOpen(false);
      return true;
    } catch { return false; }
  }
  return <div className="desk-grade-badges">
    <button type="button" className="desk-grade-edit" aria-haspopup="dialog" aria-label={`Edit current and target grades for ${subject.name}`}
      onClick={()=>{setStatus("");setOpen(true);}}>
      <span className="desk-grade-chip desk-grade-current" data-empty={!grade}>
        <span><CurrentIcon size={14} aria-hidden="true" /><strong>{grade ?? "—"}</strong></span><small>{basis}</small>
      </span>
      <span className="desk-grade-chip desk-grade-target" data-empty={!values.target}>
        <span><Goal size={14} aria-hidden="true" /><strong>{values.target ?? "—"}</strong></span><small>Target</small>
      </span>
      <Pencil size={14} aria-hidden="true" />
    </button>
    <span className="sr-only" role="status">{status}</span>
    {open && <GradeEditor subject={subject} values={values} practice={practice} options={options} fetchError={fetchError} onSave={save} onClose={()=>setOpen(false)} />}
  </div>;
}

type OptionResponse = { rows: GradeRow[]; grades: string[] };

function GradeEditor({subject,values,practice,options,fetchError,onSave,onClose}:{
  subject: StudySubject; values: DeskGrades; practice?: RollingPracticeGrade; options?: OptionResponse; fetchError: boolean;
  onSave: (next: DeskGrades)=>boolean; onClose: ()=>void;
}) {
  const id=useId();
  const ref=useRef<HTMLDialogElement>(null);
  const [target,setTarget]=useState(values.target??"");
  const [mode,setMode]=useState<""|"school"|"paper"|"total">(values.current?.kind??"");
  const [school,setSchool]=useState(values.current?.kind==="school"?values.current.grade:"");
  const [rowId,setRowId]=useState("");
  const [mark,setMark]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>{
    const dialog=ref.current,previous=document.activeElement;
    if(dialog&&!dialog.open) dialog.showModal();
    return ()=>{ dialog?.close(); if(previous instanceof HTMLElement) previous.focus(); };
  },[]);
  const rows=options?.rows??[];
  const row=rows.find(item=>item.id===rowId);
  const shown=mode==="total" ? row ? gradeFromTotal(row,mark)
    : values.current?.kind==="total" ? values.current.result : undefined : undefined;
  return <dialog ref={ref} aria-labelledby={id} onCancel={event=>{event.preventDefault();onClose();}}
    className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-2xl border border-[var(--surface-border-strong)] bg-primary-light p-4 text-foreground shadow-xl backdrop:bg-black/65 sm:p-5">
    <form className="min-w-0 space-y-3" onSubmit={event=>{
      event.preventDefault();
      const targetGrade=gradeLabel(target);
      if(target.trim()&&!targetGrade){setError("Enter a grade such as 7, A* or Distinction.");return;}
      let current:DeskGrades["current"];
      if(mode==="school"){
        const grade=gradeLabel(school);
        if(!grade){setError("Enter your school’s predicted grade.");return;}
        current={kind:"school",grade};
      }
      if(mode==="paper") current={kind:"paper"};
      if(mode==="total"){
        if(!shown){setError("Choose the exact sitting and enter a valid whole-qualification mark.");return;}
        current={kind:"total",result:shown};
      }
      if(!onSave({target:targetGrade,current}))setError("This browser couldn’t save your grades.");
    }}>
      <div><h2 id={id} className="text-xl font-bold">Current and target grades</h2><p className="mt-1 break-words text-sm text-secondary">{subject.name} · {subject.level} · {subject.board}</p></div>
      <datalist id={id+"-grades"}>{(options?.grades??suggestedGrades(subject.path)).map(grade=><option key={grade} value={grade}/>)}</datalist>
      <label className={label}>Target grade <input className={control} maxLength={22} list={id+"-grades"} value={target} onChange={e=>setTarget(e.target.value)} placeholder="What you’re aiming for" /></label>
      <label className={label}>Current grade source
        <select className={control} value={mode} onChange={e=>{setMode(e.target.value as typeof mode);setError("");}}>
          <option value="">Not set</option><option value="school">School prediction</option>
          <option value="paper">Saved timed paper scores</option><option value="total">Enter a whole-qualification mark</option>
        </select>
      </label>
      {mode==="school" && <label className={label}>School’s predicted grade
        <input className={control} maxLength={22} list={id+"-grades"} value={school} onChange={e=>setSchool(e.target.value)} /></label>}
      {mode==="paper" && <>
        <p className="text-sm text-secondary">Updates automatically as you save timed scores. Uses up to three recent comparable results, checked against the official boundary for each sitting. Complete results take priority over individual papers.</p>
        {practice ? <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] p-3 text-sm">
          <strong>{practice.kind==="component" ? "Paper indication" : "Practice grade"}: {practice.grade}</strong>
          <p className="mt-1 text-xs text-secondary">{practice.entries.length===1 ? "Based on one verified timed result." : `Average of ${practice.entries.length} grades, rounded down to the lower grade if between two.`} {practice.kind==="component" ? "This is for one component, not your overall grade." : "This is not a school prediction or an awarded grade."}</p>
          <details className="mt-2"><summary className="min-h-11 cursor-pointer font-semibold">Results used</summary>
            <ul className="space-y-2">{practice.entries.map((entry,index)=><li key={index} className="break-words">
              {entry.label} · {entry.mark}/{entry.max} · {entry.grade} · <a href={entry.source} className="text-accent underline">Official boundaries</a>{entry.aggregationSource && <> · <a href={entry.aggregationSource} className="text-accent underline">Assessment weighting</a></>}
            </li>)}</ul>
          </details>
        </div> : <p className="text-sm text-secondary">{!options&&!fetchError&&supportsCompletePracticeSets(subject.path) ? "Checking official boundaries. You can save this setting now." : "No eligible scores yet. You can save this setting now."} <Link href={subject.path+"/past-papers"} className="font-semibold text-accent underline">Save a timed score on Past Papers</Link>.</p>}
      </>}
      {mode==="total" && <>
        {options && rows.length>0 ? <>
          <label className={label}>Official sitting, tier and option
            <select className={control} value={rowId} onChange={e=>{setRowId(e.target.value);setMark("");}}>
              <option value="">{values.current?.kind==="total" ? "Keep saved result, or choose a new sitting" : "Choose the exact sitting"}</option>
              {rows.map(r=><option key={r.id} value={r.id}>{gradeRowLabel(r)} · out of {r.max}</option>)}
            </select>
          </label>
          {row&&<label className={label}>Your total ({gradeScales[row.scale]}, out of {row.max})
            <input className={control} type="number" inputMode="numeric" min={0} max={row.max} step={1} value={mark} onChange={e=>setMark(e.target.value)} />
            <span className="text-xs font-normal text-secondary">{row.scale==="raw" ? "Enter the full qualification’s raw mark, not a single paper mark." : `Use the board’s ${gradeScales[row.scale]} total, not a sum of raw marks.`}</span></label>}
        </> : <p className="text-sm text-secondary">{fetchError ? "Grade boundaries couldn’t load. School predictions and targets still work." : options ? "No verified whole-qualification boundaries are available for this course." : "Loading official grade boundaries…"}</p>}
      </>}
      {shown&&<div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] p-3 text-sm">
        <p><strong>{shown.kind==="component"?"Paper indication":"Practice grade"}: {shown.grade}</strong> · {shown.mark}/{shown.max}</p>
        <p className="break-words text-secondary">{shown.label}</p>
        <p className="mt-1 text-xs text-secondary">{shown.kind==="component"?"This is the board’s notional boundary for one paper, not your overall grade.":"This uses the published boundary for that sitting, not a predicted or awarded grade."}</p>
        <a href={shown.source} className="hub-link min-h-11 underline">Official grade boundaries</a>
      </div>}
      <p className="text-xs text-secondary">Grades are private to this browser profile and aren’t included in shared progress links.</p>
      {error&&<p role="alert" className="text-sm font-semibold text-foreground">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="hub-soft" onClick={onClose}>Cancel</button>
        <button className="hub-primary">Save grades</button>
      </div>
    </form>
  </dialog>;
}
