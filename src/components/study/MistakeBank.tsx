"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import { bookmarksHref, libraryHref, mistakeBankHref } from "@/lib/deskNavigation";
import { ArrowUpRight } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { DAY, mistakeIsDue, type Mistake } from "@/lib/studyWorkspace";
import { addStudyMistake, removeStudyMistakes, reviewStudyMistake, useStudy } from "./studyStorage";

import { pilotReviewHref } from "@/lib/mistakeReview";
import { cleanRetryHref } from "@/lib/cleanRetry";
import { buildSavedRevision } from "@/lib/savedRevision";
import { mistakeReviewHref, paperQuestionTarget } from "@/lib/paperQuestionRetry";
import { PaperQuestionRetry } from "./PaperQuestionRetry";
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
  ["all", "All retries"], ["retry", "Needs retry"], ["retried", "Retried"], ["mastered", "Mastered"],
] as const;
type ReviewFilter = typeof views[number][0];

export function MistakeBank({initialReview, mode="mistakes"}:{initialReview?:string; mode?:"mistakes"|"bookmarks"}={}) {
  const { mistakes } = useStudy();
  const bookmarks = useSavedQuestionRefs();
  const scores = useQuestionScores();
  const [review,setReview] = useState(initialReview);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [now, setNow] = useState(() => Date.now());
  const [status, setStatus] = useState("");
  const isBookmarks = mode === "bookmarks";
  const rows = buildSavedRevision(bookmarks, scores, mistakes, now).filter(row =>
    isBookmarks ? Boolean(row.bookmark) : row.mistakes.length > 0 || row.state === "retry");
  const shown = isBookmarks ? rows : rows.filter(row => review ? row.mistakes.some(m => m.id === review) :
    filter === "all" || row.state === filter);
  return (
    <div className="mt-7 space-y-7">
      {!isBookmarks && <><p className="text-sm text-secondary">Try the question from memory first. Choose Not yet to revisit it tomorrow, or Got it to check again in three days.</p>
      <Link href={pilotReviewHref} className="inline-flex min-h-11 items-center rounded-lg bg-accent/15 px-4 text-sm font-semibold text-accent hover:underline">Start a five-minute review</Link>
      <details className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
        <summary className="min-h-9 cursor-pointer font-semibold">Add a mistake</summary>
        <div className="mt-3"><MistakeForm onSaved={() => { setNow(Date.now()); setReview(undefined); setFilter("retry"); }} /></div>
      </details></>}
      <section aria-labelledby="mistake-list">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mistake-list" className="text-lg font-bold">{isBookmarks ? "Saved questions" : review ? "Selected retry" : "Your retries"}</h2>
          {!isBookmarks && <div className="flex flex-wrap gap-2 text-sm" role="group" aria-label="Filter your questions">
            {views.map(([id,label]) => <button key={id} type="button" aria-pressed={!review && filter === id}
              className="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 aria-pressed:bg-accent/15"
              onClick={() => { setNow(Date.now()); setReview(undefined); setFilter(id); }}>{label} ({rows.filter(row => id === "all" || row.state === id).length})</button>)}
          </div>}
        </div>
        <p className="mt-2 text-sm text-secondary" aria-live="polite">{status}</p>
        {!shown.length && <div className="mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 text-sm text-secondary">
          {isBookmarks ? <>Use the bookmark in a Question Bank to save a question for later. <Link className="hub-link min-h-11" href={libraryHref}>Browse the Library</Link></>
            : review ? "This retry is no longer saved. Choose All retries to see the rest." : "No retries in this view yet. Add a question you want to try again."}
        </div>}
        <ul className="mt-3 space-y-3">
          {shown.map(row => {
            const m = row.mistakes.find(item=>item.id===review) ?? row.mistakes[0];
            const guidedPaper = !isBookmarks && m && paperQuestionTarget(m) ? m : undefined;
            const openGuidedPaper = guidedPaper && review !== undefined && row.mistakes.some(entry => entry.id === review);
            const clean = !isBookmarks && !guidedPaper && (m || row.state === "retry") && cleanRetryHref(row.href,m?.question);
            const next = m && row.state !== "mastered" && !mistakeIsDue(m, now) ? new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(m.dueAt) : undefined;
            function move(reviewed: boolean) {
              const ok = m ? reviewStudyMistake(m.id, reviewed) : row.href && addStudyMistake({
                title: row.title, subject: row.subject, question: "", notes: "", href: row.href,
              }, Date.now() + DAY * (reviewed ? 3 : 1), reviewed);
              setStatus(ok ? (reviewed ? "Got it. Review again in three days." : "Saved for another try tomorrow.") : "This browser couldn’t update the retry.");
              setNow(Date.now());
            }
            return <li key={row.key} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="break-all font-semibold">{row.title}</h3>
                <span className="text-xs font-medium text-secondary">{isBookmarks ? (m ? "Also in Mistake Bank" : row.suggestedByScore ? "Suggested in Mistake Bank" : "Bookmarked") : !m && row.suggestedByScore ? "Suggested from your saved mark" : <>{views.find(([id]) => id === row.state)?.[1]}{next ? " · Review " + next : m && row.state !== "mastered" ? " · Due now" : ""}</>}</span>
              </div>
              {(row.subject || m?.question) && <p className="mt-1 text-sm text-secondary">{[row.subject, m?.question && "Question " + m.question].filter(Boolean).join(" · ")}</p>}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium">
                {isBookmarks ? (row.href && <Link href={row.href} className="hub-link min-h-11">Open saved question</Link>) : guidedPaper ? (!openGuidedPaper && <Link href={mistakeReviewHref(guidedPaper.id) ?? mistakeBankHref} scroll={false} className="hub-link min-h-11">Try again</Link>) : clean ? <a href={clean} className="inline-flex min-h-11 items-center rounded-lg bg-accent/15 px-3 text-accent hover:underline">Try again</a> :
                  m?.paperUrl ? <DocumentLink href={m.paperUrl} className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-accent/15 px-3 text-accent hover:underline">Try again <ArrowUpRight aria-hidden="true" className="size-3.5" /></DocumentLink> :
                  row.href ? <Link href={row.href} className="inline-flex min-h-11 items-center rounded-lg bg-accent/15 px-3 text-accent hover:underline">Try again</Link> :
                  <details className="max-w-full"><summary className="inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-accent/15 px-3 text-accent">Try again</summary><p className="mt-1 text-xs text-secondary">Explain this topic or redo the question from memory before revealing your notes.</p></details>}
                {!isBookmarks && m && <Link href={"/flashcards?mistake="+encodeURIComponent(m.id)} className="hub-link min-h-11">Make flashcard</Link>}
                {!isBookmarks && (m || row.href) && !m?.guidedReview && !guidedPaper && <>
                  <button type="button" className="min-h-11 px-1 text-secondary hover:underline" onClick={() => move(false)}>Not yet</button>
                  <button type="button" className="min-h-11 px-1 text-accent hover:underline" onClick={() => move(true)}>Got it</button>
                </>}
                {isBookmarks && !m && row.href && <button type="button" className="min-h-11 text-accent hover:underline" onClick={() => { const ok=addStudyMistake({title:row.title,subject:row.subject,href:row.href,question:"",notes:""},Date.now());setStatus(ok ? "Added to Mistake Bank. Your bookmark is still here." : "Couldn’t add this to Mistake Bank."); }}>Add to Mistake Bank</button>}
                {isBookmarks && row.bookmark && <button type="button" className="min-h-10 text-secondary hover:underline" onClick={() => setStatus(updateSavedQuestionRefs([row.bookmark!], false) ? "Bookmark removed." : "This browser couldn’t remove the bookmark.")}>Remove bookmark</button>}
                {!isBookmarks && m && <button type="button" aria-label={`${row.suggestedByScore ? "Remove retry record" : "Remove retry"} for ${m.title}`}
                  className="min-h-11 text-secondary hover:underline" onClick={() => {
                    const ok = removeStudyMistakes(row.mistakes.map(entry => entry.id));
                    setStatus(!ok ? "This browser couldn’t remove the retry." : row.suggestedByScore
                      ? "Retry record removed. Mistake Bank still suggests this question because of your saved mark."
                      : "Retry removed.");
                  }}>{row.suggestedByScore ? "Remove retry record" : "Remove retry"}</button>}
              </div>
              {guidedPaper && openGuidedPaper && <PaperQuestionRetry mistake={guidedPaper} onRated={()=>setNow(Date.now())}/>}
              {!isBookmarks && !guidedPaper && (row.score || m?.guidedReview || row.notes.length>0) && <details className="mt-2 border-t border-[var(--surface-border)] text-sm">
                <summary className="flex min-h-11 cursor-pointer items-center text-secondary">Previous notes and marks</summary>
                {m?.guidedReview?.original && <p className="text-secondary">First mark: {m.guidedReview.original.awarded}/{m.guidedReview.original.max}</p>}
                {m?.guidedReview?.attempts.map(mark => <p key={mark.at} className="text-secondary">Retry: {mark.awarded}/{mark.max} · {new Date(mark.at).toLocaleDateString("en-GB")}</p>)}
                {row.score && !m?.guidedReview && <p className="text-secondary">{row.score.awarded}/{row.score.max} marks recorded</p>}
                {row.notes.map(note => <p key={note} className="mt-1 whitespace-pre-wrap break-words">{note}</p>)}
              </details>}
            </li>;
          })}
        </ul>
      </section>
      <Link className="hub-link min-h-11" href={isBookmarks ? mistakeBankHref : bookmarksHref}>
        {isBookmarks ? "Open Mistake Bank" : "Open Bookmarks"}
      </Link>
    </div>
  );
}
