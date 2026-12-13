"use client";

import { ArrowDown, ArrowUpRight, BookOpen, Clock3, Columns2, Download, FileText, PanelLeft, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { extraTimeOptions, formatClock, paperTimerSeconds, secondsRemaining } from "@/lib/paperPractice";
import { pastPaperKey, type PastPaper } from "@/lib/pastPapers";
import { officialPaperLink, type StudySubject } from "@/lib/studyWorkspace";
import { examDeskHref } from "@/lib/examDesk";
import { PaperDocumentPane, type PaperDocument } from "./PaperDocumentPane";

type Attempt = { endsAt: number | null; finishedAt: number | null; answers: string; extraPercent?: number };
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

const card = "rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]";
const secondaryButton = "min-h-10 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent/60";
const resourceClass = "flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-primary px-3 py-2 text-sm font-medium hover:border-accent/60 hover:text-accent";
const selectClass = "min-h-10 w-full rounded-lg border border-[var(--surface-border)] bg-primary px-2.5 text-sm text-foreground";

function publicDoc(label: string, value: string): PaperDocument | undefined {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return;
    // Only frame official public PDFs. Never pass catalogue URLs through a proxy.
    return { label, url: url.href, inline: Boolean(officialPaperLink(url.href)) && /\.pdf$/i.test(url.pathname) };
  } catch { /* An invalid or non-public document link is not embeddable. */ }
}

function ResourceLink({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={resourceClass}>
      <FileText className="size-4 shrink-0 text-accent" aria-hidden="true" />{children}
      <ArrowUpRight className="ml-auto size-4 shrink-0 text-secondary" aria-hidden="true" />
    </a>
  );
}

