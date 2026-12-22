"use client";

import { useState } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { Check, X } from "lucide-react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import { checkBankChoices, recordableBankScore, type BankQuestionScore } from "@/lib/questionBankMarks";
import { writeQuestionScore } from "./questionScores";
import { boxesForChoices, objectiveBoxMode, paperChoices, startNewAttempt, usePaperAnswers, writePaperAnswer } from "./paperAnswers";

const button = "inline-flex min-h-10 items-center rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium text-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";
const chip = "grid min-h-10 min-w-10 place-items-center rounded-lg border border-[var(--surface-border)] px-2 text-sm font-semibold tabular-nums hover:border-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-primary";
// Up to this many marks, self-marking is a row of one-tap buttons.
const CHIP_LIMIT = 12;

function tone(score: BankQuestionScore) {
  if (score.awarded === score.max) return "border-emerald-500/50 bg-emerald-500/10";
  if (score.awarded === 0) return "border-red-400/50 bg-red-500/10";
  return "border-amber-400/50 bg-amber-500/10";
}

/** The scheme decides how credit is allocated: these are tally ticks, not inferred
 * marking points. Level-based/extended responses retain the total-mark control. */
export function MarkCreditTally({ max, initial, onSave }: { max: number; initial?: number; onSave: (awarded: number) => void }) {
  const [ticks, setTicks] = useState(() => Array.from({length:max}, (_, index) => index < (initial ?? 0)));
  const total = ticks.filter(Boolean).length;
  return <fieldset className="space-y-2 rounded-lg border border-[var(--surface-border)] p-2">
    <legend className="px-1 text-sm font-medium">Count individual marks</legend>
    <p className="text-xs text-secondary">Tick once for each mark awarded by the official scheme, including method marks. These ticks count credit; they do not identify specific marking points.</p>
    <div className="flex flex-wrap gap-1.5">
      {ticks.map((checked,index) => <label key={index} className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--surface-border)] px-2 text-sm">
        <input type="checkbox" className="size-4 accent-accent" checked={checked} aria-label={`Credit ${index+1} of ${max}`} onChange={event => { const selected=event.target.checked; setTicks(previous=>previous.map((tick, i)=>i===index ? selected : tick)); }} />
        {index+1}
      </label>)}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold tabular-nums" aria-live="polite">{total}/{max}</span>
      <button type="button" className={button} onClick={()=>onSave(total)}>Save tally</button>
    </div>
  </fieldset>;
}

