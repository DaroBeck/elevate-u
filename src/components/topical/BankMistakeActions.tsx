"use client";

import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { addStudyMistake, appendStudyMistakeReason, removeStudyMistake, useStudy } from "@/components/study/studyStorage";
import { exactBankItem } from "@/lib/savedRevision";
import { questionPdfPage, type BankQuestionRef } from "@/lib/questionBankIndex";

// The usual reasons marks go: one tap saves the question with its reason.
export const mistakeReasons = ["Didn’t know it", "Misread the question", "Careless slip", "Missed a key word", "Ran out of time"];

export function BankMistakeActions({question,coursePath,control,prompt}:{
  question: BankQuestionRef; coursePath: string; control: string;
  /** Marks were dropped: ask why, with one-tap reasons. */
  prompt?: boolean;
}) {
  const { mistakes } = useStudy();
  const [status,setStatus]=useState("");
  const paperUrl=questionPdfPage(question.questionPdf,question.questionPage);
  const saved=mistakes.find(m=>exactBankItem(m.href)===question.id || (m.paperUrl===paperUrl && m.question===question.ref));
  const noted=new Set(saved?.notes.split("\n") ?? []);
  function save(reason = "") {
    if (saved) {
      if (!reason) return;
      setStatus(appendStudyMistakeReason(saved.id,reason) ? "Reason saved." : "Couldn’t add this reason. Your previous notes are unchanged.");
      return;
    }
    const ok=addStudyMistake({
      title:`Q${question.ref}: ${question.title}`,question:question.ref,notes:reason,
      subject:[question.boardName,question.subjectName,question.sitting,question.paperCode].filter(Boolean).join(" · "),
      href:coursePath+"/question-bank?"+new URLSearchParams({item:question.id}),paperUrl,
    });
    setStatus(ok ? "Saved to Mistake Bank. It’ll come back for a retry." : "Couldn’t save this question in your browser.");
  }
  function note(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason=String(new FormData(event.currentTarget).get("reason")??"").trim();
    if(!reason)return;
    save(reason);
    event.currentTarget.reset();
  }
  const chip = "inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--surface-border)] px-3 text-xs font-medium hover:border-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent aria-pressed:border-accent aria-pressed:bg-accent/15 aria-pressed:text-accent";
  return <div className="space-y-2 text-sm">
    {(prompt || saved) && <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Why did marks go?">
      <span className="mr-1 font-medium">{saved ? "In your Mistake Bank" : "Where did the marks go?"}</span>
      {mistakeReasons.map(reason => <button key={reason} type="button" className={chip} aria-pressed={noted.has(reason)}
        onClick={() => save(reason)}>{noted.has(reason) && <Check aria-hidden="true" className="size-3" />}{reason}</button>)}
    </div>}
    <div className="flex flex-wrap items-center gap-2">
      {saved ? <>
        <details>
          <summary className={control+" cursor-pointer"}>Add your own reason</summary>
          <form className="mt-1 flex flex-wrap items-center gap-2" onSubmit={note}>
            <label className="sr-only" htmlFor={"mistake-reason-"+question.id}>What tripped you up?</label>
            <input id={"mistake-reason-"+question.id} name="reason" required maxLength={160}
              placeholder="e.g. Mixed up mitosis and meiosis" className="min-h-11 rounded-lg border border-[var(--surface-border)] bg-primary px-2 text-base" />
            <button type="submit" className={control}>Save reason</button>
          </form>
        </details>
        <button type="button" className="min-h-9 rounded px-1 text-xs text-secondary hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          onClick={() => setStatus(removeStudyMistake(saved.id) ? "Removed from Mistake Bank." : "Couldn’t remove it.")}>Remove from Mistake Bank</button>
      </> : <button type="button" className={control} onClick={() => save()} aria-label={`Save Q${question.ref} to Mistake Bank`}>Save to Mistake Bank</button>}
      <span role="status" className="text-xs text-secondary">{status}</span>
    </div>
  </div>;
}
