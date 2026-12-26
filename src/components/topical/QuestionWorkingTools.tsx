"use client";

import { useState } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { ExamCalculator } from "@/components/pastpapers/ExamCalculator";
import { ExamMarkup } from "@/components/pastpapers/ExamMarkup";
import { MathTextarea } from "@/components/shared/MathTextarea";
import { hasPaperWorking, MAX_ANSWER_TEXT, usePaperAnswers, writePaperAnswer, type PaperAnswer } from "./paperAnswers";

/** Work belongs to this exact question and attempt, not an unscoped scratchpad. */
export function QuestionWorkingTools({id,readOnly=false,examMode=false,deadline}:{id:string;readOnly?:boolean;examMode?:boolean;deadline?:number}) {
  const owner=useAccountOwner();
  const answer=usePaperAnswers(id)[id];
  const [open,setOpen]=useState(false);
  const [calculator,setCalculator]=useState(false);
  const locked=readOnly||!owner;
  const saved=hasPaperWorking(answer);
  function save(change:Partial<PaperAnswer>){
    if(locked || (deadline!==undefined && Date.now()>=deadline))return;
    writePaperAnswer(id,change,owner);
  }
  if(locked&&!saved)return null;
  return <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 text-foreground">
    <button type="button" className="min-h-11 w-full text-left text-sm font-semibold" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?"Hide":"Show"} working tools{saved?" · saved work":""}</button>
    {open && <div className="grid gap-3">
      <MathTextarea label="Rough working / equations" value={answer?.workingText??""} onValue={value=>save({workingText:value||undefined})} maxLength={MAX_ANSWER_TEXT} readOnly={locked}
        placeholder="Write your method here, or insert a fraction." className="w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2 text-base"/>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(answer?.workingGrid)} disabled={locked} onChange={e=>save({workingGrid:e.target.checked||undefined})}/> Graph paper with axes</label>
      <ExamMarkup key={owner+":"+id} marks={answer?.workingMarks??[]} graphGrid={answer?.workingGrid} disabled={locked}
        onChange={marks=>save({workingMarks:marks.length?marks:undefined})}/>
      {!locked && !examMode && <button type="button" className="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold" aria-expanded={calculator} onClick={()=>setCalculator(v=>!v)}>{calculator?"Hide":"Show"} scientific / graphing calculator</button>}
      {!locked && !examMode && calculator && <ExamCalculator/>}
      {examMode&&!locked&&<p className="text-xs text-secondary">Calculator is unavailable in timed exams because calculator permissions vary by paper.</p>}
      <p className="text-xs text-secondary">{locked?"Saved working (read-only).":"Working is saved with this question on this device."}</p>
    </div>}
  </div>;
}
