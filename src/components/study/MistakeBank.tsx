"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { DAY, mistakeIsDue, type Mistake } from "@/lib/studyWorkspace";
import { addStudyMistake, removeStudyMistake, reviewStudyMistake, useStudy } from "./studyStorage";

import { cleanRetryHref } from "@/lib/cleanRetry";
import { buildSavedRevision, exactBankItem } from "@/lib/savedRevision";
import { useQuestionScores } from "@/components/topical/questionScores";
import { updateSavedQuestionRefs, useSavedQuestionRefs } from "@/components/topical/savedQuestionRefs";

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

const views = [
  ["all", "All"], ["saved", "Saved"], ["retry", "Needs retry"], ["retried", "Retried"],
] as const;
type ReviewFilter = typeof views[number][0];

export function MistakeBank({initialReview, initialFilter = "all"}:{initialReview?:string; initialFilter?:ReviewFilter}={}) {
  const { mistakes } = useStudy();
  const bookmarks = useSavedQuestionRefs();
  const scores = useQuestionScores();
  const [review,setReview] = useState(initialReview);
  const [filter, setFilter] = useState<ReviewFilter>(initialFilter);
  const [now, setNow] = useState(() => Date.now());
  const [status, setStatus] = useState("");
  const rows = buildSavedRevision(bookmarks, scores, mistakes, now);
  const shown = rows.filter(row => review ? row.mistakes.some(m => m.id === review) :
    filter === "all" || row.state === filter || (filter === "saved" && row.bookmark));
  return (
    <div className="mt-7 space-y-7">
      <details className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
        <summary className="min-h-9 cursor-pointer font-semibold">Add a mistake</summary>
        <div className="mt-3"><MistakeForm onSaved={() => { setNow(Date.now()); setReview(undefined); setFilter("retry"); }} /></div>
      </details>
      <section aria-labelledby="mistake-list">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mistake-list" className="text-lg font-bold">{review ? "Selected retry" : "Your questions"}</h2>
          <div className="flex flex-wrap gap-2 text-sm" role="group" aria-label="Filter your questions">
            {views.map(([id,label]) => <button key={id} type="button" aria-pressed={!review && filter === id}
              className="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 aria-pressed:bg-accent/15"
              onClick={() => { setNow(Date.now()); setReview(undefined); setFilter(id); }}>{label} ({rows.filter(row => id === "all" || row.state === id || (id === "saved" && row.bookmark)).length})</button>)}
          </div>
        </div>
        <p className="mt-2 text-sm text-secondary" aria-live="polite">{status}</p>
        {!shown.length && <p className="mt-3 rounded-xl border border-[var(--surface-border)] p-4 text-sm text-secondary">{review ? "This retry is no longer saved. Choose All to see the rest." : "No questions in this view yet. Bookmark a question or add one to retry."}</p>}
        <ul className="mt-3 space-y-3">
          {shown.map(row => {
            const m = row.mistakes[0];
            const clean = (m || row.state === "retry") && cleanRetryHref(row.href,m?.question);
            const next = m && !mistakeIsDue(m, now) ? new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(m.dueAt) : undefined;
            function move(reviewed: boolean) {
              const ok = m ? reviewStudyMistake(m.id, reviewed) : row.href && addStudyMistake({
                title: row.title, subject: row.subject, question: "", notes: "", href: row.href,
              }, Date.now() + DAY * (reviewed ? 3 : 1), reviewed);
              setStatus(ok ? (reviewed ? "Marked as retried. Review again in three days." : "Moved to tomorrow.") : "This browser couldn’t update the retry.");
              setNow(Date.now());
            }
            return <li key={row.key} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="break-all font-semibold">{row.title}</h3>
                <span className="text-xs font-medium text-secondary">{views.find(([id]) => id === row.state)?.[1]}{next ? " · Review " + next : m ? " · Due now" : ""}</span>
              </div>
              {(row.subject || m?.question || row.score) && <p className="mt-1 text-sm text-secondary">{[row.subject, m?.question && "Question " + m.question, row.score && row.score.awarded + "/" + row.score.max + " marks recorded"].filter(Boolean).join(" · ")}</p>}
              {row.notes.map(note => <p key={note} className="mt-2 whitespace-pre-wrap break-words text-sm">{note}</p>)}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium">
                {clean ? <a href={clean} className="inline-flex min-h-10 items-center text-accent hover:underline">Start fresh retry</a> : row.href && <Link href={row.href} className="inline-flex min-h-10 items-center text-accent hover:underline">{exactBankItem(row.href) ? "Open exact question" : "Open paper or archive"}</Link>}
                {m?.paperUrl && <DocumentLink href={m.paperUrl} className="inline-flex min-h-10 items-center gap-1 text-accent hover:underline">Open question paper <ArrowUpRight aria-hidden="true" className="size-3.5" /></DocumentLink>}
                {(m || row.href) && <><button type="button" className="min-h-10 text-accent hover:underline" onClick={() => move(true)}>Mark retried</button>
                <button type="button" className="min-h-10 text-secondary hover:underline" onClick={() => move(false)}>Retry tomorrow</button></>}
                {row.bookmark && <button type="button" className="min-h-10 text-secondary hover:underline" onClick={() => setStatus(updateSavedQuestionRefs([row.bookmark!], false) ? "Bookmark removed." : "This browser couldn’t remove the bookmark.")}>Remove bookmark</button>}
                {m && <button type="button" aria-label={"Remove retry for " + m.title} className="min-h-10 text-secondary hover:underline" onClick={() => setStatus(row.mistakes.map(entry => removeStudyMistake(entry.id)).every(Boolean) ? "Retry removed." : "This browser couldn’t remove the retry.")}>Remove retry</button>}
              </div>
            </li>;
          })}
        </ul>
      </section>
    </div>
  );
}