export function QuestionBankMarking({ question, current, answerOpen, freshRetry = false, answerScope, onAttemptScore, examMode = false, reviewed = false, locked = false, deadline }: {
  question: BankQuestionRef; current?: BankQuestionScore; answerOpen: boolean; freshRetry?: boolean;
  answerScope?: string; onAttemptScore?: (score: BankQuestionScore) => void;
  examMode?: boolean; reviewed?: boolean; locked?: boolean; deadline?: number;
}) {
  const owner = useAccountOwner();
  // Check the clock only from input event handlers, never while rendering.
  // eslint-disable-next-line react-hooks/purity
  const canEdit = () => Boolean(owner && !reviewed && !locked && (deadline === undefined || Date.now() < deadline));
  const answerId = answerScope ? `${answerScope}:${question.id}` : question.id;
  const answers = usePaperAnswers(answerId);
  const [input,setInput] = useState("");
  const [feedback,setFeedback] = useState("");
  const [retryScore,setRetryScore] = useState<BankQuestionScore>();
  const key = question.objective;
  const onPaper = Boolean(objectiveBoxMode(question));
  // With the paper's boxes clickable, the paper holds the choice; the buttons below follow it.
  const choices = onPaper ? paperChoices(question, answers[answerId]) : (answers[answerId]?.choices ?? []);
  const setChoices = (next: number[]) => {
    if (!canEdit()) return;
    writePaperAnswer(answerId, onPaper ? { boxes: boxesForChoices(question, next) } : { choices: next }, owner);
  };
  const score = examMode ? undefined : freshRetry && !onAttemptScore ? retryScore : current?.max === question.marks ? current : undefined;
  function save(value: BankQuestionScore | undefined) {
    if (examMode) return;
    if (!value) { setFeedback(`Enter a whole number from 0 to ${question.marks}.`); return; }
    if (onAttemptScore) { onAttemptScore(value); setFeedback(""); return; }
    if (freshRetry) { setRetryScore(value); setFeedback(""); return; }
    setFeedback(writeQuestionScore(question.id,value,owner) ? "" : "This browser could not save the score.");
  }
  function again() {
    setInput("");
    if (freshRetry) { writePaperAnswer(answerId, { boxes: undefined, choices: undefined }, owner); setRetryScore(undefined); setFeedback(""); return; }
    // The answer and its mark move to Previous attempts on the sheet.
    const kept = startNewAttempt(question.id, score ? { awarded: score.awarded, max: score.max } : undefined, Date.now(), owner);
    if (kept && writeQuestionScore(question.id,undefined,owner)) setFeedback("Fresh start. Your last answer is in Previous attempts.");
    else setFeedback("This browser could not clear the score.");
  }
  const letter = (n: number) => key?.letters ? "ABCD"[n-1] : String(n);
  const right = key ? [...key.answers, ...(question.marks === 1 ? key.alsoAccepted ?? [] : [])] : [];
  if (examMode && (!key || onPaper)) return null;
  if (!key && !answerOpen && !score) return null;
  // Multiple choice answered on the paper is chosen and checked on the sheet: only its mark shows here.
  const checkedOnSheet = onPaper && (!freshRetry || Boolean(onAttemptScore));
  if (key && checkedOnSheet && !score && !reviewed) return null;
  const manual = !key || (reviewed && (!score || score.method === "self"));
  return <section aria-label={examMode ? `Answer choices for Q${question.ref}` : `Marks for Q${question.ref}`} className={`space-y-2.5 rounded-xl border p-3 ${score ? tone(score) : "border-[var(--surface-border)]"}`}>
    {score && <div className="flex flex-wrap items-center justify-between gap-2">
      <p role="status" className="flex items-center gap-2 text-sm font-semibold">
        {score.awarded === score.max ? <Check aria-hidden="true" className="size-4 text-emerald-500" /> : <X aria-hidden="true" className="size-4 text-red-400" />}
        Q{question.ref}: {score.awarded}/{score.max} · {score.method === "checked" ? "Auto-checked" : "Self-marked"}
        {score.method === "checked" && key && score.awarded < score.max && <span className="font-normal text-secondary">· Answer: {key.answers.map(letter).join(", ")}</span>}
      </p>
      {!onAttemptScore && <button type="button" className={button} onClick={again}>Try again</button>}
    </div>}
    {key && !checkedOnSheet && (!score || reviewed) && <div className="space-y-2">
      <p className="text-sm text-secondary">{key.letters ? `Your answer${question.marks === 1 ? "" : `s (pick ${question.marks})`}:`
        : <>Use the choices in the original paper. Pick {question.marks === 1 ? "one option" : `${question.marks} options`} in the order shown there.</>}</p>
      <div role="group" aria-label="Answer options" className="flex flex-wrap items-center gap-2">
        {Array.from({length:key.optionCount},(_,i) => i+1).map(n =>
          <button key={n} type="button" className={chip}
            aria-label={`Option ${letter(n)}`} aria-pressed={choices.includes(n)}
            disabled={reviewed || locked || (question.marks > 1 && choices.length >= question.marks && !choices.includes(n))}
            onClick={() => setChoices(choices.includes(n) ? choices.filter(x=>x!==n) : question.marks===1 ? [n] : [...choices,n])}>{letter(n)}</button>)}
        {!examMode && !reviewed && <button type="button" className={button+" bg-accent/15"} disabled={choices.length!==question.marks}
          onClick={() => save(checkBankChoices(key,choices,question.marks))}>Check answer</button>}
      </div>
    </div>}
    {!examMode && key && !onPaper && (score?.method === "checked" || reviewed) && <p className="text-sm text-secondary">Correct: {right.map(letter).join(" or ")}</p>}
    {!examMode && manual && answerOpen && (question.marks <= CHIP_LIMIT
      ? <div className="space-y-1.5">
        <p className="text-sm">{score ? "Change your mark" : <>How many marks did you get for Q{question.ref}? <span className="text-secondary">Use the mark scheme.</span></>}</p>
        <div role="group" aria-label={`Marks for Q${question.ref}`} className="flex flex-wrap gap-1.5">
          {Array.from({length:question.marks+1},(_,n) => <button key={n} type="button" className={chip} aria-pressed={score?.awarded === n}
            aria-label={`${n} out of ${question.marks}`} onClick={() => save({ awarded:n, max:question.marks, method:"self" })}>{n}</button>)}
        </div>
      </div>
      : <form className="flex flex-wrap items-center gap-2" onSubmit={e=>{e.preventDefault();save(recordableBankScore(input,question.marks));}}>
        <label className="text-sm">Marks for Q{question.ref}
          <input aria-label={`Marks for Q${question.ref} (0 to ${question.marks})`} type="number" min={0} max={question.marks} step={1} inputMode="numeric"
            placeholder="0" required className="mx-2 min-h-10 w-20 rounded-lg border border-[var(--surface-border)] bg-primary px-2"
            value={input} onChange={e=>setInput(e.target.value)} />
        </label>
        <span className="text-sm text-secondary">out of {question.marks}</span>
        <button type="submit" className={button}>{score ? "Update self-mark" : "Save self-mark"}</button>
      </form>)}
    {!examMode && manual && answerOpen && !key && question.marks > 1 && question.marks <= CHIP_LIMIT && question.format !== "extended-response" && !question.skills.includes("extended") &&
      <MarkCreditTally key={`${answerId}:${score?.awarded ?? "new"}`} max={question.marks} initial={score?.awarded}
        onSave={awarded=>save({ awarded,max:question.marks,method:"self" })} />}
    {!examMode && manual && answerOpen && !score && <p className="text-xs text-secondary">Mark it yourself against the official mark scheme, method marks included.</p>}
    {feedback && <p role="status" className="text-sm text-secondary">{feedback}</p>}
  </section>;
}
