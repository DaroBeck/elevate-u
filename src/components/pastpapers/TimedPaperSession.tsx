"use client";

import { ArrowUpRight, Clock3, Download, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { formatClock, secondsRemaining } from "@/lib/paperPractice";
import { pastPaperKey, type PastPaper } from "@/lib/pastPapers";

type Attempt = { endsAt: number | null; finishedAt: number | null; answers: string };
const empty: Attempt = { endsAt: null, finishedAt: null, answers: "" };

function loadAttempt(key: string): Attempt {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved && typeof saved.answers === "string" &&
        (saved.endsAt === null || Number.isFinite(saved.endsAt)) &&
        (saved.finishedAt === null || Number.isFinite(saved.finishedAt))) {
      return saved;
    }
  } catch {
    // Storage may be unavailable, or the saved attempt may be damaged.
  }
  return empty;
}

const linkClass = "inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-accent hover:border-accent";

export function TimedPaperSession({
  paper, storageKey, onClose, onRemember,
}: {
  paper: PastPaper;
  storageKey: string;
  onClose: () => void;
  onRemember?: (started: boolean) => void;
}) {
  const key = `elevateu:paper-attempt:${storageKey}:${pastPaperKey(paper)}`;
  const titleId = useId();
  const notesId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [attempt, setAttempt] = useState(() => loadAttempt(key));
  const [now, setNow] = useState(Date.now);
  const [storageFailed, setStorageFailed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("");
  const chosen = Number(customMinutes);
  const minutes = paper.durationMinutes ?? (Number.isInteger(chosen) && chosen >= 1 && chosen <= 600 ? chosen : 0);
  const duration = minutes * 60;
  const remaining = attempt.endsAt === null ? duration :
    secondsRemaining(attempt.endsAt, attempt.finishedAt ?? now);
  const expired = attempt.endsAt !== null && remaining === 0 && attempt.finishedAt === null;
  const complete = attempt.finishedAt !== null || expired;
  const running = attempt.endsAt !== null && !complete;

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    if (!running) return;
    // An absolute deadline keeps time through backgrounding, refresh and reopen.
    const update = () => setNow(Date.now());
    const interval = window.setInterval(update, 250);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [running]);

  function saveAttempt(next: Attempt) {
    setAttempt(next);
    try {
      if (next === empty) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(next));
      onRemember?.(next.endsAt !== null);
    } catch {
      setStorageFailed(true);
    }
  }

  function start() {
    if (!duration) return;
    const started = Date.now();
    setNow(started);
    saveAttempt({ ...attempt, endsAt: started + duration * 1000 });
  }

  function download() {
    const blob = new Blob(
      [`${paper.title}\n${paper.session} · ${paper.code ?? paper.group}\n\n${attempt.answers}`],
      { type: "text/plain;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `elevateu-${paper.year}-${(paper.code ?? paper.group).replace(/[^a-z0-9]+/gi, "-")}-answers.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <dialog ref={dialog} aria-labelledby={titleId} onClose={onClose}
      className="m-auto max-h-[90dvh] w-[min(94vw,48rem)] overflow-y-auto rounded-2xl border border-white/15 bg-primary p-0 text-foreground shadow-2xl backdrop:bg-black/70">
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">Timed practice</p>
            <h2 id={titleId} className="mt-1 text-xl font-bold">{paper.title}</h2>
            <p className="mt-1 text-sm text-secondary">{paper.session}{paper.durationMinutes ? ` · ${paper.durationMinutes} minutes` : " · Custom timer"}{paper.maxMarks ? ` · ${paper.maxMarks} marks` : ""}</p>
          </div>
          <button type="button" aria-label="Close timed practice" className="rounded-lg p-2 text-secondary hover:text-foreground" onClick={() => dialog.current?.close()}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-3xl tabular-nums" role="timer" aria-label="Time remaining">
              <Clock3 className="size-6 text-accent" aria-hidden="true" />{formatClock(remaining)}
            </div>
            <p className="mt-1 text-xs text-secondary" role="status">
              {expired ? "Time is up. Your answers are saved if browser storage is available." :
                complete ? "Attempt finished. You can download or mark your answers." :
                running ? "Timer running, even if you close this panel." : "Ready when you are."}
            </p>
          </div>
          {attempt.endsAt === null ? (
            <div className="flex flex-wrap items-end gap-2">
              {!paper.durationMinutes && (
                <label className="grid gap-1 text-xs text-secondary">
                  Timer length (minutes)
                  <input type="number" min={1} max={600} step={1} inputMode="numeric" value={customMinutes}
                    onChange={(event) => setCustomMinutes(event.target.value)}
                    className="h-9 w-32 rounded-md border border-white/20 bg-primary px-2 text-sm text-foreground" />
                </label>
              )}
              <button type="button" disabled={!duration} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-primary disabled:opacity-50" onClick={start}>Start timer</button>
            </div>
          ) : running ? (
            <button type="button" className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold hover:border-accent" onClick={() => saveAttempt({ ...attempt, finishedAt: Date.now() })}>Finish attempt</button>
          ) : (
            <button type="button" className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold hover:border-accent" onClick={() => setConfirmReset(true)}>New attempt</button>
          )}
        </div>
        {confirmReset && (
          <div className="flex flex-wrap items-center gap-3 text-sm" role="alert">
            Start over and clear the saved answers for this paper?
            <button type="button" className="font-semibold text-accent underline" onClick={() => { saveAttempt(empty); setConfirmReset(false); }}>Clear and start over</button>
            <button type="button" className="text-secondary underline" onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {paper.questionPaper && <a className={linkClass} href={paper.questionPaper} target="_blank" rel="noopener noreferrer">{paper.assessmentType === "free-response" ? "Open free-response questions" : "Open question paper"} <ArrowUpRight className="size-4" aria-hidden="true" /></a>}
          {paper.extras?.map((extra) => <a className={linkClass} key={extra.label + extra.url} href={extra.url} target="_blank" rel="noopener noreferrer">{extra.label} <ArrowUpRight className="size-4" aria-hidden="true" /></a>)}
          {complete && paper.markScheme && <a className={linkClass} href={paper.markScheme} target="_blank" rel="noopener noreferrer">{paper.markSchemeLabel ?? (paper.assessmentType === "free-response" ? "Scoring guidelines" : "Mark scheme")} <ArrowUpRight className="size-4" aria-hidden="true" /></a>}
          {complete && paper.examinerReport && <a className={linkClass} href={paper.examinerReport} target="_blank" rel="noopener noreferrer">Examiner&apos;s report <ArrowUpRight className="size-4" aria-hidden="true" /></a>}
        </div>
        <p className="text-sm text-secondary">The official PDF opens in another tab. Use it alongside this answer space, or work on paper. Number your answers as you go.</p>
        <div>
          <label htmlFor={notesId} className="mb-2 block text-sm font-semibold">Your answers</label>
          <textarea id={notesId} rows={8} spellCheck={false} value={attempt.answers}
            readOnly={complete}
            onChange={(event) => saveAttempt({ ...attempt, answers: event.target.value })}
            placeholder="1(a) …"
            className="w-full rounded-xl border border-white/15 bg-white/5 p-3 text-base leading-relaxed text-foreground outline-none focus:border-accent" />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-secondary">{storageFailed ? "This browser couldn’t save your answers. Download a copy before closing." : "Answers stay in this browser. They aren’t submitted or marked automatically."}</p>
            <button type="button" onClick={download} disabled={!attempt.answers.trim()} className="inline-flex items-center gap-1.5 text-sm text-accent disabled:text-secondary/60"><Download className="size-4" aria-hidden="true" />Download answers</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
