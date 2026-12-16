"use client";

import { useState, type FormEvent } from "react";
import { addStudyMistake, appendStudyMistakeReason, useStudy } from "@/components/study/studyStorage";
import { exactBankItem } from "@/lib/savedRevision";
import { questionPdfPage, type BankQuestionRef } from "@/lib/questionBankIndex";

export function BankMistakeActions({question,coursePath,control}:{
  question: BankQuestionRef; coursePath: string; control: string;
}) {
  const { mistakes } = useStudy();
  const [status,setStatus]=useState("");
  const paperUrl=questionPdfPage(question.questionPdf,question.questionPage);
  const saved=mistakes.find(m=>exactBankItem(m.href)===question.id || (m.paperUrl===paperUrl && m.question===question.ref));
  function save() {
    const ok=addStudyMistake({
      title:`Q${question.ref}: ${question.title}`,question:question.ref,notes:"",
      subject:[question.boardName,question.subjectName,question.sitting,question.paperCode].filter(Boolean).join(" · "),
      href:coursePath+"/question-bank?"+new URLSearchParams({item:question.id}),paperUrl,
    });
    setStatus(ok ? "Saved to Mistake Bank." : "Couldn’t save this question in your browser.");
  }
  function note(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason=String(new FormData(event.currentTarget).get("reason")??"");
    if(!saved || !reason.trim())return;
    if(appendStudyMistakeReason(saved.id,reason)) {
      event.currentTarget.reset();
      setStatus("Reason saved.");
    } else setStatus("Couldn’t add this reason. Your previous notes are unchanged.");
  }
  return <div className="flex flex-wrap items-center gap-2 text-sm">
    {saved ? <>
      <span className="font-medium text-secondary">Saved to Mistake Bank</span>
      <details>
        <summary className={control+" cursor-pointer"}>Add a reason</summary>
        <form className="mt-1 flex flex-wrap items-center gap-2" onSubmit={note}>
          <label className="sr-only" htmlFor={"mistake-reason-"+question.id}>What tripped you up?</label>
          <input id={"mistake-reason-"+question.id} name="reason" required maxLength={160}
            placeholder="e.g. Mixed up mitosis and meiosis" className="min-h-11 rounded-lg border border-[var(--surface-border)] bg-primary px-2 text-base" />
          <button type="submit" className={control}>Save reason</button>
        </form>
      </details>
    </> : <button type="button" className={control} onClick={save} aria-label={`Save Q${question.ref} to Mistake Bank`}>Save to Mistake Bank</button>}
    <span role="status" className="text-xs text-secondary">{status==="Saved to Mistake Bank." && saved ? "" : status}</span>
  </div>;
}
