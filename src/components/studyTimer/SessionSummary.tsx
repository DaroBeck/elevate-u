"use client";

import Link from "next/link";
import { CheckCircle2, Target, X, NotebookPen } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import {useOwnedHubActivity} from "@/components/hub/hubActivityStorage";
import { useQuestionScores } from "@/components/topical/questionScores";
import { formatDuration, subjectColour } from "@/lib/studyTimer";
import {PlantReceiptCard} from "./FocusPlant";
import { showSummary, useSummary } from "./studyTimerStore";

/** What you got done, shown when you press stop. */
export function SessionSummary() {
  const summary = useSummary();
  const scores = useQuestionScores();
  const logged=useOwnedHubActivity();
  const done = useRef<HTMLButtonElement>(null);
  const close = () => showSummary(undefined);

  const marks = useMemo(() => {
    if (!summary) return { awarded: 0, max: 0 };
    const list = Object.values(scores).filter(s => (s.at ?? 0) >= summary.startedAt && (s.at ?? 0) <= summary.endedAt + 1000);
    return { awarded: list.reduce((n, s) => n + s.awarded, 0), max: list.reduce((n, s) => n + s.max, 0) };
  }, [scores, summary]);

  useEffect(() => {
    if (!summary) return;
    done.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") showSummary(undefined); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [summary]);

  if (!summary) return null;
  const course = summary.subject.key.startsWith("/") ? summary.subject.key : undefined;
  const pct = marks.max ? Math.round(marks.awarded / marks.max * 100) : 0;
  const tip = !summary.seconds || summary.seconds < 30 ? "Under 30 seconds, so this one wasn’t added to your study time."
    : summary.questions === 0 ? "Mark a few questions next time and we’ll show where the marks went."
    : pct >= 80 ? "Strong session. Try a harder topic next." : "Retry the questions you dropped marks on while they’re fresh.";

  return <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-3 backdrop-blur-sm sm:items-center" onClick={close}>
    <div role="dialog" aria-modal="true" aria-labelledby="session-summary-title" onClick={e => e.stopPropagation()}
      className="w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--surface-border)] bg-primary-light text-foreground shadow-2xl">
      <div className="relative px-6 pb-5 pt-7 text-center" style={{ background: `linear-gradient(160deg, ${subjectColour(summary.subject.key)}33, transparent 70%)` }}>
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 grid size-8 place-items-center rounded-full hover:bg-[var(--surface-strong)]"><X className="size-4" aria-hidden="true" /></button>
        <CheckCircle2 className="mx-auto size-10 text-[#2bb673]" aria-hidden="true" />
        <h2 id="session-summary-title" className="mt-2 text-3xl font-extrabold tabular-nums">{summary.seconds < 60 ? `${summary.seconds}s` : formatDuration(summary.seconds)} studied</h2>
        <p className="mt-1 text-sm text-secondary">{summary.subject.name}{summary.subject.detail ? ` · ${summary.subject.detail}` : ""}</p>{summary.activity&&<p className="mt-1 text-sm font-semibold break-words">{summary.activity}</p>}
      </div>
      <dl className="grid grid-cols-2 border-y border-[var(--surface-border)] text-center">
        <div className="border-r border-[var(--surface-border)] p-4"><dd className="text-2xl font-extrabold tabular-nums">{summary.questions}</dd><dt className="text-xs text-secondary">question{summary.questions === 1 ? "" : "s"} done</dt></div>
        <div className="p-4"><dd className="text-2xl font-extrabold tabular-nums">{marks.max ? `${marks.awarded}/${marks.max}` : "–"}</dd><dt className="text-xs text-secondary">{marks.max ? `marks · ${pct}%` : "marks"}</dt></div>
      </dl>
      <div className="space-y-3 p-5">
        {summary.planting&&<PlantReceiptCard species={summary.planting.species} grown={summary.planting.result==="grown"} saved={logged.some(row=>row.id===summary.id&&row.details?.planting?.result==="grown")} onOpen={close}/>}
        <p className="text-sm text-secondary">{tip}</p>
        {course && <Link href={`${course}/question-bank`} onClick={close} className="flex items-center gap-3 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 hover:border-[var(--surface-border-strong)]">
          <span className="grid size-9 place-items-center rounded-xl bg-[var(--surface-strong)]"><Target className="size-4 text-accent" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-xs text-secondary">Work on next</span><strong className="block truncate text-sm">{summary.subject.name} questions</strong></span>
          <span className="rounded-full bg-[var(--site-action)] px-3 py-1 text-xs font-semibold text-white">Practise</span>
        </Link>}
        {logged.some(row=>row.id===summary.id)&&<Link href={"/hub?view=journal&session="+encodeURIComponent(summary.id)} onClick={close} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] p-2 font-semibold text-sm"><NotebookPen size={17}/>Reflect in study journal</Link>}
        <button ref={done} type="button" onClick={close} className="min-h-11 w-full rounded-full border border-[var(--surface-border-strong)] font-semibold hover:bg-[var(--surface)]">Done</button>
      </div>
    </div>
  </div>;
}
