"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import { practiceModeLabel, readPracticeSessions } from "@/lib/questionPracticeSessions";
import { buildCompletedPracticePdf, copyrightHolder, type CompletedPaperPart } from "@/lib/paperPdf";
import { getPaperAnswer, objectiveBoxMode, paperChoices, type PaperAnswer } from "./paperAnswers";

function choiceLabel(question: BankQuestionRef|undefined, response: PaperAnswer|undefined) {
  const choices = question && objectiveBoxMode(question) ? paperChoices(question,response) : response?.choices;
  if (choices?.length) return `Your choice(s): ${choices.map(n=>question?.objective?.letters && n<=26 ? String.fromCharCode(64+n) : String(n)).join(", ")}`;
  // If these boxes aren't verified option positions, preserve the actual saved
  // labels instead of interpreting them as a potentially wrong answer letter.
  const boxes=Object.entries(response?.boxes??{}).filter(([,value])=>value);
  return boxes.length ? "Marked boxes: "+boxes.map(([i,value])=>`${Number(i)+1}: ${value}`).join(", ") : undefined;
}

/** Export only from the current owner's persisted submitted attempt. No live
 * exam answers, mark-scheme crops, or other accounts' private work are read. */
export function CompletedPracticeExport({owner, subjectPath, subject, attemptId, rows, allowedIds, className}: {
  owner: string; subjectPath: string; subject: string; attemptId: string;
  rows: ReadonlyMap<string,BankQuestionRef>; allowedIds: ReadonlySet<string>; className: string;
}) {
  const [busy,setBusy]=useState<number>();
  const [notice,setNotice]=useState("");
  const live=useRef(true);
  useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
  async function download() {
    if(busy!==undefined) return;
    setBusy(0);setNotice("");
    try {
      const card=readPracticeSessions(localStorage,owner,subjectPath).find(s=>s.attemptId===attemptId&&s.submittedAt!==undefined);
      if(!card||card.submittedAt===undefined) throw new Error("This attempt isn't saved as submitted yet.");
      const parts:CompletedPaperPart[]=card.ids.map(id=>{
        const question=rows.get(id);
        const response=getPaperAnswer(card.attemptId+":"+id,owner);
        const max=card.maxMarks?.[id]??question?.marks;
        return {id,question,max,score:card.marks[id],response,choiceLabel:choiceLabel(question,response),answered:card.answered?.includes(id),
          includeQuestion:Boolean(question&&max===question.marks&&allowedIds.has(id))};
      });
      const {bytes}=await buildCompletedPracticePdf(parts,{
        title:`Your practice · ${new Date(card.submittedAt).toLocaleDateString("en-GB")}`,
        subject,copyright:copyrightHolder(parts.find(p=>p.question?.boardName)?.question?.boardName),
        style:"standard",scheme:false,minutes:card.allowedMinutes??Math.max(1,Math.round(card.elapsedMs/60_000)),
      },{submittedAt:card.submittedAt,elapsedMs:card.elapsedMs,mode:practiceModeLabel(card.mode),allowedMinutes:card.allowedMinutes},progress=>{if(live.current)setBusy(progress);});
      if(!live.current) return;
      const url=URL.createObjectURL(new Blob([bytes.slice().buffer],{type:"application/pdf"}));
      const anchor=document.createElement("a");
      anchor.href=url;
      anchor.download=`elevateu-completed-${subject.replace(/[^\w]+/g,"-").slice(0,80)}-${card.attemptId}.pdf`;
      anchor.click();
      setTimeout(()=>URL.revokeObjectURL(url),30_000);
      setNotice("PDF downloaded. It includes your responses, drawings and recorded marks.");
    } catch(error) {
      if(live.current)setNotice(error instanceof Error ? error.message : "Couldn’t make the PDF. Please try again.");
    } finally {if(live.current)setBusy(undefined);}
  }
  return <div className="flex flex-wrap items-center gap-2">
    <button type="button" className={className} disabled={busy!==undefined} onClick={download}>
      <Download className="size-4" aria-hidden="true"/>{busy===undefined?"Download my completed paper":`Preparing PDF… ${Math.round(busy*100)}%`}
    </button>
    {notice&&<span role="status" className="text-xs text-secondary">{notice}</span>}
  </div>;
}
