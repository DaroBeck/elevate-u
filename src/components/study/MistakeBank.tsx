"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { mistakeIsDue, type Mistake } from "@/lib/studyWorkspace";
import { addStudyMistake, removeStudyMistake, reviewStudyMistake, useStudy } from "./studyStorage";

export type MistakeSource = Pick<Mistake, "title" | "subject" | "href" | "paperUrl"> & { question?: string };
export function MistakeForm({ source, onSaved }: { source?: MistakeSource; onSaved?: () => void }) {
  const id = useId();
  const [status, setStatus] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const title = source?.title || String(data.get("title") || "");
    if (!title.trim()) { setStatus("Enter a question or topic name."); return; }
    const saved = addStudyMistake({
      title, subject: source?.subject || String(data.get("subject") || ""),
      question: String(data.get("question") || ""), notes: String(data.get("notes") || ""),
      href: source?.href, paperUrl: source?.paperUrl,
    });
    setStatus(saved ? "Saved to Mistake Bank." : "Couldn’t save this. Check that browser storage is enabled or remove an older entry.");
    if (saved) {
      e.currentTarget.reset();
      onSaved?.();
    }
  }
  const input = "mt-1.5 block w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3 py-2 text-sm text-foreground focus:outline-2 focus:outline-accent";
  return (
    <form className="space-y-3" onSubmit={submit}>
      {source ? <p className="text-sm text-secondary">{source.subject} · {source.title}</p> : (
        <div className="grid gap-3 sm:grid-cols-2">
          <label htmlFor={id + "-title"} className="text-sm font-medium">Question or topic
            <input autoComplete="off" id={id + "-title"} name="title" required maxLength={150} placeholder="e.g. Calculating percentage change" className={input} />
          </label>
          <label htmlFor={id + "-subject"} className="text-sm font-medium">Subject (optional)
            <input id={id + "-subject"} name="subject" maxLength={120} placeholder="e.g. GCSE Maths" className={input} />
          </label>
        </div>
      )}
      <label htmlFor={id + "-question"} className="block text-sm font-medium">Question number (optional)
        <input id={id + "-question"} name="question" defaultValue={source?.question} maxLength={40} placeholder="e.g. 3(b)" className={input} />
      </label>
      <label htmlFor={id + "-notes"} className="block text-sm font-medium">What tripped you up? (optional)
        <textarea id={id + "-notes"} name="notes" maxLength={800} rows={3} className={input} />
      </label>
      <button type="submit" className="min-h-11 rounded-lg bg-accent/15 px-4 text-sm font-semibold text-accent hover:bg-accent/25">Save mistake</button>
      <p className="text-sm text-secondary" aria-live="polite">{status}</p>
    </form>
  );
}

export function MistakeBank({initialReview}:{initialReview?:string}={}) {
  const { mistakes } = useStudy();
  const [review,setReview]=useState(initialReview);
  const [filter, setFilter] = useState<"all" | "due">("all");
  const [now, setNow] = useState(() => Date.now());
  const [status, setStatus] = useState("");
  const due = mistakes.filter(m => mistakeIsDue(m, now)).length;
  const shown = mistakes
    .filter(m => (!review || m.id===review) && (filter === "all" || mistakeIsDue(m, now)))
    .sort((a, b) => Number(mistakeIsDue(b, now)) - Number(mistakeIsDue(a, now)) || a.dueAt - b.dueAt || b.createdAt - a.createdAt);
  return (
    <div className="mt-7 space-y-7">
      <details className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
        <summary className="min-h-9 cursor-pointer font-semibold">Add a mistake</summary>
        <div className="mt-3"><MistakeForm onSaved={() => { setNow(Date.now()); setReview(undefined); setFilter("all"); }} /></div>
      </details>
      <section aria-labelledby="mistake-list">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mistake-list" className="text-lg font-bold">{review?"Selected retry":"Your mistakes"}</h2>
          <div className="flex gap-2 text-sm" role="group" aria-label="Filter mistakes">
            <button type="button" aria-pressed={filter === "all"} className="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 aria-pressed:bg-accent/15" onClick={() => { setNow(Date.now()); setReview(undefined); setFilter("all"); }}>All ({mistakes.length})</button>
            <button type="button" aria-pressed={filter === "due"} className="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 aria-pressed:bg-accent/15" onClick={() => { setNow(Date.now()); setReview(undefined); setFilter("due"); }}>Due ({due})</button>
          </div>
        </div>
        <p className="mt-2 text-sm text-secondary" aria-live="polite">{status}</p>
        {!shown.length && <p className="mt-3 rounded-xl border border-[var(--surface-border)] p-4 text-sm text-secondary">{review ? "This retry is no longer saved. Choose All to see the rest." : filter === "due" ? "Nothing due right now." : "Nothing saved yet. Add a mistake here or save one directly from a past paper."}</p>}
        <ul className="mt-3 space-y-3">
          {shown.map(m => (
            <li key={m.id} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-semibold">{m.title}</h3>
                <span className="text-xs font-medium text-secondary">{mistakeIsDue(m, now) ? "Due now" : "Review " + new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(m.dueAt)}</span>
              </div>
              {(m.subject || m.question) && <p className="mt-1 text-sm text-secondary">{[m.subject, m.question && "Question " + m.question].filter(Boolean).join(" · ")}</p>}
              {m.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{m.notes}</p>}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium">
                {m.paperUrl && <a href={m.paperUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1 text-accent hover:underline">Open question paper <ArrowUpRight aria-hidden="true" className="size-3.5" /></a>}
                {m.href && <Link href={m.href} className="inline-flex min-h-10 items-center text-accent hover:underline">Back to archive</Link>}
                <button type="button" className="min-h-10 text-accent hover:underline" onClick={() => { setStatus(reviewStudyMistake(m.id, true) ? "Practised. Review again in three days." : "This browser couldn’t save the review."); setNow(Date.now()); }}>Mark practised</button>
                <button type="button" className="min-h-10 text-secondary hover:underline" onClick={() => { setStatus(reviewStudyMistake(m.id, false) ? "Moved to tomorrow." : "This browser couldn’t save the review."); setNow(Date.now()); }}>Retry tomorrow</button>
                <button type="button" aria-label={"Remove " + m.title} className="min-h-10 text-secondary hover:underline" onClick={() => setStatus(removeStudyMistake(m.id) ? "Mistake removed." : "This browser couldn’t remove the mistake.")}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
