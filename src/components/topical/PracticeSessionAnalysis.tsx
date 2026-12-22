"use client";

import { useState } from "react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import { confidenceLabels, type PracticeSession, type QuestionConfidence } from "@/lib/questionPracticeSessions";

export function QuestionConfidencePicker({ value, locked, onChange }: { value?: QuestionConfidence; locked: boolean; onChange: (value: QuestionConfidence | undefined) => void }) {
  return <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 py-2 text-sm" role="group" aria-label="Confidence before checking">
    <span className="mr-auto"><strong>How sure are you?</strong> <span className="text-xs text-secondary">{locked ? value ? "Saved before checking" : "Checking opened; rating locked" : "Optional · before checking"}</span></span>
    {(Object.keys(confidenceLabels) as QuestionConfidence[]).map(option =>
      <button type="button" key={option} aria-pressed={value === option} disabled={locked}
        className="min-h-10 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium hover:border-accent focus-visible:outline-2 focus-visible:outline-accent aria-pressed:border-accent aria-pressed:bg-accent/15 disabled:cursor-default"
        onClick={() => onChange(value === option ? undefined : option)}>{confidenceLabels[option]}</button>
    )}
  </div>;
}

export function formatQuestionTime(ms: number) {
  if (ms === 0) return "0s";
  if (ms < 1000) return "<1s";
  const seconds = Math.floor(ms / 1000);
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2,"0")}s`;
}

export function PracticeSessionAnalysis({ session, rows, review }: { session: PracticeSession; rows: Map<string,BankQuestionRef>; review: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [limit, setLimit] = useState(25);
  const timeById = session.questionTiming?.byId;
  if (!timeById && !session.confidence) return null;
  const entries = session.ids.map(id => {
    const question = rows.get(id), time = timeById?.[id];
    const max = session.maxMarks?.[id] ?? question?.marks;
    const stored = session.marks[id];
    const score = stored?.max === max ? stored : undefined;
    const confidence = session.confidence?.[id];
    const pace = question?.componentDurationMinutes && question.componentMaxMarks ? question.componentDurationMinutes / question.componentMaxMarks : undefined;
    return { id, question, time, max, score, confidence, pace, abovePace: time !== undefined && max !== undefined && pace !== undefined && time > max * pace * 60_000 };
  });
  const measured = entries.filter(e => e.time !== undefined);
  const timeMs = measured.reduce((sum,e) => sum+(e.time ?? 0),0);
  const scoredMeasured = measured.filter(e => e.score && (e.time ?? 0) > 0);
  const scoredMs = scoredMeasured.reduce((sum,e) => sum+(e.time ?? 0),0);
  const awarded = scoredMeasured.reduce((sum,e) => sum+(e.score?.awarded ?? 0),0);
  const guessedCorrect = entries.filter(e => e.confidence === "guessed" && e.score && e.score.awarded === e.score.max);
  const unsureCorrect = entries.filter(e => e.confidence === "unsure" && e.score && e.score.awarded === e.score.max);
  const confidentMiss = entries.filter(e => e.confidence === "confident" && e.score && e.score.awarded < e.score.max);
  const slower = measured.filter(e => (e.time ?? 0) > 0 && e.max).sort((a,b)=>(b.time! / b.max!)-(a.time! / a.max!)).slice(0,5);
  const sections = new Map<string,{label:string; time:number; measured:number; total:number}>();
  for (const entry of entries) {
    const q = entry.question;
    if (!q) continue;
    const key = q.paperId;
    const label = [q.sitting,q.paperLabel ?? q.paperCode,q.tier].filter(Boolean).join(" · ");
    const section = sections.get(key) ?? { label, time:0, measured:0, total:0 };
    section.total++;
    if (entry.time !== undefined) { section.measured++; section.time += entry.time; }
    sections.set(key,section);
  }
  return <section className="mt-4 space-y-3 rounded-xl border border-[var(--surface-border)] p-3" aria-label="Practice insights">
    <h3 className="font-semibold">Time and confidence</h3>
    {timeById && <div className="space-y-2 text-sm">
      <p><strong>{formatQuestionTime(timeMs)}</strong> active question time{scoredMs > 0 && <> · <strong>{(awarded * 60_000 / scoredMs).toFixed(1)}</strong> marks/min on timed, marked questions</>}</p>
      <p className="text-xs text-secondary">Approximate foreground time only; pauses, other windows and time spent away are excluded. The exam clock is unchanged.{session.questionTiming?.partial && " Some earlier or unobserved time was not captured."} Timing captured for {measured.length} of {entries.length} questions.</p>
      {slower.length > 0 && <div>
        <h4 className="font-medium">Most time per available mark</h4>
        <ul className="mt-1 flex flex-wrap gap-2">{slower.map(e =>
          <li key={e.id}><button type="button" disabled={!e.question} onClick={()=>review(e.id)} className="min-h-10 rounded-lg border border-[var(--surface-border)] px-2 text-left hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">
            Q{e.question?.ref ?? session.ids.indexOf(e.id)+1} · {formatQuestionTime(e.time! / e.max!)}/mark{e.abovePace && <span className="text-xs text-secondary"> · above paper pace</span>}
          </button></li>
        )}</ul>
      </div>}
      {sections.size > 0 && <details className="rounded-lg border border-[var(--surface-border)] p-2">
        <summary className="min-h-9 cursor-pointer font-medium">Time by source paper</summary>
        <ul className="space-y-1 text-secondary">{[...sections.values()].map((section,i)=><li key={i} className="flex flex-wrap justify-between gap-2"><span>{section.label}</span><span>{section.measured ? formatQuestionTime(section.time) : "Not recorded"} · {section.measured}/{section.total} measured</span></li>)}</ul>
      </details>}
    </div>}
    {session.confidence && Object.keys(session.confidence).length > 0 && <div className="rounded-lg bg-[var(--surface)] p-2 text-sm">
      <p><strong>Confidence check</strong> · {Object.keys(session.confidence).length}/{entries.length} rated before checking</p>
      <p className="text-secondary">{guessedCorrect.length} guessed and got full marks · {unsureCorrect.length} unsure and got full marks · {confidentMiss.length} confident but dropped marks</p>
      {guessedCorrect.length > 0 && <p className="mt-1">A correct guess may be luck rather than secure knowledge. Try these again without the answers.</p>}
      {confidentMiss.length > 0 && <p className="mt-1">Check the reasoning for confident answers where marks were lost.</p>}
      {guessedCorrect.length + confidentMiss.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{[...guessedCorrect,...confidentMiss].map(e=><button key={e.id} type="button" disabled={!e.question} onClick={()=>review(e.id)} className="min-h-10 rounded-lg border border-[var(--surface-border)] px-2 text-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent">Review Q{e.question?.ref ?? session.ids.indexOf(e.id)+1}</button>)}</div>}
    </div>}
    <details open={expanded} onToggle={event=>setExpanded(event.currentTarget.open)} className="rounded-lg border border-[var(--surface-border)] p-2">
      <summary className="min-h-9 cursor-pointer font-medium">Every question</summary>
      {expanded && <>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-[var(--surface-border)]"><th scope="col" className="p-2">Question</th><th scope="col" className="p-2">Active time</th><th scope="col" className="p-2">Marks</th><th scope="col" className="p-2">Confidence</th></tr></thead>
            <tbody>{entries.slice(0,limit).map(e=><tr className="border-b border-[var(--surface-border)]" key={e.id}>
              <th scope="row" className="p-2 font-medium"><button disabled={!e.question} type="button" className="min-h-10 text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent" onClick={()=>review(e.id)}>Q{e.question?.ref ?? session.ids.indexOf(e.id)+1}</button>{e.question && <span className="block text-xs font-normal text-secondary">{e.question.paperCode}</span>}</th>
              <td className="p-2 tabular-nums">{e.time === undefined ? "Not recorded" : formatQuestionTime(e.time)}{e.abovePace && <span className="block text-xs text-secondary">Above paper pace</span>}</td>
              <td className="p-2 tabular-nums">{e.score ? `${e.score.awarded}/${e.score.max}` : "Unmarked"}</td>
              <td className="p-2">{e.confidence ? confidenceLabels[e.confidence] : "Not rated"}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {entries.length>limit && <button type="button" className="min-h-10 text-sm text-accent hover:underline" onClick={()=>setLimit(limit+25)}>Show 25 more ({entries.length-limit} remaining)</button>}
      </>}
    </details>
  </section>;
}
