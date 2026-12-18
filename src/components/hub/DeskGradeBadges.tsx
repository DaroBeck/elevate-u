"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  decodeDeskGrades, gradeFromCompleteSet, gradeFromPaper, gradeFromTotal, gradeLabel, gradeRowLabel, gradeScales, suggestedGrades,
  type DeskGrades, type GradeEvidence, type GradeRow,
} from "@/lib/deskGrades";
import type { SavedPaperScore } from "@/lib/paperChecklist";
import type { StudySubject } from "@/lib/studyWorkspace";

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
  const key=storageKey(userId,subject.path);
  const raw=useSyncExternalStore(subscribe,()=>{try{return localStorage.getItem(key);}catch{return null;}},getServerSnapshot);
  const values=decodeDeskGrades(raw);
  const [open,setOpen]=useState(false);
  const [status,setStatus]=useState("");
  const current=values.current;
  const paper=current?.kind==="paper" ? scores.find(score=>score.key===current.key&&score.mode==="timed") : undefined;
  const evidence = current?.kind==="total" ? current.result : paper ? gradeFromPaper(subject,paper) : undefined;
  const grade = current?.kind==="school" ? current.grade : evidence?.grade;
  const basis = current?.kind==="school" ? "School prediction" : evidence?.kind==="component" ? "Paper indication" : evidence?.kind==="qualification" ? "Practice grade" : "Current";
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
      <span className="desk-grade-chip"><strong>{grade ?? "—"}</strong><small>{basis}</small></span>
      <span className="desk-grade-chip desk-grade-target"><strong>{values.target ?? "—"}</strong><small>Target</small></span>
      <Pencil size={14} aria-hidden="true" />
    </button>
    <span className="sr-only" role="status">{status}</span>
    {open && <GradeEditor subject={subject} values={values} scores={scores} currentEvidence={evidence} onSave={save} onClose={()=>setOpen(false)} />}
  </div>;
}

type OptionResponse = { rows: GradeRow[]; grades: string[] };

function GradeEditor({subject,values,scores,currentEvidence,onSave,onClose}:{
  subject: StudySubject; values: DeskGrades; scores: readonly SavedPaperScore[]; currentEvidence?: GradeEvidence;
  onSave: (next: DeskGrades)=>boolean; onClose: ()=>void;
}) {
  const id=useId();
  const ref=useRef<HTMLDialogElement>(null);
  const [target,setTarget]=useState(values.target??"");
  const [mode,setMode]=useState<""|"school"|"paper"|"total">(values.current?.kind??"");
  const [school,setSchool]=useState(values.current?.kind==="school"?values.current.grade:"");
  const [paperId,setPaperId]=useState(values.current?.kind==="paper"?values.current.key:"");
  const [rowId,setRowId]=useState("");
  const [mark,setMark]=useState("");
  const [options,setOptions]=useState<OptionResponse>();
  const [fetchError,setFetchError]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{
    const dialog=ref.current,previous=document.activeElement;
    if(dialog&&!dialog.open) dialog.showModal();
    return ()=>{ dialog?.close(); if(previous instanceof HTMLElement) previous.focus(); };
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/hub/grade-options?"+new URLSearchParams({course:subject.path}),{signal:controller.signal})
      .then(async response=>{if(!response.ok)throw Error("Unavailable");return await response.json() as OptionResponse;})
      .then(setOptions).catch(()=>{if(!controller.signal.aborted)setFetchError(true);});
    return ()=>controller.abort();
  },[subject.path]);
  const paperResults=scores.flatMap(score=>{
    const result=gradeFromPaper(subject,score);
    return result ? [{key:score.key,result}] : [];
  });
  const rows=options?.rows??[];
  const completedSets=rows.flatMap(row=>{
    const result=gradeFromCompleteSet(subject,row,scores);
    return result ? [{key:"set:"+row.id,result}] : [];
  });
  const row=rows.find(item=>item.id===rowId);
  const chosenPaper=[...completedSets,...paperResults].find(candidate=>candidate.key===paperId);
  const shown=mode==="paper" ? chosenPaper?.result : mode==="total" ? row ? gradeFromTotal(row,mark)
    : values.current?.kind==="total" ? currentEvidence : undefined : undefined;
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
      if(mode==="paper"){
        if(!chosenPaper){setError("Select a saved timed score with a verified boundary.");return;}
        current=paperId.startsWith("set:") ? {kind:"total",result:chosenPaper.result} : {kind:"paper",key:paperId};
      }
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
        {completedSets.length||paperResults.length ? <label className={label}>Saved timed scores
          <select className={control} value={paperId} onChange={e=>setPaperId(e.target.value)}>
            <option value="">Choose a result</option>
            {!!completedSets.length&&<optgroup label="Complete set of papers">
              {completedSets.map(({key,result})=><option key={key} value={key}>{result.label} · {result.mark}/{result.max}</option>)}
            </optgroup>}
            {!!paperResults.length&&<optgroup label="Individual papers">
              {paperResults.map(({key,result})=><option key={key} value={key}>{result.label} · {result.mark}/{result.max}{result.kind==="component"?" · paper only":""}</option>)}
            </optgroup>}
          </select>
        </label> : <p className="text-sm text-secondary">No saved timed scores match a verified boundary yet. Mark a paper and <Link href={subject.path+"/past-papers"} className="font-semibold text-accent underline">save its score on Past Papers</Link>. If you have a full result, you can enter the total instead.</p>}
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