export function TimedPaperSession({
  paper, storageKey, subject, examDeskEnabled, onClose, onRemember,
}: {
  paper: PastPaper;
  storageKey: string;
  subject?: StudySubject;
  examDeskEnabled?: boolean;
  onClose: () => void;
  onRemember?: (started: boolean) => void;
}) {
  const deskLink = examDeskEnabled ? examDeskHref(storageKey, paper.questionPaper) : undefined;
  const key = `elevateu:paper-attempt:${storageKey}:${pastPaperKey(paper)}`;
  const titleId = useId();
  const notesId = useId();
  const timerId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [attempt, setAttempt] = useState(() => loadAttempt(key));
  const [now, setNow] = useState(Date.now);
  const [storageFailed, setStorageFailed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("");
  const [extraPercent, setExtraPercent] = useState(0);
  const [split, setSplit] = useState(false);
  const hasPublishedTime = paperTimerSeconds(paper.durationMinutes, "", 0) > 0;
  const duration = paperTimerSeconds(paper.durationMinutes, customMinutes, extraPercent);
  const question = paper.questionPaper && publicDoc(paper.assessmentType === "free-response" ? "Free-response questions" : "Question paper", paper.questionPaper);
  const allDocuments = new Map<string, PaperDocument>();
  if (question) allDocuments.set(question.url, question);
  for (const extra of paper.extras ?? []) {
    const doc = publicDoc(extra.label, extra.url);
    if (doc && !allDocuments.has(doc.url)) allDocuments.set(doc.url, doc);
  }
  const documents = [...allDocuments.values()];
  const supporting = question ? documents.filter((doc) => doc.url !== question.url) : [];
  const splitActive = split && Boolean(question) && supporting.length > 0;
  const markScheme = paper.markScheme && publicDoc(paper.markSchemeLabel ?? (paper.assessmentType === "free-response" ? "Scoring guidelines" : "Mark scheme"), paper.markScheme);
  const examinerReport = paper.examinerReport && publicDoc("Examiner’s report", paper.examinerReport);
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
    saveAttempt({ ...attempt, extraPercent, endsAt: started + duration * 1000 });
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
      className="m-auto h-[96dvh] max-h-none w-[min(98vw,100rem)] max-w-none overflow-y-auto rounded-2xl border border-[var(--surface-border)] bg-primary p-0 text-foreground shadow-2xl backdrop:bg-black/70 lg:overflow-hidden">
      <div className="flex min-h-full flex-col lg:h-full">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--surface-border)] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-accent">{subject ? [subject.level, subject.board, subject.name].filter(Boolean).join(" · ") : "Timed practice"}</p>
            <h2 id={titleId} className="mt-1 text-lg font-bold sm:text-xl">{paper.title}</h2>
            <p className="mt-1 text-xs text-secondary">{[paper.session, paper.code].filter(Boolean).join(" · ")}</p>
          </div>
          <button type="button" aria-label="Close timed practice" className="grid size-10 shrink-0 place-items-center rounded-lg border border-[var(--surface-border)] text-secondary hover:text-foreground" onClick={() => dialog.current?.close()}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="flex min-h-0 min-w-0 flex-col gap-2.5">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-xs font-semibold text-secondary">Exam documents</p>
              <div className="flex flex-wrap items-center gap-2">
                <a href={"#" + timerId} onClick={(event) => { event.preventDefault(); document.getElementById(timerId)?.focus(); }} className="inline-flex items-center gap-1 text-xs font-semibold text-accent lg:hidden">
                  Timer <ArrowDown className="size-3.5" aria-hidden="true" />
                </a>
                {supporting.length > 0 && (
                  <button type="button" aria-pressed={splitActive} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--surface-border)] px-2.5 text-xs font-semibold text-accent hover:bg-accent/10"
                    onClick={() => setSplit(!splitActive)}>
                    {splitActive ? <PanelLeft className="size-4" aria-hidden="true" /> : <Columns2 className="size-4" aria-hidden="true" />}
                    {splitActive ? "Single view" : "Split view"}
                  </button>
                )}
              </div>
            </div>
            {documents.length > 0 && (
              <div className={`grid min-h-0 flex-1 gap-2.5 ${splitActive ? "xl:grid-cols-2 lg:grid-rows-2 xl:grid-rows-1" : ""}`}>
                <PaperDocumentPane label="Main document" documents={splitActive && question ? [question] : documents} />
                {splitActive && <PaperDocumentPane label="Supporting documents" documents={supporting} />}
              </div>
            )}
          </div>

          <aside aria-label="Timer and paper resources" className="min-w-0 space-y-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
            <section id={timerId} tabIndex={-1} aria-label="Practice timer" className={card + " space-y-3 p-4 focus-visible:outline-accent"}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-secondary">
                <span className="inline-flex items-center gap-1.5"><Clock3 className="size-4 text-accent" aria-hidden="true" />{hasPublishedTime ? `${paper.durationMinutes} min standard` : "Custom timer"}</span>
                {paper.maxMarks && <span>{paper.maxMarks} marks</span>}
              </div>
              <div className="rounded-lg border border-[var(--surface-border)] bg-primary px-2 py-3 text-center font-mono text-3xl font-semibold tabular-nums" role="timer" aria-label="Time remaining">
                {duration || attempt.endsAt !== null ? formatClock(remaining) : "–:–:–"}
              </div>
              {attempt.endsAt === null ? (
                <>
                  {!hasPublishedTime && (
                    <label className="grid gap-1 text-xs text-secondary">
                      Standard time (minutes)
                      <input type="number" min={1} max={600} step={1} inputMode="numeric" value={customMinutes}
                        onChange={(event) => setCustomMinutes(event.target.value)} className={selectClass} />
                      <span>Check the time on the paper’s front cover.</span>
                    </label>
                  )}
                  <label className="grid gap-1 text-xs text-secondary">
                    Extra time
                    <select value={extraPercent} onChange={(event) => setExtraPercent(Number(event.target.value))} className={selectClass}>
                      {extraTimeOptions.map((percent) => <option key={percent} value={percent}>{percent ? `+${percent}%` : "No extra time"}</option>)}
                    </select>
                  </label>
                  <button type="button" disabled={!duration} className="min-h-11 w-full rounded-lg bg-accent px-4 py-2 text-sm font-bold text-primary disabled:opacity-50" onClick={start}>Start timer</button>
                </>
              ) : (
                <>
                  {Boolean(attempt.extraPercent) && <p className="text-xs font-medium text-accent">+{attempt.extraPercent}% extra time applied</p>}
                  <p className="text-xs leading-relaxed text-secondary" role="status">
                    {expired ? "Time is up. Your saved answers are available below." :
                      complete ? "Attempt finished. Download or mark your answers below." : "The timer keeps running if you close this view."}
                  </p>
                  {running ? (
                    <button type="button" className={secondaryButton + " w-full"} onClick={() => saveAttempt({ ...attempt, finishedAt: Date.now() })}>Finish attempt</button>
                  ) : (
                    <button type="button" className={secondaryButton + " w-full"} onClick={() => setConfirmReset(true)}>New attempt</button>
                  )}
                </>
              )}
              {confirmReset && (
                <div className="space-y-2 text-sm" role="alert">
                  <p>Clear the saved answers and timer for this paper?</p>
                  <button type="button" className="mr-3 font-semibold text-accent underline" onClick={() => { saveAttempt(empty); setConfirmReset(false); }}>Clear and start over</button>
                  <button type="button" className="text-secondary underline" onClick={() => setConfirmReset(false)}>Cancel</button>
                </div>
              )}
            </section>

            <div className="grid gap-2">
              {deskLink && <Link href={deskLink} className={resourceClass + " border-accent/45 text-accent"} onClick={() => dialog.current?.close()}><BookOpen className="size-4" aria-hidden="true" />Open Interactive Exam Desk</Link>}
              {markScheme && <ResourceLink url={markScheme.url}>{markScheme.label}</ResourceLink>}
              {examinerReport && <ResourceLink url={examinerReport.url}>{examinerReport.label}</ResourceLink>}
              {question && <ResourceLink url={question.url}>{question.inline ? "View PDF in browser" : "Open question paper in browser"}</ResourceLink>}
              {subject && (
                <Link href={subject.path} className={resourceClass} onClick={() => dialog.current?.close()}>
                  <BookOpen className="size-4 shrink-0 text-accent" aria-hidden="true" />{subject.name} resources
                  <ArrowUpRight className="ml-auto size-4 shrink-0 text-secondary" aria-hidden="true" />
                </Link>
              )}
            </div>

            <details className={card + " p-4"}>
              <summary className="cursor-pointer text-sm font-semibold">Your answers <span className="ml-1 text-xs font-normal text-secondary">Optional</span></summary>
              <textarea id={notesId} aria-label="Your answers" rows={7} spellCheck={false} value={attempt.answers}
                readOnly={complete} onChange={(event) => saveAttempt({ ...attempt, answers: event.target.value })}
                placeholder="1(a) …" className="mt-3 w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2.5 text-base leading-relaxed outline-none focus:border-accent" />
              <p className="mt-2 text-xs text-secondary">{storageFailed ? "This browser couldn’t save your answers. Download a copy before closing." : "Saved in this browser only. Answers aren’t marked automatically."}</p>
              <button type="button" onClick={download} disabled={!attempt.answers.trim()} className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-accent disabled:text-secondary/60"><Download className="size-4" aria-hidden="true" />Download answers</button>
            </details>
          </aside>
        </div>
      </div>
    </dialog>
  );
}
