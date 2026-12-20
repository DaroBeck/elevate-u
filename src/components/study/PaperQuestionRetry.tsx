"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { PaperPdfView } from "@/components/pastpapers/PaperPdfView";
import { PaperResponse } from "@/components/notebook/NotebookPaperWork";
import { usePlannerEntries } from "@/components/hub/StudyPlanner";
import { getStudyAccountScope } from "@/lib/accountStudyScope";
import { cleanRetryHref } from "@/lib/cleanRetry";
import { notebookHref } from "@/lib/notebookContext";
import { loadNotebook } from "@/lib/notebookStorage";
import { paperQuestionComparison, paperQuestionStartPage } from "@/lib/paperQuestionComparison";
import { mistakeReviewHref, paperQuestionTarget, readRetryDraft, retryAnswerLimit, retryPageHref, writeRetryDraft } from "@/lib/paperQuestionRetry";
import { addStudyInboxTask } from "@/lib/studyInboxStorage";
import { officialPaperLink, type Mistake } from "@/lib/studyWorkspace";
import { reviewStudyMistake } from "./studyStorage";

const action = "min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent hover:bg-accent/10";
const field = "block w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3 py-2 text-base";
const panel = "space-y-2 rounded-xl border border-[var(--surface-border)] p-3";

export function PaperQuestionRetry({mistake, onRated}: {mistake: Mistake; onRated: () => void}) {
  const owner = useAccountOwner();
  if (!owner) return <p className="mt-3 text-sm text-secondary">Checking which notebook to open…</p>;
  return <RetrySession key={owner+":"+mistake.id} owner={owner} mistake={mistake} onRated={onRated}/>;
}

