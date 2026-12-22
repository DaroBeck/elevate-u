"use client";

import type { ReactNode } from "react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import { hasPaperWorking, objectiveBoxMode, paperChoices, usePaperAnswers } from "./paperAnswers";
import { QuestionWorkingTools } from "./QuestionWorkingTools";

function OriginalAnswer({ question, answerScope }: { question: BankQuestionRef; answerScope?: string }) {
  const id = answerScope ? `${answerScope}:${question.id}` : question.id;
  const answer = usePaperAnswers(id)[id];
  const choices = objectiveBoxMode(question) ? paperChoices(question, answer) : answer?.choices ?? [];
  const boxes = !choices.length ? Object.entries(answer?.boxes ?? {}) : [];
  const hasWritten = Boolean(answer?.text?.trim());
  return <article className="min-w-0 rounded-lg border border-[var(--surface-border)] bg-primary p-3">
    <h4 className="mb-2 text-sm font-semibold">Q{question.ref}</h4>
    {hasWritten && <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{answer!.text}</p>}
    {!!choices.length && <p className="text-sm">Selected: {choices.map(value => question.objective?.letters ? "ABCD"[value-1] ?? value : value).join(", ")}</p>}
    {!!boxes.length && <ul className="text-sm">{boxes.map(([index, value]) => <li key={index}>Printed box {Number(index)+1}: {value}</li>)}</ul>}
    {hasPaperWorking(answer) && <QuestionWorkingTools id={id} readOnly />}
    {!hasWritten && !choices.length && !boxes.length && !hasPaperWorking(answer) && <p className="text-sm text-secondary">No typed answer or choice saved for this part. If you worked on paper, compare that working with the scheme.</p>}
  </article>;
}

/** Only mounted once the learner is allowed to reveal the scheme. The answer is a
 * read-only snapshot from the same attempt scope as the paper, never another attempt. */
export function QuestionBankMarkingDesk({ parts, answerScope, children }: { parts: BankQuestionRef[]; answerScope?: string; children: ReactNode }) {
  return <section aria-label="Marking desk" className="space-y-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
    <h3 className="font-semibold">Marking desk</h3>
    <div className="grid items-start gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr))]">
      <section className="min-w-0 space-y-2" aria-label="Your original answer">
        <h4 className="text-sm font-semibold">Your original answer</h4>
        {parts.map(question => <OriginalAnswer key={question.id} question={question} answerScope={answerScope} />)}
      </section>
      <section className="min-w-0 space-y-2" aria-label="Official mark scheme">
        <h4 className="text-sm font-semibold">Official mark scheme</h4>
        {children}
      </section>
    </div>
  </section>;
}
