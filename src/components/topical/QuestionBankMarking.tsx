"use client";

import { useState } from "react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import { checkBankChoices, recordableBankScore, type BankQuestionScore } from "@/lib/questionBankMarks";
import { writeQuestionScore } from "./questionScores";

const button = "inline-flex min-h-10 items-center rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium text-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";

export function QuestionBankMarking({ question, current, answerOpen, freshRetry = false }: {
  question: BankQuestionRef; current?: BankQuestionScore; answerOpen: boolean; freshRetry?: boolean;
}) {
  const [choices,setChoices] = useState<number[]>([]);
  const [input,setInput] = useState("");
  const [feedback,setFeedback] = useState("");
  const [retryScore,setRetryScore] = useState<BankQuestionScore>();
  const key = question.objective;
  const score = freshRetry ? retryScore : current?.max === question.marks ? current : undefined;
  if (!key && !answerOpen && !score) return null;
  function save(value: BankQuestionScore | undefined) {
    if (!value) { setFeedback(`Enter a whole number from 0 to ${question.marks}.`); return; }
    if (freshRetry) { setRetryScore(value); setFeedback(""); return; }
    setFeedback(writeQuestionScore(question.id,value) ? "" : "This browser could not save the score.");
  }
  return <section aria-label={`Marks for Q${question.ref}`} className="space-y-2 rounded-lg border border-[var(--surface-border)] p-3">
    {score && <div className="flex flex-wrap items-center justify-between gap-2">
      <p role="status" className="text-sm font-semibold">
        {score.awarded}/{score.max} · {score.method === "checked" ? "Auto-checked" : "Self-marked"}
      </p>
      <button type="button" className={button} onClick={() => {
        if (freshRetry) {setRetryScore(undefined);setChoices([]);setInput("");setFeedback("");}
        else if (writeQuestionScore(question.id,undefined)) {setChoices([]);setInput("");setFeedback("Score cleared. You can try again.");}
        else setFeedback("This browser could not clear the score.");
      }}>Try again</button>
    </div>}
    {!score && key && <div className="space-y-2">
      <p className="text-sm text-secondary">{key.letters ? `Your answer${question.marks === 1 ? "" : `s (pick ${question.marks})`}:`
        : <>Use the choices in the original paper. Pick {question.marks === 1 ? "one option" : `${question.marks} options`} in the order shown there.</>}</p>
      <div role="group" aria-label="Answer options" className="flex flex-wrap items-center gap-2">
        {Array.from({length:key.optionCount},(_,i) => i+1).map(n =>
          <button key={n} type="button" className={button+" aria-pressed:bg-accent/20"}
            aria-label={`Option ${key.letters ? "ABCD"[n-1] : n}`} aria-pressed={choices.includes(n)}
            disabled={question.marks > 1 && choices.length >= question.marks && !choices.includes(n)}
            onClick={() => setChoices(prev => prev.includes(n) ? prev.filter(x=>x!==n): question.marks===1 ? [n] : [...prev,n])}>{key.letters ? "ABCD"[n-1] : n}</button>)}
        <button type="button" className={button} disabled={choices.length!==question.marks}
          onClick={() => save(checkBankChoices(key,choices,question.marks))}>Check answer</button>
      </div>
    </div>}
    {!key && answerOpen && <form className="flex flex-wrap items-center gap-2" onSubmit={e=>{e.preventDefault();save(recordableBankScore(input,question.marks));}}>
      <label className="text-sm">Marks for Q{question.ref}
        <input aria-label={`Marks for Q${question.ref} (0 to ${question.marks})`} type="number" min={0} max={question.marks} step={1} inputMode="numeric"
          placeholder="0" required className="mx-2 min-h-10 w-20 rounded-lg border border-[var(--surface-border)] bg-primary px-2"
          value={input} onChange={e=>setInput(e.target.value)} />
      </label>
      <span className="text-sm text-secondary">out of {question.marks}</span>
      <button type="submit" className={button}>{score ? "Update self-mark" : "Save self-mark"}</button>
      <span className="w-full text-xs text-secondary">Use the official mark scheme, including any method marks. This is not AI grading.</span>
    </form>}
    {feedback && <p role="status" className="text-sm text-secondary">{feedback}</p>}
  </section>;
}
