"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addStudyMistake, useStudy } from "@/components/study/studyStorage";
import {
  cellBiologyPilotPath,
  cellBiologyQuestions,
  cellBiologyTopics,
  type CellBiologyQuestion,
} from "@/lib/cellBiologyPilot";

const action = "inline-flex min-h-11 items-center rounded-lg border border-[var(--surface-border)] px-3 py-2 text-sm font-semibold hover:border-accent focus-visible:outline-2 focus-visible:outline-accent";

function questionHref(id: string) {
  return cellBiologyPilotPath + "?item=" + id;
}

export function CellBiologyPilot({ item }: { item?: string }) {
  const selected: CellBiologyQuestion | undefined = cellBiologyQuestions.find(q => q.id === item);
  const [filter, setFilter] = useState<"all" | keyof typeof cellBiologyTopics>(selected?.topic ?? "all");

  useEffect(() => {
    if (!selected) return;
    document.getElementById("cell-biology-" + selected.id)?.scrollIntoView({ block: "start" });
  }, [selected]);

  return (
    <section aria-labelledby="cell-biology-pilot" className="mt-7 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Free practice set · AQA GCSE Biology 8461</p>
      <h2 id="cell-biology-pilot" className="mt-1 text-2xl font-bold">Cell Biology</h2>
      <p className="mt-2 text-sm text-secondary">12 original ElevateU questions. Try an answer before revealing the marking points and worked answer. You can save a question to Mistake Bank in this browser without an account.</p>
      <fieldset className="mt-4 flex flex-wrap gap-2">
        <legend className="sr-only">Filter by topic</legend>
        {(["all", "structure", "division", "transport"] as const).map(key => (
          <button key={key} type="button" className={action + " aria-pressed:bg-accent/15 aria-pressed:text-accent"}
            aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {key === "all" ? "All questions" : cellBiologyTopics[key]}
          </button>
        ))}
      </fieldset>
      <div className="mt-5 space-y-3">
        {cellBiologyQuestions.map((q, index) => (
          <QuestionCard key={q.id} q={q} number={index + 1} hidden={filter !== "all" && q.topic !== filter} />
        ))}
      </div>
      <p className="mt-5 text-xs text-secondary">Aligned to <a href="https://www.aqa.org.uk/subjects/biology/gcse/biology-8461/specification/subject-content/cell-biology" className="underline">AQA’s Cell Biology specification</a>. Not past-paper questions or official AQA mark schemes.</p>
    </section>
  );
}

function QuestionCard({ q, number, hidden }: { q: CellBiologyQuestion; number: number; hidden: boolean }) {
  const [choice, setChoice] = useState<number>();
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState("");
  const { mistakes } = useStudy();
  const href = questionHref(q.id);
  const saved = mistakes.some(m => m.href === href);
  const heading = "cell-biology-" + q.id;
  function saveQuestion() {
    if (saved) return;
    const success = addStudyMistake({
      title: q.title, subject: "AQA GCSE Biology · Cell Biology",
      question: String(number), notes: "", href,
    });
    setStatus(success ? "Saved to Mistake Bank." : "Couldn’t save this question in this browser.");
  }
  return (
    <article id={heading} hidden={hidden} className="scroll-mt-28 rounded-xl border border-[var(--surface-border)] bg-primary/40 p-4">
      <h3 className="font-semibold">Q{number}. {q.title} <span className="text-sm font-normal text-secondary">[{q.marks.length} {q.marks.length === 1 ? "mark" : "marks"}]</span></h3>
      <p className="mt-2 text-sm leading-relaxed">{q.prompt}</p>
      {q.options ? (
        <fieldset className="mt-3 grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">Choose an answer for question {number}</legend>
          {q.options.map((option, i) => <label key={option} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 text-sm has-checked:border-accent">
            <input type="radio" className="accent-accent" name={heading} checked={choice === i} onChange={() => setChoice(i)} />
            {option}
          </label>)}
        </fieldset>
      ) : (
        <label className="mt-3 block text-sm text-secondary">Your answer to question {number}
          <textarea rows={2} value={answer} onChange={event => setAnswer(event.target.value)} className="mt-1 block w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2.5 text-foreground focus-visible:outline-2 focus-visible:outline-accent" />
        </label>
      )}
      <details className="mt-3 rounded-lg border border-[var(--surface-border)] p-3 text-sm">
        <summary className="cursor-pointer font-semibold text-accent">Show marking points and worked answer</summary>
        {choice !== undefined && <p className="mt-3 font-medium">{choice === q.correctIndex ? "Your choice is correct." : "Not quite. Compare your choice with the explanation."}</p>}
        <ul className="mt-2 list-disc space-y-1 pl-5">{q.marks.map(point => <li key={point}>{point}</li>)}</ul>
        <p className="mt-3"><strong>Worked answer:</strong> {q.answer}</p>
      </details>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {saved ? <Link href="/mistake-bank" className={action}>Saved · Open Mistake Bank</Link>
          : <button type="button" className={action} onClick={saveQuestion}>Add to Mistake Bank</button>}
        <span role="status" className="text-sm text-secondary">{status}</span>
      </div>
    </article>
  );
}