function RetrySession({owner, mistake, onRated}: {owner: string; mistake: Mistake; onRated: () => void}) {
  const target = paperQuestionTarget(mistake);
  const retry = mistakeReviewHref(mistake.id);
  const entries = usePlannerEntries(owner);
  const pending = entries.find(entry => entry.sourceHref === retry && entry.status !== "done" && entry.status !== "skipped");
  const [answer, setAnswer] = useState("");
  const [onPaper, setOnPaper] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [savedOutcome, setSavedOutcome] = useState(false);
  const [status, setStatus] = useState("");
  const [paper, setPaper] = useState<{href: string; inline: boolean}>();
  const [loadingPaper, setLoadingPaper] = useState(false);
  const [initialPage, setInitialPage] = useState<number>();
  const [comparison, setComparison] = useState<ReturnType<typeof paperQuestionComparison>>();
  const canAccess = () => { const scope = getStudyAccountScope(); return scope === null || scope === owner; };

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const active = getStudyAccountScope();
      if (active !== null && active !== owner) return;
      try {
        const local = readRetryDraft(owner, mistake.id, window.localStorage);
        setAnswer(local.answer); setOnPaper(local.onPaper); setCompleted(local.completed); setSavedOutcome(local.rated === true);
      } catch { /* The browser may disable localStorage. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [owner, mistake.id]);

  if (!target || !retry) return null;

  function saveDraft(nextAnswer: string, written: boolean, done: boolean, rated = false) {
    if (!canAccess()) { setStatus("Switch back to the account that owns this retry."); return false; }
    try {
      if (writeRetryDraft(owner, mistake.id, {answer: nextAnswer, onPaper: written, completed: done, ...(done && rated && {rated: true})}, window.localStorage)) return true;
    } catch { /* Storage is disabled. */ }
    setStatus("This browser couldn’t save the retry. It will only stay open on this page.");
    return false;
  }

  function reveal(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!canAccess()) { setStatus("Switch back to the account that owns this retry."); return; }
    if (!answer.trim() && !onPaper) { setStatus("Write your answer or confirm that you worked it out on paper first."); return; }
    setStatus("");
    saveDraft(answer, onPaper, true, savedOutcome);
    setCompleted(true); setRevealed(true);
    const result = loadNotebook(owner);
    setComparison(result.ok ? paperQuestionComparison(result.state, mistake) : undefined);
  }
  function reset() {
    if (!canAccess()) { setStatus("Switch back to the account that owns this retry."); return; }
    setStatus("");
    saveDraft("", false, false);
    setAnswer(""); setOnPaper(false); setCompleted(false); setRevealed(false); setSavedOutcome(false); setComparison(undefined);
  }
  async function loadPaper() {
    if (!canAccess() || !target) return;
    setLoadingPaper(true); setStatus("");
    try {
      const response = await fetch("/api/papers/notebook-question?" + new URLSearchParams({source: target.source}));
      if (!response.ok) throw new Error();
      const result = await response.json();
      const href = officialPaperLink(result.href);
      if (!href) throw new Error();
      const local = loadNotebook(owner);
      setInitialPage(local.ok ? paperQuestionStartPage(local.state, mistake) : undefined);
      setPaper({href, inline: result.inline === true});
    } catch { setStatus("The question paper couldn’t open here. Use the clean paper view instead."); }
    finally { setLoadingPaper(false); }
  }
  function plan() {
    if (!canAccess() || !target || !retry || pending) return;
    const result = addStudyInboxTask(owner, {
      title: mistake.title.slice(0,100), subjectKey: target.course, duration: 10, sourceHref: retry,
    });
    setStatus(result.ok ? "Added to your Study Inbox. You can put it on the calendar from Plan." : result.message);
  }
  function rate(reviewed: boolean) {
    if (!canAccess() || !revealed || savedOutcome) return;
    if (!reviewStudyMistake(mistake.id, reviewed)) { setStatus("This browser couldn’t save your review."); return; }
    saveDraft(answer, onPaper, true, true);
    setSavedOutcome(true); onRated();
    setStatus(reviewed ? "Got it. Try again in three days." : "Saved for another try tomorrow.");
  }

  const previewHref = paper && retryPageHref(paper.href, initialPage);
  const label = /^q(?:uestion)?\.?\s*\d/iu.test(mistake.question) ? mistake.question.replace(/^q\.?\s*(?=\d)/iu,"Question ") : "Question " + mistake.question;
  return <div className="mt-3 space-y-3 border-t border-[var(--surface-border)] pt-3">
    <div className="flex flex-wrap gap-2">
      <button type="button" className={action} onClick={plan} disabled={Boolean(pending)}>{pending ? "Already on your plan" : "Add this retry to Plan"}</button>
      <Link href={pending ? "/hub?view=plan&day="+pending.date+"#plan-entry-"+pending.id : "/hub?view=plan"} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">Open Study Plan</Link>
    </div>
    <section aria-label="Question first" className={panel}>
      <h4 className="font-semibold">{label}</h4>
      <p className="text-sm text-secondary">Find this question in the original paper. Earlier working and corrections stay hidden until you’ve had a go.</p>
      <div className="flex flex-wrap gap-2">
        {!paper && <button type="button" disabled={loadingPaper} className={action} onClick={loadPaper}>{loadingPaper ? "Opening…" : "Show question paper"}</button>}
        {previewHref && <DocumentLink href={previewHref} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">Open question PDF</DocumentLink>}
        <a href={cleanRetryHref(mistake.href,mistake.question)} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">Open clean paper view</a>
      </div>
      {paper?.inline && previewHref && <div className="flex min-h-[60dvh] flex-col"><PaperPdfView url={previewHref} label="Question paper without answers"/></div>}
    </section>
    {!completed && <form className={panel} onSubmit={reveal}>
      <label className="block text-sm font-medium">Your new answer
        <textarea rows={4} maxLength={retryAnswerLimit} value={answer} className={field} onChange={event=>{
          const text = event.target.value; setAnswer(text); saveDraft(text, onPaper, false);
        }}/>
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={onPaper} onChange={event=>{
        const value = event.target.checked; setOnPaper(value); saveDraft(answer, value, false);
      }}/> I tried it on paper</label>
      <button className={action} disabled={!answer.trim() && !onPaper} type="submit">Finish retry and compare</button>
    </form>}
    {completed && !revealed && <div className="flex flex-wrap gap-2"><button className={action} type="button" onClick={()=>reveal()}>Review my last retry</button>
      <button className={action} type="button" onClick={reset}>Start a fresh retry</button></div>}
    {revealed && <section aria-label="Compare your answers" className={panel}>
      <h4 className="font-semibold">Compare your answers</h4>
      <div className="grid gap-3 md:grid-cols-2">
        <div className={panel}><h5 className="font-semibold">New attempt</h5>
          <p className="whitespace-pre-wrap break-words text-sm">{answer || "Worked out on paper."}</p></div>
        <div className={panel}><h5 className="font-semibold">Original attempt</h5>
          {comparison?.original ? <PaperResponse response={comparison.original} initialOpen/> : <p className="text-sm text-secondary">No earlier answer was linked to this question.</p>}</div>
      </div>
      {comparison?.correction && <><h5 className="font-semibold">Notebook correction</h5><p className="whitespace-pre-wrap break-words text-sm">{comparison.correction}</p></>}
      {comparison && <Link href={notebookHref(comparison.noteId)} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">Open the original notebook page</Link>}
      {mistake.notes && (owner === "visitor" || getStudyAccountScope() === owner) && <><h5 className="font-semibold">Previous Mistake Bank note</h5><p className="whitespace-pre-wrap break-words text-sm">{mistake.notes}</p></>}
      <Link href={target.source} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">Find the mark scheme in Past Papers</Link>
      {!savedOutcome && <div className="flex flex-wrap gap-2"><button type="button" className={action} onClick={()=>rate(false)}>Not yet</button>
        <button type="button" className={action} onClick={()=>rate(true)}>Got it</button></div>}
      <button type="button" className={action} onClick={reset}>Start a fresh retry</button>
    </section>}
    <p role="status" className="text-sm text-secondary">{status}</p>
  </div>;
}
