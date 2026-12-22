"use client";

import Link from "next/link";
import { FinishedPaperBankLinks } from "./FinishedPaperBankLinks";
import { notebookCaptureHref } from "@/lib/notebookContext";
import { useState, type FormEvent } from "react";
import { PaperReviewActions, PaperReviewDialog, type PaperReviewAction } from "./PaperReviewDialog";
import type { MistakeSource } from "./MistakeBank";
import { notifyChecklistChanged, storePaperScoreLabel, type SavedPaperScore } from "@/lib/paperChecklist";
import { recordPaperScore, type PaperMode } from "@/lib/paperScoreHistory";
import { pastPaperKey, type PastPaper } from "@/lib/pastPapers";

export function FinishedPaperReview({ archive, paper, scheme, source, onScoreSaved, mode = "timed", attemptId }: {
  archive: string; paper?: PastPaper; scheme?: { url?: string; label?: string }; source: () => MistakeSource; mode?: PaperMode; attemptId?: string; onScoreSaved?: (key: string, value: string) => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [review, setReview] = useState<{ source: MistakeSource; score?: SavedPaperScore; open: boolean; action?: PaperReviewAction }>();
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!paper) return;
    const raw = value.trim();
    const mark = Number(raw);
    if (!raw || !Number.isFinite(mark) || mark < 0 || (paper.maxMarks !== undefined && mark > paper.maxMarks)) {
      setError("Enter a mark within this paper’s mark range.");
      return;
    }
    const key = pastPaperKey(paper);
    try {
      recordPaperScore(localStorage, archive, key, raw, mode, attemptId ?? crypto.randomUUID());
      storePaperScoreLabel(archive, paper, true);
      notifyChecklistChanged();
    } catch {
      setError("This browser couldn’t save your score. You can still open the mark scheme.");
      return;
    }
    onScoreSaved?.(key, raw);
    setError("");
    setReview({ source: source(), score: { key, label: paper.title, value: raw, max: paper.maxMarks, mode }, open: true });
  }
  return <div className="space-y-3">
    {paper?.questionPaper && <FinishedPaperBankLinks key={archive+paper.questionPaper} archive={archive} source={paper.questionPaper}/> }
    <PaperReviewActions scheme={scheme} choose={paper ? action=>setReview({source:source(),open:true,action}) : undefined} />
    {paper && <Link prefetch={false} className="hub-link min-h-11" href={notebookCaptureHref("/"+archive+"/past-papers?"+new URLSearchParams({focusPaper:pastPaperKey(paper)}), [paper.title,paper.session,paper.code].filter(Boolean).join(" · "))}>Take a note on this paper</Link>}
    {paper ? <>
      <form onSubmit={save} className="flex flex-wrap items-end gap-2">
        <label className="text-sm">Your marked score
          <input type="number" min={0} max={paper.maxMarks} required step="any" value={value} onChange={e => setValue(e.target.value)} className="mt-1 block w-28 rounded-md border border-[var(--surface-border)] bg-primary px-2 py-2 text-base" />
        </label>
        {paper.maxMarks !== undefined && <span className="pb-2 text-sm text-secondary">/ {paper.maxMarks}</span>}
        <button className="hub-primary" type="submit">Save score and review</button>
      </form>
      {review?.score && !review.open && <button type="button" className="hub-link" onClick={() => setReview({ ...review, open: true })}>Review my score</button>}
    </> : <button className="hub-primary" type="button" onClick={() => setReview({ source: source(), open: true })}>Save one question to retry</button>}
    {error && <p role="alert" className="text-sm text-secondary">{error}</p>}
    {review?.open && <PaperReviewDialog source={review.source} scheme={scheme} scoreSaved={Boolean(review.score)} scoreContext={review.score ? { archive, score: review.score } : undefined} initialAction={paper ? review.action : "retry"} close={() => setReview({ ...review, open: false })} />}
  </div>;
}
