"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, FileText, NotebookPen } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { MistakeSource } from "./MistakeBank";
import { addStudyMistake, findStudyMistake } from "./studyStorage";
import { mistakeReviewHref } from "@/lib/paperQuestionRetry";
import { dateKey } from "@/lib/studyPlanner";
import { paperRetryHref, paperReviewDocument, paperReviewRecommendation, parsePaperRetryDate } from "@/lib/paperReview";

import { nextVerifiedBoundary, paperBoundaryExplanation, paperBoundaryLabel, paperModeLabel } from "@/lib/paperScoreTrends";
import type { SavedPaperScore } from "@/lib/paperChecklist";

export type PaperReviewAction = "mistake" | "retry";
type Scheme = { url?: string; label?: string };
import { mistakeReasons } from "@/lib/mistakePatterns";
const reasons = [...mistakeReasons,"Other"] as const;
const actionClass = "flex min-h-11 w-full items-center gap-2 rounded-xl border border-[var(--surface-border)] bg-primary px-3 py-2 text-left text-sm font-semibold hover:border-accent/60 hover:text-accent";

export function PaperReviewActions({ scheme, choose }: { scheme?: Scheme; choose?: (action: PaperReviewAction) => void }) {
  const url = paperReviewDocument(scheme?.url);
  return <div className="grid gap-2">
    {url ? <DocumentLink className={actionClass} href={url}>
      <FileText className="size-4 shrink-0 text-accent" aria-hidden="true" />
      Open {scheme?.label ? scheme.label.toLowerCase() : "mark scheme"} <ArrowUpRight className="ml-auto size-4 shrink-0" aria-hidden="true" />
    </DocumentLink> : <p className="text-xs text-secondary">No mark scheme is linked for this paper yet.</p>}
    {choose && <>
      <button type="button" className={actionClass} onClick={() => choose("mistake")}><NotebookPen className="size-4 shrink-0 text-accent" aria-hidden="true" />Save a question I got wrong</button>
      <button type="button" className={actionClass} onClick={() => choose("retry")}><CalendarDays className="size-4 shrink-0 text-accent" aria-hidden="true" />Schedule a retry</button>
    </>}
  </div>;
}

