"use client";

import { useAccountOwner } from "@/components/auth/AccountStatus";
import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import { bookmarksHref, libraryHref, mistakeBankHref } from "@/lib/deskNavigation";
import { ArrowUpRight, Bookmark, NotebookPen, Play, Plus, Search } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { DAY, mistakeIsDue, type Mistake } from "@/lib/studyWorkspace";
import { addStudyMistake, removeStudyMistakes, reviewStudyMistake, useStudy } from "./studyStorage";

import { pilotReviewHref } from "@/lib/mistakeReview";
import { cleanRetryHref } from "@/lib/cleanRetry";
import { buildSavedRevision, exactBankItem, exactMistakeKey } from "@/lib/savedRevision";
import { paperBookmarks, type PaperBookmark } from "@/lib/paperQuestionMarks";
import { removePaperBookmark, usePaperQuestions } from "@/components/pastpapers/paperQuestionStore";
import { mistakeReviewHref, paperQuestionTarget } from "@/lib/paperQuestionRetry";
import { PaperQuestionRetry } from "./PaperQuestionRetry";
import { WeakSpotsSession } from "./WeakSpotsSession";
import { hasMistakeReason,mistakePatternSummary,mistakeReasons,type MistakeReason } from "@/lib/mistakePatterns";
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
      question: String(data.get("question") || ""), notes: [String(data.get("reason")||""),String(data.get("notes")||"")].filter(Boolean).join("\n"),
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
      <label className="block text-sm font-medium">Reason (optional)<select name="reason" defaultValue="" className={input}><option value="">Choose if known</option>{mistakeReasons.map(r=><option key={r}>{r}</option>)}</select></label>
      <label htmlFor={id + "-notes"} className="block text-sm font-medium">What tripped you up? (optional)
        <textarea id={id + "-notes"} name="notes" maxLength={800} rows={3} className={input} />
      </label>
      <button type="submit" className="min-h-11 rounded-lg bg-accent/15 px-4 text-sm font-semibold text-accent hover:bg-accent/25">Save mistake</button>
      <p className="text-sm text-secondary" aria-live="polite">{status}</p>
    </form>
  );
}

const views = [
  ["all", "All"], ["retry", "Needs retry"], ["retried", "Retried"], ["mastered", "Mastered"],
] as const;
type ReviewFilter = typeof views[number][0];
const stateTone: Record<string, string> = {
  retry: "bg-rose-500", retried: "bg-amber-500", mastered: "bg-emerald-500", saved: "bg-accent",
};
const paperStatusLabel = { right: "Got it", unsure: "Unsure", wrong: "Wrong" } as const;
const pill = "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold";

