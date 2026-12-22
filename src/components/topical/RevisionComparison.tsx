"use client";

import Link from "next/link";
import { useMemo,useState } from "react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import { confidenceLabels,practiceModeLabel,type PracticeSession } from "@/lib/questionPracticeSessions";
import { revisionComparisons,exactNotebookCorrection } from "@/lib/revisionComparison";
import { loadNotebook } from "@/lib/notebookStorage";
import { notebookWikiHref } from "@/lib/notebook";
import { getPaperAnswer,objectiveBoxMode,paperChoices,type PaperAnswer } from "./paperAnswers";
import { formatQuestionTime } from "./PracticeSessionAnalysis";

function answerText(q:BankQuestionRef,a?:PaperAnswer) {
  const choices=objectiveBoxMode(q)?paperChoices(q,a):a?.choices;
  const boxes=choices?.length?"Selected: "+choices.map(n=>q.objective?.letters&&n<=26?String.fromCharCode(64+n):String(n)).join(", "):Object.entries(a?.boxes??{}).map(([i,v])=>`Box ${Number(i)+1}: ${v}`).join("\n");
  return [a?.text,boxes,a?.workingText&&"Working: "+a.workingText,a?.workingMarks?.length?"Drawing / annotation saved (open its original attempt to view).":""].filter(Boolean).join("\n\n")||"Not recorded";
}
export function RevisionComparison({owner,course,session,sessions,rows,allowed}:{owner:string;course:string;session:PracticeSession;sessions:readonly PracticeSession[];rows:ReadonlyMap<string,BankQuestionRef>;allowed:ReadonlySet<string>}) {
  const comparisons=useMemo(()=>revisionComparisons([...sessions,session],session.ids,rows,allowed),[session,sessions,rows,allowed]);
  const [selected,setSelected]=useState("");
  const comparison=comparisons.find(c=>c.id===selected);
  const q=comparison&&rows.get(comparison.id);
  const [details,setDetails]=useState<{first?:PaperAnswer;latest?:PaperAnswer;correction?:ReturnType<typeof exactNotebookCorrection>;id:string;firstId:string;latestId:string}>();
  function choose(id:string){
    setSelected(id);
    const c=comparisons.find(row=>row.id===id);
    if(!c){setDetails(undefined);return;}
    const notebook=loadNotebook(owner);
    setDetails({id,firstId:c.first.attemptId,latestId:c.latest.attemptId,first:getPaperAnswer(c.first.attemptId+":"+id,owner),latest:getPaperAnswer(c.latest.attemptId+":"+id,owner),correction:notebook.ok?exactNotebookCorrection(notebook.state,course,id):undefined});
  }
  if(!comparisons.length)return <p className="mt-3 text-xs text-secondary">Revision comparison becomes available after two submitted and marked attempts at the same question.</p>;
  const evidence=details&&comparison&&details.id===comparison.id&&details.firstId===comparison.first.attemptId&&details.latestId===comparison.latest.attemptId?details:undefined;
  return <details className="mt-4 rounded-xl border border-[var(--surface-border)] p-3">
    <summary className="cursor-pointer font-semibold">Revision comparison · {comparisons.length} repeated {comparisons.length===1?"question":"questions"}</summary>
    <p className="mt-2 text-sm text-secondary">First and latest recorded, submitted marks for the exact same question. Different papers or mark maxima are not compared.</p>
    <label className="mt-3 block text-sm font-semibold">Question<select value={selected} onChange={e=>choose(e.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2">
      <option value="">Choose a question</option>{comparisons.map(c=>{const row=rows.get(c.id);return <option key={c.id} value={c.id}>Q{row?.ref} · {row?.sitting} · {row?.paperCode} · {c.attempts} attempts</option>;})}
    </select></label>
    {comparison&&q&&<div className="mt-3 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">{(["first","latest"] as const).map(which=>{
        const a=comparison[which],mark=a.marks[q.id]!,rating=a.confidence?.[q.id],ms=a.questionTiming?.byId[q.id];
        return <article key={which} className="min-w-0 rounded-lg border border-[var(--surface-border)] p-3">
          <h4 className="font-semibold">{which==="first"?"First recorded attempt":"Latest recorded attempt"}</h4>
          <p className="text-xs text-secondary">{new Date(a.submittedAt!).toLocaleDateString("en-GB")} · {practiceModeLabel(a.mode)}</p>
          <strong className="mt-2 block text-xl">{mark.awarded}/{mark.max} marks</strong>
          <p className="text-xs text-secondary">{mark.method==="checked"?"Checked":"Self marked"} · {rating?confidenceLabels[rating]:"Confidence not recorded"}</p>
          <p className="text-xs text-secondary">Active time: {ms===undefined?"Not recorded":formatQuestionTime(ms)}{ms!==undefined&&a.questionTiming?.partial?" (partial timing)":""}</p>
          <h5 className="mt-3 text-sm font-semibold">Saved answer</h5><p className="mt-1 whitespace-pre-wrap break-words text-sm">{answerText(q,evidence?.[which])}</p>
          <Link className="hub-link min-h-11" href={course+"/question-bank?"+new URLSearchParams({resumeSession:a.attemptId})}>Open attempt</Link>
        </article>;
      })}</div>
      <p className="text-sm">Change: <strong>{comparison.latest.marks[q.id]!.awarded-comparison.first.marks[q.id]!.awarded>0?"+":""}{comparison.latest.marks[q.id]!.awarded-comparison.first.marks[q.id]!.awarded} marks</strong>{comparison.first.mode!==comparison.latest.mode?" · different practice modes; compare with caution.":"."}</p>
      {evidence?.correction&&<section className="rounded-lg bg-[var(--surface)] p-3">
        <h4 className="font-semibold">Notebook correction</h4><p className="text-xs text-secondary">Your separately saved reflection, not an automatically graded retry.</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div><h5 className="text-sm font-semibold">Original answer in note</h5><p className="whitespace-pre-wrap break-words text-sm">{evidence.correction.original}</p></div>
          <div><h5 className="text-sm font-semibold">Corrected answer in note</h5><p className="whitespace-pre-wrap break-words text-sm">{evidence.correction.corrected}</p></div>
        </div><p className="mt-2 whitespace-pre-wrap break-words text-sm"><strong>Why marks went:</strong> {evidence.correction.reason}</p>
        <Link href={notebookWikiHref(evidence.correction.id)} className="hub-link min-h-11">Open correction note</Link>
      </section>}
    </div>}
  </details>;
}