export function PaperReviewDialog({ source, scheme, close, initialAction, scoreSaved, scoreContext }: {
  source: MistakeSource; scheme?: Scheme; close: () => void; initialAction?: PaperReviewAction; scoreSaved?: boolean; scoreContext?: { archive:string; score:SavedPaperScore };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const formHeading = useRef<HTMLHeadingElement>(null);
  const heading = useId();
  const [action, setAction] = useState<PaperReviewAction | undefined>(initialAction);
  const [wantDate, setWantDate] = useState(false);
  const [saved, setSaved] = useState<"mistake" | "retry">();
  const [savedQuestionLink, setSavedQuestionLink] = useState<string>();
  const [error, setError] = useState("");
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const scheduled = action === "retry" || wantDate;
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  useEffect(() => { if (action) formHeading.current?.focus(); }, [action]);
  const recorded = scoreContext?.score;
  const boundary = recorded?.mode === "timed" && scoreContext ? nextVerifiedBoundary(scoreContext.archive,recorded) : undefined;
  const nextStep = paperReviewRecommendation(scheme?.url);
  function recommend() { setError(""); setWantDate(nextStep.action === "mistake"); setAction(nextStep.action); }
  function choose(next: PaperReviewAction) { setError(""); setWantDate(false); setAction(next); }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || saved) return;
    const fields = new FormData(event.currentTarget);
    const question = String(fields.get("question") ?? "").trim();
    const note = String(fields.get("note") ?? "").trim();
    const reason = reasons.find(value => value === fields.get("reason"));
    const due = scheduled ? parsePaperRetryDate(String(fields.get("retry") ?? ""), new Date()) : undefined;
    if (action === "mistake" && !question) { setError("Enter the question number you want to save."); return; }
    if (scheduled && due === undefined) { setError("Choose today or a future retry date."); return; }
    const notes = [reason, note].filter(Boolean).join("\n") || (action === "retry" ? (question ? "Retry this question." : "Retry this paper.") : "");
    const item = { ...source, question, notes, paperRetry: scheduled };
    if (!addStudyMistake(item, due)) {
      setError("Couldn’t save this in your browser. Check browser storage or remove an old Mistake Bank entry.");
      return;
    }
    setError("");
    if (question) setSavedQuestionLink(mistakeReviewHref(findStudyMistake(item)?.id));
    setSaved(scheduled ? "retry" : "mistake");
  }
  const input = "mt-1 block w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3 py-2 text-base text-foreground sm:text-sm";
  return (
    <dialog ref={dialog} onClose={close} aria-labelledby={heading} className="m-auto max-h-[85dvh] w-[min(94vw,32rem)] overflow-y-auto rounded-2xl border border-[var(--surface-border)] bg-primary p-5 text-foreground backdrop:bg-black/60">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={heading} className="text-lg font-bold">{scoreSaved ? "Score saved. What next?" : "Review this paper"}</h2>
        <button type="button" className="min-h-11 px-2 text-sm" onClick={() => dialog.current?.close()}>{saved ? "Done" : "Close"}</button>
      </div>
      <p className="mb-4 break-words text-sm text-secondary">{source.title}</p>
      {scoreSaved && !saved && <div className="mb-4 space-y-2 rounded-xl border border-[var(--surface-border)] p-3 text-sm">
        {recorded && <p><strong>Your score:</strong> {recorded.value}{recorded.max !== undefined ? ` / ${recorded.max}` : ""} · {recorded.mode ? paperModeLabel(recorded.mode) : "Unlabelled attempt"}</p>}
        {boundary?.gap !== undefined ? <p>{boundary.gap} {boundary.gap === 1 ? "mark" : "marks"} to the next published {boundary.kind === "notional" ? "paper threshold" : "qualification threshold"} ({boundary.grade}).</p> :
          boundary ? <p>You’re at or above the highest published threshold on this mark scale.</p> :
          <p>No verified boundary is available for this exact paper, sitting and tier.</p>}
        {boundary && <p className="text-xs text-secondary"><strong>{paperBoundaryLabel(boundary.kind)}.</strong> {paperBoundaryExplanation(boundary.kind)}</p>}
        {boundary && <DocumentLink href={boundary.source} className="inline-flex min-h-10 items-center text-xs font-semibold text-accent">Exam board’s published thresholds <ArrowUpRight className="ml-1 size-3" aria-hidden="true" /></DocumentLink>}
      </div>}
      {saved ? <div role="status" className="space-y-2 text-sm">
        <p>{saved === "retry" ? "Retry scheduled. You’ll find it on Student Hub → Today." : "Question saved to your Mistake Bank."}</p>
        <Link href={savedQuestionLink ?? (saved === "retry" ? "/hub#paper-retries" : paperRetryHref())} className="inline-flex min-h-11 items-center font-semibold text-accent">
          {savedQuestionLink ? "Open this retry in Mistake Bank" : saved === "retry" ? "See my paper retries" : "Open Mistake Bank"}
        </Link>
      </div> : !action ? (scoreSaved ? <div className="space-y-3">
        <p className="text-sm"><strong>Next step:</strong> {nextStep.instruction}</p>
        <PaperReviewActions scheme={scheme} />
        <button className={actionClass} type="button" onClick={recommend}>
          <NotebookPen className="size-4 shrink-0 text-accent" aria-hidden="true" />
          {nextStep.action === "mistake" ? "Save one question and set a retry date" : "Schedule a retry"}
        </button>
      </div> : <PaperReviewActions scheme={scheme} choose={choose} />) : <form className="space-y-3" onSubmit={save}>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h3 ref={formHeading} tabIndex={-1} className="font-semibold">{action === "retry" ? "Schedule a retry" : "Save a question I got wrong"}</h3>
          {!initialAction && <button type="button" className="min-h-11 text-sm text-accent" onClick={() => { setAction(undefined); setError(""); }}>Back to choices</button>}
        </div>
        <label className="block text-sm font-medium">Question number{action === "retry" ? " (optional)" : ""}
          <input name="question" required={action === "mistake"} defaultValue={source.question} maxLength={40} placeholder="e.g. 3(b)" className={input} />
        </label>
        {action === "mistake" && <label className="block text-sm font-medium">What cost you marks? (optional)
          <select name="reason" defaultValue="" className={input}>
            <option value="">Choose a reason</option>
            {reasons.map(reason => <option key={reason}>{reason}</option>)}
          </select>
        </label>}
        <label className="block text-sm font-medium">Note to yourself (optional)
          <textarea name="note" maxLength={760} rows={2} placeholder="e.g. Practise explaining how enzymes work" className={input} />
        </label>
        {action === "mistake" && <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={wantDate} onChange={e => setWantDate(e.target.checked)} className="size-4 accent-accent" /> Also schedule a retry
        </label>}
        {scheduled && <label className="block text-sm font-medium">Retry on
          <input type="date" name="retry" required min={dateKey(today)} defaultValue={dateKey(tomorrow)} className={input} />
        </label>}
        {scheduled && <p className="text-xs text-secondary">Shows in your Hub on this browser. No notification is sent.</p>}
        <button type="submit" className="min-h-11 rounded-lg bg-accent/15 px-4 text-sm font-semibold text-accent">{action === "retry" ? "Save retry" : scheduled ? "Save question and retry" : "Save question"}</button>
        {!!error && <p role="alert" className="text-sm text-secondary">{error}</p>}
      </form>}
    </dialog>
  );
}