export function MistakeBank({initialReview, mode="mistakes"}:{initialReview?:string; mode?:"mistakes"|"bookmarks"}={}) {
  const owner = useAccountOwner();
  const { mistakes } = useStudy();
  const bookmarks = useSavedQuestionRefs();
  const scores = useQuestionScores();
  const paperBook = usePaperQuestions();
  const [review,setReview] = useState(initialReview);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [now, setNow] = useState(() => Date.now());
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [reasonFilter,setReasonFilter]=useState<MistakeReason>();
  const patterns=mistakePatternSummary(mistakes.filter(m=>!subjectFilter||m.subject===subjectFilter));
  const isBookmarks = mode === "bookmarks";
  const allRows = buildSavedRevision(bookmarks, scores, mistakes, now);
  const mistakeRows = allRows.filter(row => row.mistakes.length > 0 || row.state === "retry");
  const bankBookmarkRows = allRows.filter(row => Boolean(row.bookmark));
  const paperMarks = paperBookmarks(paperBook);
  const rows = isBookmarks ? bankBookmarkRows : mistakeRows;
  const subjects = [...new Set([...rows.map(row => row.subject), ...(isBookmarks ? paperMarks.map(p => p.subject) : [])].filter(Boolean))].sort();
  const words = query.trim().toLowerCase();
  const matches = (title: string, subject: string, extra = "") => (!subjectFilter || subject === subjectFilter) &&
    (!words || (title + " " + subject + " " + extra).toLowerCase().includes(words));
  const shown = (isBookmarks ? rows : rows.filter(row => review ? row.mistakes.some(m => m.id === review) :
    filter === "all" || row.state === filter)).filter(row => review || matches(row.title, row.subject, row.mistakes.map(m => m.question + " " + m.notes).join(" "))).filter(row=>isBookmarks||review||!reasonFilter||hasMistakeReason(row.mistakes,reasonFilter));
  const shownPapers = isBookmarks ? paperMarks.filter(p => matches(p.title, p.subject, "question " + p.question)) : [];
  const due = mistakeRows.filter(row => row.state === "retry").length;
  const countFor = (id: ReviewFilter) => mistakeRows.filter(row => id === "all" || row.state === id).length;
  const bankedPaper = (p: PaperBookmark) => {
    const key = exactMistakeKey({ href: p.href, paperUrl: p.paperUrl, question: p.question });
    return key ? mistakes.find(m => exactMistakeKey(m) === key) : undefined;
  };

  return (
    <div className="mt-6 space-y-6">
      <nav aria-label="Saved questions" className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-1">
          <Link href={mistakeBankHref} scroll={false} aria-current={!isBookmarks ? "page" : undefined} className={pill + " aria-[current=page]:bg-accent/15 aria-[current=page]:text-accent text-secondary hover:text-foreground"}>
            <NotebookPen className="size-4" aria-hidden="true" />Mistake Bank <span className="tabular-nums text-xs opacity-80">{mistakeRows.length}</span>
          </Link>
          <Link href={bookmarksHref} scroll={false} aria-current={isBookmarks ? "page" : undefined} className={pill + " aria-[current=page]:bg-accent/15 aria-[current=page]:text-accent text-secondary hover:text-foreground"}>
            <Bookmark className="size-4" aria-hidden="true" />Bookmarks <span className="tabular-nums text-xs opacity-80">{bankBookmarkRows.length + paperMarks.length}</span>
          </Link>
        </div>
        {!isBookmarks && due > 0 && <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold">{due} ready to retry</span>}
      </nav>

      {!isBookmarks ? <div className="grid gap-3 sm:grid-cols-3">
        {([["retry", "Needs retry", "Try these from memory first."], ["retried", "Retried", "Coming back for a second check."], ["mastered", "Mastered", "Right on the last retry."]] as const).map(([id, label, hint]) =>
          <button key={id} type="button" aria-pressed={!review && filter === id} onClick={() => { setNow(Date.now()); setReview(undefined); setFilter(filter === id ? "all" : id); }}
            className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 text-left transition hover:border-accent/50 aria-pressed:border-accent aria-pressed:bg-accent/10">
            <span className="flex items-center gap-2 text-xs font-semibold text-secondary"><span className={"size-2 rounded-full " + stateTone[id]} aria-hidden="true" />{label}</span>
            <strong className="mt-1 block text-2xl tabular-nums">{countFor(id)}</strong>
            <span className="text-xs text-secondary">{hint}</span>
          </button>)}
      </div> : <p className="text-sm text-secondary">Bookmark a question in any Question Bank, or tap a question number while you sit a past paper. A bookmark doesn’t schedule a retry; send it to the Mistake Bank when you want one.</p>}

      {!isBookmarks && <div className="flex flex-wrap gap-2">
        <Link href={pilotReviewHref} className={pill + " bg-accent/15 text-accent hover:underline"}><Play className="size-4" aria-hidden="true" />Start a five-minute review</Link>
        <details className="group w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] sm:w-auto sm:min-w-[22rem] open:w-full">
          <summary className={pill + " cursor-pointer list-none text-foreground [&::-webkit-details-marker]:hidden"}><Plus className="size-4" aria-hidden="true" />Add a mistake by hand</summary>
          <div className="border-t border-[var(--surface-border)] p-4"><MistakeForm onSaved={() => { setNow(Date.now()); setReview(undefined); setFilter("retry"); }} /></div>
        </details>
      </div>}

      {!isBookmarks && !review && <section className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4" aria-label="Mistake patterns">
        <h2 className="font-bold">Mistake patterns{subjectFilter?" · "+subjectFilter:""}</h2>
        <p className="mt-1 text-sm text-secondary">{patterns.rated}/{patterns.total} saved questions have a selected reason. Reasons can overlap; free-text notes and low scores are never guessed.</p>
        {patterns.reasons.length>0?<div className="mt-3 grid gap-2 sm:grid-cols-2">{patterns.reasons.map(({reason,count})=><button type="button" key={reason} aria-pressed={reason===reasonFilter} onClick={()=>{setReasonFilter(reason===reasonFilter?undefined:reason);setFilter("all");}} className="min-h-11 rounded-lg border border-[var(--surface-border)] p-2 text-left aria-pressed:border-accent hover:border-accent">
          <span className="flex justify-between gap-2 text-sm font-semibold"><span>{reason}</span><span>{count}</span></span>
          <span aria-hidden="true" className="mt-2 block h-1.5 rounded-full bg-accent/10"><span className="block h-full rounded-full bg-accent" style={{width:100*count/Math.max(1,patterns.rated)+"%"}}/></span>
        </button>)}</div>:<p className="mt-2 text-sm text-secondary">Choose why marks were lost when you save a question, or add a reason to an existing mistake.</p>}
        {reasonFilter&&<button onClick={()=>setReasonFilter(undefined)} type="button" className="hub-link min-h-11">Clear reason filter</button>}
      </section>}
      {!isBookmarks && !review && <WeakSpotsSession mistakes={mistakes} scores={scores} now={now} />}

      <section aria-labelledby="mistake-list" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mistake-list" className="text-lg font-bold">{isBookmarks ? "Saved questions" : review ? "Selected retry" : views.find(([id]) => id === filter)?.[1] === "All" ? "Your retries" : views.find(([id]) => id === filter)?.[1]}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <span className="sr-only">Search saved questions</span>
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-secondary" aria-hidden="true" />
              <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search" className="min-h-10 w-44 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] pl-8 pr-2 text-sm text-foreground outline-none focus:border-accent" />
            </label>
            {subjects.length > 1 && <label><span className="sr-only">Subject</span>
              <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)} className="min-h-10 max-w-56 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-2 text-sm text-foreground">
                <option value="">All subjects</option>
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select></label>}
            {review && <button type="button" className="min-h-10 rounded-lg border border-[var(--surface-border)] px-3 text-sm" onClick={() => setReview(undefined)}>Show all</button>}
          </div>
        </div>
        <p className="text-sm text-secondary" aria-live="polite">{status}</p>
        {!shown.length && !shownPapers.length && <div className="rounded-xl border border-dashed border-[var(--surface-border-strong)] bg-[var(--surface)] p-6 text-center text-sm text-secondary">
          {words || subjectFilter || reasonFilter ? "Nothing matches those filters." : isBookmarks ? <>No bookmarks yet. Open a Question Bank or sit a past paper and tap the bookmark on any question. <Link className="hub-link min-h-11 justify-center" href={libraryHref}>Browse the Library</Link></>
            : review ? "This retry is no longer saved. Choose Show all to see the rest." : filter === "all" ? <>No retries yet. When a question goes wrong in a Question Bank or a past paper, send it here and it comes back for a retry. <Link className="hub-link min-h-11 justify-center" href={libraryHref}>Find something to practise</Link></> : "Nothing in this view right now."}
        </div>}
        <ul className="space-y-2.5">
          {shownPapers.map(p => {
            const banked = bankedPaper(p);
            const retry = cleanRetryHref(p.href, p.question);
            return <li key={p.paperId + "#" + p.question} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-accent">Past paper · Question {p.question}</p>
                  <h3 className="mt-0.5 break-words font-semibold">{p.title}</h3>
                  {p.subject && <p className="text-sm text-secondary">{p.subject}</p>}
                </div>
                <span className="rounded-full border border-[var(--surface-border)] px-2.5 py-0.5 text-xs text-secondary">{p.status ? paperStatusLabel[p.status] : "Bookmarked"}{banked ? " · In Mistake Bank" : ""}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium">
                {retry ? <a href={retry} className={pill + " bg-accent/15 text-accent hover:underline"}>Try it again</a> : p.paperUrl && <DocumentLink href={p.paperUrl} className={pill + " bg-accent/15 text-accent hover:underline"}>Open the paper <ArrowUpRight aria-hidden="true" className="size-3.5" /></DocumentLink>}
                {retry && p.paperUrl && <DocumentLink href={p.paperUrl} className="hub-link min-h-10">Question paper <ArrowUpRight aria-hidden="true" className="size-3.5" /></DocumentLink>}
                {!banked && <button type="button" className="min-h-10 text-accent hover:underline" onClick={() => setStatus(addStudyMistake({ title: p.title, subject: p.subject, question: p.question, notes: "", href: p.href, paperUrl: p.paperUrl }) ? "Added to Mistake Bank. Your bookmark is still here." : "Couldn’t add this to Mistake Bank.")}>Add to Mistake Bank</button>}
                <button type="button" className="min-h-10 text-secondary hover:underline" onClick={() => setStatus(removePaperBookmark(p.paperId, p.question) ? "Bookmark removed." : "This browser couldn’t remove the bookmark.")}>Remove bookmark</button>
              </div>
            </li>;
          })}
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
            return <li key={row.key} className="relative overflow-hidden rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 pl-5">
              <span className={"absolute inset-y-0 left-0 w-1 " + stateTone[isBookmarks ? "saved" : row.state]} aria-hidden="true" />
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-accent">{row.bookmark || exactBankItem(row.href) ? "Question Bank" : m?.paperUrl || guidedPaper ? "Past paper" : "Your note"}{m?.question ? " · Question " + m.question : ""}</p>
                  <h3 className="mt-0.5 break-words font-semibold">{row.title}</h3>
                  {row.subject && <p className="text-sm text-secondary">{row.subject}</p>}
                </div>
                <span className="rounded-full border border-[var(--surface-border)] px-2.5 py-0.5 text-xs text-secondary">{isBookmarks ? (m ? "Also in Mistake Bank" : row.suggestedByScore ? "Suggested in Mistake Bank" : "Bookmarked") : !m && row.suggestedByScore ? "Suggested from your saved mark" : <>{views.find(([id]) => id === row.state)?.[1]}{next ? " · Review " + next : m && row.state !== "mastered" ? " · Due now" : ""}</>}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium">
                {isBookmarks ? (row.href && <Link href={row.href} className={pill + " bg-accent/15 text-accent hover:underline"}>Open question</Link>) : guidedPaper ? (!openGuidedPaper && <Link href={mistakeReviewHref(guidedPaper.id) ?? mistakeBankHref} scroll={false} className={pill + " bg-accent/15 text-accent hover:underline"}>Try again</Link>) : clean ? <a href={clean} className={pill + " bg-accent/15 text-accent hover:underline"}>Try again</a> :
                  m?.paperUrl ? <DocumentLink href={m.paperUrl} className={pill + " bg-accent/15 text-accent hover:underline"}>Try again <ArrowUpRight aria-hidden="true" className="size-3.5" /></DocumentLink> :
                  row.href ? <Link href={row.href} className={pill + " bg-accent/15 text-accent hover:underline"}>Try again</Link> :
                  <details className="max-w-full"><summary className={pill + " cursor-pointer bg-accent/15 text-accent"}>Try again</summary><p className="mt-1 text-xs text-secondary">Explain this topic or redo the question from memory before revealing your notes.</p></details>}
                {!isBookmarks && m && <Link href={"/flashcards?mistake="+encodeURIComponent(m.id)} className="hub-link min-h-10">Make flashcard</Link>}
                {!isBookmarks && (m || row.href) && !m?.guidedReview && !guidedPaper && <>
                  <button type="button" className="min-h-10 px-1 text-secondary hover:underline" onClick={() => move(false)}>Not yet</button>
                  <button type="button" className="min-h-10 px-1 text-accent hover:underline" onClick={() => move(true)}>Got it</button>
                </>}
                {isBookmarks && !m && row.href && <button type="button" className="min-h-10 text-accent hover:underline" onClick={() => { const ok=addStudyMistake({title:row.title,subject:row.subject,href:row.href,question:"",notes:""},Date.now());setStatus(ok ? "Added to Mistake Bank. Your bookmark is still here." : "Couldn’t add this to Mistake Bank."); }}>Add to Mistake Bank</button>}
                {isBookmarks && row.bookmark && <button type="button" className="min-h-10 text-secondary hover:underline" onClick={() => setStatus(updateSavedQuestionRefs([row.bookmark!], false, owner) ? "Bookmark removed." : "This browser couldn’t remove the bookmark.")}>Remove bookmark</button>}
                {!isBookmarks && m && <button type="button" aria-label={`${row.suggestedByScore ? "Remove retry record" : "Remove retry"} for ${m.title}`}
                  className="min-h-10 text-secondary hover:underline" onClick={() => {
                    const ok = removeStudyMistakes(row.mistakes.map(entry => entry.id));
                    setStatus(!ok ? "This browser couldn’t remove the retry." : row.suggestedByScore
                      ? "Retry record removed. Mistake Bank still suggests this question because of your saved mark."
                      : "Retry removed.");
                  }}>{row.suggestedByScore ? "Remove retry record" : "Remove"}</button>}
              </div>
              {guidedPaper && openGuidedPaper && <PaperQuestionRetry mistake={guidedPaper} onRated={()=>setNow(Date.now())}/>}
              {!isBookmarks && !guidedPaper && (row.score || m?.guidedReview || row.notes.length>0) && <details className="mt-2 border-t border-[var(--surface-border)] text-sm">
                <summary className="flex min-h-10 cursor-pointer items-center text-secondary">Notes and marks</summary>
                {m?.guidedReview?.original && <p className="text-secondary">First mark: {m.guidedReview.original.awarded}/{m.guidedReview.original.max}</p>}
                {m?.guidedReview?.attempts.map(mark => <p key={mark.at} className="text-secondary">Retry: {mark.awarded}/{mark.max} · {new Date(mark.at).toLocaleDateString("en-GB")}</p>)}
                {row.score && !m?.guidedReview && <p className="text-secondary">{row.score.awarded}/{row.score.max} marks recorded</p>}
                {row.notes.map(note => <p key={note} className="mt-1 whitespace-pre-wrap break-words">{note}</p>)}
              </details>}
            </li>;
          })}
        </ul>
      </section>
    </div>
  );
}
