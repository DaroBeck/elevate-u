"use client";
import { recordReadinessTimedStart,recordReadinessTimedFinish,ownsReadinessTimedStart } from "@/lib/examReadiness";

import { legacyFsmqPdfPath } from "@/lib/legacyFsmqPdf";

import { legacyPaperAnswers, readPrivatePaperAnswers, writePrivatePaperAnswers } from "@/lib/privatePaperAnswers";
import { PaperWorkingSheets } from "./PaperWorkingSheets";
import { freshPaperAttemptKey, paperWorkingKey, readPaperWorking, workingFits, type PaperWorking } from "@/lib/paperWorking";
import { SavePaperToNotebook } from "./SavePaperToNotebook";
import { notebookPaperSource } from "@/lib/notebookPaperCapture";
import { cleanPaperHref } from "@/lib/cleanRetry";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { paperDocuments, paperReportLabel } from "@/lib/resourceInbox";
import { ReportResource } from "@/components/subjects/ReportResource";
import { FinishedPaperReview } from "@/components/study/FinishedPaperReview";
import { PaperMistakeDialog } from "@/components/study/PaperMistakeDialog";
import { PaperQuestionTracker } from "./PaperQuestionTracker";
import type { MistakeSource } from "@/components/study/MistakeBank";
import { saveHubActivity } from "@/components/hub/hubActivityStorage";
import { dismissPlannedFinish, finishPlannedStudy, markFinishedBlockDone, type PlannedResult } from "@/components/hub/plannedStudyStorage";
import { plannedRunPlanHref, type PlannedRun } from "@/lib/plannedStudy";
import { examActiveSeconds } from "@/lib/hubActivity";

import { ArrowDown, ArrowLeftRight, ArrowUpRight, BookOpen, Columns2, Download, FileText, NotebookPen, PanelLeft, Pause, Play, Square, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { paperTimerSeconds, secondsRemaining } from "@/lib/paperPractice";
import { pastPaperKey, type PastPaper } from "@/lib/pastPapers";
import { officialPaperLink, type StudySubject } from "@/lib/studyWorkspace";
import { examDeskHref } from "@/lib/examDesk";
import { notifyChecklistChanged, paperAttemptKey, storeAutomaticCompletions } from "@/lib/paperChecklist";
import { PaperDocumentPane, type PaperDocument } from "./PaperDocumentPane";

import { isPaperMode, paperModes, type PaperMode } from "@/lib/paperScoreHistory";
import { isSpoilerDocument } from "@/lib/paperPractice";
import { PracticeClock } from "./PracticeClock";
import { ExtraTimePicker } from "./ExtraTimePicker";
import { isPlayableAudio, paperAudio } from "@/lib/paperAudio";

type DocumentLayout = { order: string[]; split: boolean; swapped: boolean };
const defaultLayout: DocumentLayout = {order: [], split: false, swapped: false};
function loadLayout(key: string): DocumentLayout {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved && Array.isArray(saved.order)) return {
      order: saved.order.slice(0, 40).filter((url: unknown): url is string => typeof url === "string"),
      split: saved.split === true, swapped: saved.swapped === true,
    };
  } catch { /* Browsers may disable storage. */ }
  return defaultLayout;
}

type Attempt = { endsAt: number | null; finishedAt: number | null; answers: string; extraPercent?: number; totalSeconds?: number; pausedMs?: number; mode?: PaperMode; startedAt?: number; noSpoilers?: boolean };
const empty: Attempt = { endsAt: null, finishedAt: null, answers: "" };

function loadAttempt(key: string, store?: Storage): Attempt {
  try {
    const saved = JSON.parse((store??localStorage).getItem(key) ?? "null");
    if (saved && typeof saved.answers === "string" &&
        (saved.endsAt === null || Number.isFinite(saved.endsAt)) &&
        (saved.finishedAt === null || Number.isFinite(saved.finishedAt))) {
      return {
        endsAt: saved.endsAt, finishedAt: saved.finishedAt, answers: saved.answers,
        mode: isPaperMode(saved.mode) ? saved.mode : undefined,
        noSpoilers: typeof saved.noSpoilers === "boolean" ? saved.noSpoilers : undefined,
        startedAt: Number.isFinite(saved.startedAt) && saved.startedAt > 0 ? saved.startedAt : undefined,
        extraPercent: Number.isFinite(saved.extraPercent) && saved.extraPercent >= 0 && saved.extraPercent <= 200 ? saved.extraPercent : undefined,
        totalSeconds: Number.isFinite(saved.totalSeconds) && saved.totalSeconds > 0 && saved.totalSeconds <= 108000 ? saved.totalSeconds : undefined,
        pausedMs: Number.isFinite(saved.pausedMs) && saved.pausedMs >= 0 && saved.pausedMs <= 108000000 ? saved.pausedMs : undefined,
      };
    }
  } catch {
    // Storage may be unavailable, or the saved attempt may be damaged.
  }
  return empty;
}

const card = "rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]";
const secondaryButton = "min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent/60";
const resourceClass = "flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-primary px-3 py-2 text-sm font-medium hover:border-accent/60 hover:text-accent";
const selectClass = "min-h-11 w-full min-w-0 rounded-lg border border-[var(--surface-border)] bg-primary px-2.5 text-base text-foreground";

function publicDoc(label: string, value: string, outboundOnly = false): PaperDocument | undefined {
  const local = legacyFsmqPdfPath(value);
  if (local) return { label, url: local, inline: !outboundOnly };
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return;
    // Only frame official public PDFs. Never pass catalogue URLs through a proxy.
    return { label, url: url.href, inline: !outboundOnly && Boolean(officialPaperLink(url.href)) && /\.pdf$/i.test(url.pathname) };
  } catch { /* An invalid or non-public document link is not embeddable. */ }
}

function ResourceLink({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <DocumentLink href={url} className={resourceClass}>
      <FileText className="size-4 shrink-0 text-accent" aria-hidden="true" />{children}
      <ArrowUpRight className="ml-auto size-4 shrink-0 text-secondary" aria-hidden="true" />
    </DocumentLink>
  );
}

export function TimedPaperSession({
  paper, storageKey, subject, examDeskEnabled, onClose, onRemember, onScoreSaved, noSpoilers = false, freshRetry = false, retryQuestion, notebookScope="visitor", planned,
}: {
  paper: PastPaper;
  storageKey: string;
  onScoreSaved?: (key: string, value: string) => void;
  subject?: StudySubject;
  examDeskEnabled?: boolean;
  noSpoilers?: boolean;
  freshRetry?: boolean;
  retryQuestion?: string;
  notebookScope?: string;
  planned?: {run:PlannedRun;owner:string};
  onClose: () => void;
  onRemember?: (started: boolean) => void;
}) {
  const [level, subjectSlug, board] = storageKey.split("/");
  const activitySubjectName = subject ? [subject.name, subject.level, subject.board].filter(Boolean).join(" · ") : "";
  const activitySubjectKey = subject?.path;
  const deskLink = examDeskEnabled ? examDeskHref(storageKey, paper.questionPaper) : undefined;
  const paperKey = pastPaperKey(paper);
  const standardKey = paperAttemptKey(storageKey, paperKey);
  // A planned session must not overwrite a regular paper attempt or its notes.
  const key = planned ? "elevateu:planned-paper:v1:" + planned.owner + ":" + planned.run.id : standardKey;
  const titleId = useId();
  const notesId = useId();
  const timerId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const retryKey=freshPaperAttemptKey(notebookScope,standardKey);
  const workingKey=paperWorkingKey(notebookScope,freshRetry ? retryKey : key);
  const [reloadRetry]=useState(()=>freshRetry && typeof window!=="undefined" &&
    window.history.state?.elevateFreshPaper===retryKey &&
    (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming|undefined)?.type==="reload");
  const retryInitialized=useRef(reloadRetry);
  function retainRetryForReload() {
    if(!freshRetry||retryInitialized.current)return;
    sessionStorage.removeItem(retryKey);
    sessionStorage.removeItem(workingKey);
    window.history.replaceState({...window.history.state,elevateFreshPaper:retryKey},"");
    retryInitialized.current=true;
  }
  const [attempt, setAttempt] = useState(()=>{
    if(freshRetry)return reloadRetry ? loadAttempt(retryKey,sessionStorage) : empty;
    const loaded=loadAttempt(key);
    try {
      const owned=readPrivatePaperAnswers(localStorage,notebookScope,key);
      return {...loaded,answers:owned??(planned?.owner===notebookScope?loaded.answers:"")};
    }catch{return {...loaded,answers:""};}
  });
  // Existing ordinary drafts had no account owner. A visitor can still read and
  // download them, but Notebook capture requires owned text or a fresh edit.
  const [ownsAnswers,setOwnsAnswers]=useState(()=>{
    if(freshRetry||planned?.owner===notebookScope)return true;
    try{return readPrivatePaperAnswers(localStorage,notebookScope,key)!==undefined;}catch{return false;}
  });
  const captureAnswers=ownsAnswers?attempt.answers:"";
  const [legacyGuestAnswers,setLegacyGuestAnswers]=useState(()=>!freshRetry&&!planned&&notebookScope==="visitor"&&typeof window!=="undefined" ? legacyPaperAnswers(localStorage,key) : "");
  const [working,setWorking]=useState<PaperWorking[]>(()=>{
    try {
      if(freshRetry&&!reloadRetry)return [];
      return readPaperWorking((freshRetry?sessionStorage:localStorage).getItem(workingKey));
    }catch{return [];}
  });
  const [workingStatus,setWorkingStatus]=useState("");
  function setWorkingSheets(next:PaperWorking[]){
    if (complete) return false;
    if(!workingFits(next)){setWorkingStatus("This attempt’s drawing limit is reached. Your previous work is unchanged; erase some marks before adding more.");return false;}
    try {
      retainRetryForReload();
      (freshRetry?sessionStorage:localStorage).setItem(workingKey,JSON.stringify(next));
      setWorking(next);
      setWorkingStatus("Working saved in this browser.");
      return true;
    }catch{setWorkingStatus("This browser couldn’t save this change. Your previous working is unchanged.");return false;}
  }
  const [now, setNow] = useState(Date.now);
  const [mode, setMode] = useState<PaperMode>("timed");
  const [sessionNoSpoilers, setSessionNoSpoilers] = useState(freshRetry || (attempt.noSpoilers ?? noSpoilers));
  const activeMode = planned ? "timed" : attempt.mode ?? (attempt.endsAt !== null ? "timed" : mode);
  const started = attempt.endsAt !== null || attempt.startedAt !== undefined;
  const [storageFailed, setStorageFailed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(() => planned ? String(planned.run.block.duration) : "");
  const [planResult, setPlanResult] = useState<PlannedResult>();
  const [planDecision,setPlanDecision] = useState("");
  const [extraPercent, setExtraPercent] = useState<number | null>(0);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [mistake, setMistake] = useState<MistakeSource>();
  const [savedMistake, setSavedMistake] = useState(false);
  const layoutKey = standardKey + ":layout";
  const [layout, setLayout] = useState(() => loadLayout(layoutKey));
  const hasPublishedTime = paperTimerSeconds(paper.durationMinutes, "", 0) > 0;
  const duration = extraPercent === null ? 0 : paperTimerSeconds(paper.durationMinutes, planned && hasPublishedTime ? "" : customMinutes, extraPercent);
  const remaining = attempt.endsAt === null ? duration : attempt.pausedMs === undefined ?
    secondsRemaining(attempt.endsAt, attempt.finishedAt ?? now) : Math.ceil(attempt.pausedMs / 1000);
  const expired = attempt.endsAt !== null && remaining === 0 && attempt.finishedAt === null;
  const complete = attempt.finishedAt !== null || expired;
  const paused = attempt.endsAt !== null && !complete && attempt.pausedMs !== undefined;
  const running = attempt.endsAt !== null && !complete && !paused;
  const total = attempt.endsAt === null ? duration : attempt.totalSeconds ?? Math.max(remaining, paperTimerSeconds(paper.durationMinutes, "", attempt.extraPercent ?? 0));
  const clockState = complete ? "finished" : paused ? "paused" : running ? "running" : "ready";
  const question = paper.questionPaper && publicDoc(paper.assessmentType === "free-response" ? "Free-response questions" : "Question paper", paper.questionPaper, paper.questionPaperOutboundOnly);
  const allDocuments = new Map<string, PaperDocument>();
  if (question) allDocuments.set(question.url, question);
  const recordings = paperAudio(paper.extras);
  for (const extra of paper.extras ?? []) {
    if (isPlayableAudio(extra.url)) continue;     // played in the side panel, not opened as a document
    if (!complete && (sessionNoSpoilers || !started || activeMode !== "open-book") && isSpoilerDocument(extra.label)) continue;
    const doc = publicDoc(extra.label, extra.url);
    if (doc && !allDocuments.has(doc.url)) allDocuments.set(doc.url, doc);
  }
  const documents = [...new Set([...layout.order, ...allDocuments.keys()])].flatMap((url) => {
    const doc = allDocuments.get(url);
    return doc ? [doc] : [];
  });
  const supporting = question ? documents.filter((doc) => doc.url !== question.url) : [];
  const splitActive = layout.split && Boolean(question) && supporting.length > 0;
  const markScheme = paper.markScheme && publicDoc(paper.markSchemeLabel ?? (paper.assessmentType === "free-response" ? "Scoring guidelines" : "Mark scheme"), paper.markScheme);
  const examinerReport = paper.examinerReport && publicDoc("Examiner’s report", paper.examinerReport);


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

  const savePlanResult = useCallback((endedAt: number, seconds: number) => {
    if (!planned) return;
    const result = finishPlannedStudy(planned.owner, planned.run.id, {endedAt, seconds});
    if (result==="ready" || result==="done" || result==="log-only") {
      storeAutomaticCompletions(storageKey,{[paperKey]:endedAt});
      notifyChecklistChanged();
    }
    if (result!=="obsolete") setPlanResult(result);
  },[planned,storageKey,paperKey]);

  useEffect(() => {
    if (expired && attempt.endsAt !== null && attempt.totalSeconds) {
      if(attempt.mode==="timed")recordReadinessTimedFinish(localStorage,notebookScope,storageKey,paperKey,attempt.startedAt,attempt.endsAt);
      if (planned) {
        // Same browser-local transaction ID is reused if both a timeout and
        // a Finish click happen as the countdown reaches zero.
        const frame = requestAnimationFrame(()=>savePlanResult(attempt.endsAt!,attempt.totalSeconds!));
        return ()=>cancelAnimationFrame(frame);
      }
      if (freshRetry) storeAutomaticCompletions(storageKey, { [paperKey]: attempt.endsAt });
      if (ownsReadinessTimedStart(localStorage,notebookScope,storageKey,paperKey,attempt.startedAt)) saveHubActivity({ id: `paper:${storageKey}:${paperKey}:${attempt.endsAt}`.slice(0, 300),
        kind: "paper", endedAt: attempt.endsAt, seconds: attempt.totalSeconds, paperDetails: { subject: activitySubjectName, subjectKey: activitySubjectKey, activity: "Past paper" } }, notebookScope);
    }
  }, [expired, attempt.endsAt, attempt.totalSeconds, attempt.mode, attempt.startedAt, notebookScope, storageKey, paperKey, freshRetry, activitySubjectName, activitySubjectKey, planned, savePlanResult]);

  const commitPlannedFinish = useCallback((endedAt: number) => {
    if (!planned) return;
    if (attempt.endsAt !== null && attempt.totalSeconds) {
      const time = attempt.pausedMs === undefined ? Math.min(attempt.endsAt, endedAt) : endedAt;
      const left = attempt.pausedMs !== undefined ? Math.ceil(attempt.pausedMs / 1000) : secondsRemaining(attempt.endsAt,time);
      savePlanResult(time,examActiveSeconds(attempt.totalSeconds,left));
    }
  },[attempt.endsAt,attempt.totalSeconds,attempt.pausedMs,planned,savePlanResult]);

  useEffect(()=>{
    // Recovery after interruption between persisting a finished attempt and
    // writing the receipt. Successful retries cannot double-count the session.
    if (!planned || attempt.finishedAt===null || planResult!==undefined || planDecision) return;
    const at=attempt.finishedAt;
    const frame=requestAnimationFrame(()=>commitPlannedFinish(at));
    return ()=>cancelAnimationFrame(frame);
  },[planned,attempt.finishedAt,planResult,planDecision,commitPlannedFinish]);

  function closePlannedPaper() {
    if(freshRetry) {
      try {
        sessionStorage.removeItem(retryKey);sessionStorage.removeItem(workingKey);
        window.history.replaceState({...window.history.state,elevateFreshPaper:null},"");
      }catch{ /* Private mode may prevent saving or clearing storage. */ }
    }
    if (planned && running) {
      const at = Date.now();
      const left = Math.max(0, (attempt.endsAt ?? at) - at);
      if (left) saveAttempt({...attempt,totalSeconds:total,pausedMs:left});
      else if (attempt.endsAt !== null) commitPlannedFinish(at);
    }
    onClose();
  }

  function saveAttempt(next: Attempt, answersEdited=false) {
    setAttempt(next);
    if(next===empty){setWorking([]);setWorkingStatus("");setOwnsAnswers(freshRetry||planned?.owner===notebookScope);if(notebookScope==="visitor")setLegacyGuestAnswers("");}
    try {
      if(next===empty)(freshRetry?sessionStorage:localStorage).removeItem(workingKey);
      if(!freshRetry && (answersEdited||next===empty)){
        writePrivatePaperAnswers(localStorage,notebookScope,key,next===empty?undefined:next.answers);
        if(answersEdited)setOwnsAnswers(true);
      }
      if (planned) {
        if (next === empty) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify({...next,answers:legacyPaperAnswers(localStorage,key)}));
      } else if (freshRetry) {
        // A reload can restore this tab’s clean run without overwriting the ordinary attempt.
        retainRetryForReload();
        if(next===empty)sessionStorage.removeItem(retryKey);
        else sessionStorage.setItem(retryKey,JSON.stringify(next));
        if (next.finishedAt !== null) storeAutomaticCompletions(storageKey, { [paperKey]: next.finishedAt });
      } else if (next === empty) {
        const finishedAt = attempt.finishedAt ?? (expired ? attempt.endsAt : null);
        if (finishedAt !== null) storeAutomaticCompletions(storageKey, { [paperKey]: finishedAt });
        const unclaimed=legacyPaperAnswers(localStorage,key);
        if(unclaimed && notebookScope!=="visitor")localStorage.setItem(key,JSON.stringify({...empty,answers:unclaimed}));
        else localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify({...next,answers:legacyPaperAnswers(localStorage,key)}));
      }
      if (!planned && next.finishedAt && !attempt.finishedAt && attempt.endsAt !== null && attempt.totalSeconds) {
        const endedAt = Math.min(next.finishedAt, attempt.pausedMs === undefined ? attempt.endsAt : next.finishedAt);
        const left = attempt.pausedMs !== undefined ? Math.ceil(attempt.pausedMs / 1000) : secondsRemaining(attempt.endsAt, endedAt);
        if (ownsReadinessTimedStart(localStorage,notebookScope,storageKey,paperKey,attempt.startedAt)) saveHubActivity({ id: `paper:${storageKey}:${paperKey}:${endedAt}`.slice(0, 300),
          kind: "paper", endedAt, seconds: examActiveSeconds(attempt.totalSeconds, left), paperDetails: { subject: activitySubjectName, subjectKey: activitySubjectKey, activity: "Past paper" } }, notebookScope);
      }
      if(next.finishedAt && next.mode==="timed")recordReadinessTimedFinish(localStorage,notebookScope,storageKey,paperKey,next.startedAt,next.finishedAt);
      if (next.finishedAt !== attempt.finishedAt || next.endsAt !== attempt.endsAt || next.pausedMs !== attempt.pausedMs) notifyChecklistChanged();
      onRemember?.((next.endsAt !== null || next.startedAt !== undefined) && next.finishedAt === null);
    } catch {
      setStorageFailed(true);
    } finally {
      if (planned && next.finishedAt && !attempt.finishedAt) commitPlannedFinish(next.finishedAt);
    }
  }

  function start() {
    const time = Date.now();
    if (activeMode === "timed" && (!duration || extraPercent === null)) return;
    setNow(time);
    if (activeMode !== "timed") {
      saveAttempt({ ...attempt, mode: activeMode, noSpoilers: sessionNoSpoilers, startedAt: time, endsAt: null, finishedAt: null });
      return;
    }
    recordReadinessTimedStart(localStorage,notebookScope,storageKey,paperKey,time);
    saveAttempt({ ...attempt, mode: "timed", noSpoilers: sessionNoSpoilers, startedAt: time, extraPercent: extraPercent ?? 0, totalSeconds: duration, endsAt: time + duration * 1000, finishedAt: null, pausedMs: undefined });
  }

  function pauseOrResume() {
    const time = Date.now();
    if (attempt.endsAt === null || complete) return;
    setNow(time);
    if (paused && attempt.pausedMs !== undefined) {
      saveAttempt({ ...attempt, totalSeconds: total, endsAt: time + attempt.pausedMs, pausedMs: undefined });
    } else {
      const left = Math.max(0, attempt.endsAt - time);
      if (left) saveAttempt({ ...attempt, totalSeconds: total, pausedMs: left });
    }
  }

  function saveLayout(next: DocumentLayout) {
    setLayout(next);
    try { localStorage.setItem(layoutKey, JSON.stringify(next)); } catch { /* Optional preference. */ }
  }

  function reorder(from: string, to: string) {
    const order = documents.map(doc => doc.url);
    const source = order.indexOf(from), destination = order.indexOf(to);
    if (source < 0 || destination < 0 || source === destination) return;
    order.splice(source, 1);
    order.splice(destination, 0, from);
    saveLayout({ ...layout, order });
  }

  const panes = splitActive && question ? [
    { label: "Main document", docs: [question] },
    { label: "Supporting documents", docs: supporting },
  ] : [{ label: "Main document", docs: documents }];
  if (panes.length === 2 && layout.swapped) panes.reverse();

  function download(answers=attempt.answers) {
    const blob = new Blob(
      [`${paper.title}\n${paper.session} · ${paper.code ?? paper.group}\n\n${answers}`],
      { type: "text/plain;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `elevateu-${paper.year}-${(paper.code ?? paper.group).replace(/[^a-z0-9]+/gi, "-")}-answers.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function reviewSource(): MistakeSource {
    const url = new URL(window.location.href);
    url.searchParams.delete("attempt");
    return {
      title: [paper.title, paper.session, paper.code].filter(Boolean).join(" · "),
      subject: subject ? [subject.level, subject.name, subject.board].filter(Boolean).join(" · ") : "",
      href: cleanPaperHref(subject?.path ?? storageKey,paperKey) ?? url.pathname + url.search,
      paperUrl: paper.questionPaper,
    };
  }

  const trackerSource = subject ? reviewSourceFor(subject.path) : undefined;
  const trackerPaper = { title: [paper.title, paper.session, paper.code].filter(Boolean).join(" · "), subject: trackerSource?.subject ?? "", href: trackerSource?.href, paperUrl: paper.questionPaper };

  function reviewSourceFor(path: string) {
    return {
      subject: subject ? [subject.level, subject.name, subject.board].filter(Boolean).join(" · ") : "",
      href: cleanPaperHref(path, paperKey),
    };
  }

  function openMistake() {
    setSavedMistake(false);
    setMistake(reviewSource());
  }

  return (
    <>
    <dialog ref={dialog} aria-labelledby={titleId} onClose={event => { if (event.target === event.currentTarget) closePlannedPaper(); }}
      className="m-auto h-[96dvh] max-h-none w-[min(98vw,100rem)] max-w-none overflow-y-auto rounded-2xl border border-[var(--surface-border)] bg-primary p-0 text-foreground shadow-2xl backdrop:bg-black/70 lg:overflow-hidden">
      <div className="flex min-h-full flex-col lg:h-full">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--surface-border)] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-accent">{subject ? [subject.level, subject.board, subject.name].filter(Boolean).join(" · ") : "Timed practice"}</p>
            <h2 id={titleId} className="mt-1 break-words text-lg font-bold sm:text-xl">{paper.title}</h2>
            <p className="mt-1 text-xs text-secondary">{[paper.session, paper.code].filter(Boolean).join(" · ")}</p>
            {planned && <p className="mt-1 text-xs font-semibold text-accent">From your plan: {planned.run.block.title}</p>}
            {retryQuestion && <p className="mt-1 text-sm font-semibold">Retry question {retryQuestion}</p>}
          </div>
          <button type="button" aria-label="Close timed practice" className="grid size-11 shrink-0 place-items-center rounded-lg border border-[var(--surface-border)] text-secondary hover:text-foreground" onClick={() => dialog.current?.close()}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="flex min-h-0 min-w-0 flex-col gap-2.5">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-xs font-semibold text-secondary">Exam documents</p>
              <div className="flex flex-wrap items-center gap-2">
                <a href={"#" + timerId} onClick={(event) => { event.preventDefault(); document.getElementById(timerId)?.focus(); }} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-accent/40 px-3 text-xs font-semibold text-accent lg:hidden">
                  Timer <ArrowDown className="size-3.5" aria-hidden="true" />
                </a>
                {splitActive && <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--surface-border)] px-2.5 text-xs font-semibold text-accent hover:bg-accent/10"
                  onClick={() => saveLayout({ ...layout, swapped: !layout.swapped })}>
                  <ArrowLeftRight className="size-4" aria-hidden="true" /> Swap panes
                </button>}
                {supporting.length > 0 && (
                  <button type="button" aria-pressed={splitActive} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--surface-border)] px-2.5 text-xs font-semibold text-accent hover:bg-accent/10"
                    onClick={() => saveLayout({ ...layout, split: !splitActive })}>
                    {splitActive ? <PanelLeft className="size-4" aria-hidden="true" /> : <Columns2 className="size-4" aria-hidden="true" />}
                    {splitActive ? "Single view" : "Split view"}
                  </button>
                )}
              </div>
            </div>
            {documents.length > 0 && (
              <div className={`grid min-h-0 flex-1 gap-2.5 ${splitActive ? "xl:grid-cols-2 lg:grid-rows-2 xl:grid-rows-1" : ""}`}>
                {panes.map(pane => <PaperDocumentPane key={pane.label} label={pane.label} documents={pane.docs} onReorder={reorder} />)}
              </div>
            )}
          </div>

          <aside aria-label="Timer and paper resources" className="min-w-0 space-y-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
            {recordings.length > 0 && <section aria-label="Listening audio" className={card + " space-y-3 p-4"}>
              <p className="text-xs font-semibold text-secondary">Listening audio</p>
              {recordings.map(track => <div key={track.url} className="space-y-1">
                {recordings.length > 1 && <p className="text-xs text-secondary">{track.label}</p>}
                <audio controls preload="metadata" src={track.url} className="w-full" aria-label={track.label} />
              </div>)}
            </section>}
            <section id={timerId} tabIndex={-1} aria-label="Practice timer" className={card + " space-y-3 p-4 focus-visible:outline-accent"}>
              {freshRetry && !started && <p className="text-xs text-secondary">Fresh retry. Your previous work stays saved. This timer and draft are separate from your original attempt.</p>}
              {planned && !started && <p className="text-xs text-secondary">Timed practice from your plan.</p>}
              {!planned && !started && <label className="grid gap-1 text-xs text-secondary">Practice mode
                <select className={selectClass} value={activeMode} onChange={e => { if (isPaperMode(e.target.value)) setMode(e.target.value); }}>
                  {Object.entries(paperModes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>}
              <label className="inline-flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={sessionNoSpoilers} className="size-4 accent-accent" onChange={e => {
                  setSessionNoSpoilers(e.target.checked);
                  if (started) saveAttempt({ ...attempt, noSpoilers: e.target.checked });
                }} /> No spoilers
              </label>
              {activeMode === "timed" ? <PracticeClock remaining={remaining} total={total} state={clockState}
                detail={[hasPublishedTime ? `${paper.durationMinutes} min standard` : "Custom base time", paper.maxMarks ? `${paper.maxMarks} marks` : ""].filter(Boolean).join(" · ")} />
                : <p className="text-sm font-semibold">{paperModes[activeMode]} · {complete ? "Finished" : started ? "In progress" : "No countdown"}</p>}
              {!started ? (
                <>
                  {activeMode === "timed" && !hasPublishedTime && (
                    <label className="grid gap-1 text-xs text-secondary">
                      Standard time (minutes)
                      <input type="number" min={1} max={600} step={1} inputMode="numeric" value={customMinutes}
                        onChange={(event) => setCustomMinutes(event.target.value)} className={selectClass} />
                      <span>{planned?"No timer length is listed. Your planned duration is prefilled; check it against the paper’s front cover.":"Check the time on the paper’s front cover."}</span>
                    </label>
                  )}
                  {activeMode === "timed" && <ExtraTimePicker initial={extraPercent ?? 0} value={extraPercent} onChange={setExtraPercent} />}
                  <button type="button" disabled={activeMode === "timed" && !duration} className="min-h-11 w-full rounded-lg bg-accent px-4 py-2 text-sm font-bold text-primary disabled:opacity-50" onClick={start}>{activeMode === "timed" ? "Start timer" : "Start practice"}</button>
                </>
              ) : (
                <>
                  {Boolean(attempt.extraPercent) && <p className="text-xs font-medium text-accent">+{attempt.extraPercent}% extra time applied</p>}
                  <p className="text-xs leading-relaxed text-secondary" role="status">
                    {expired ? (freshRetry ? "Time is up. Your answers are available below." : "Time is up. Your saved answers are available below.") :
                      complete ? "Attempt finished. Download or mark your answers below." : paused ? (freshRetry ? "Paused in this retry. Resume when you’re ready." : "Pause is saved. Pick up here whenever you’re ready.") :
                      activeMode === "timed" ? (planned ? "Closing this practice session pauses the timer." : freshRetry ? "Refreshing this tab keeps this practice timer. A new retry starts fresh." : "The clock keeps running if you close without pausing.") : "No countdown is running. Finish when you’re ready."}
                  </p>
                  {!complete ? (
                    <div className="flex flex-wrap gap-2">
                      {activeMode === "timed" && <button type="button" className={secondaryButton + " inline-flex min-w-28 flex-1 items-center justify-center gap-1.5 bg-accent/12 text-accent"} onClick={pauseOrResume}>
                        {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}{paused ? "Resume" : "Pause"}
                      </button>}
                      <button type="button" className={secondaryButton + " inline-flex min-w-28 flex-1 items-center justify-center gap-1.5"} onClick={() => setConfirmFinish(true)}>
                        <Square className="size-3.5" aria-hidden="true" /> Finish
                      </button>
                    </div>
                  ) : planned ? (
                    <div className="flex flex-wrap gap-2 py-1 text-xs text-secondary" role="status">
                      {planDecision || (planResult==="ready" ? "Study time saved. You can mark the plan block done or leave it planned." :
                       planResult==="done" ? "Study saved. Your plan block is Done." :
                       planResult==="log-only" ? "Study time saved. Your plan block was removed or skipped." :
                       planResult==="storage" ? "Couldn’t finish saving to this browser." : "Planned paper finished.")}
                      {planResult==="storage" && <button type="button" className={secondaryButton} onClick={()=>commitPlannedFinish(attempt.finishedAt??attempt.endsAt??Date.now())}>Save again</button>}
                      {planResult==="ready" && <>
                        <button type="button" className={secondaryButton} onClick={()=>{
                          const result=markFinishedBlockDone(planned.owner,planned.run.id);
                          if(result==="done" || result==="log-only") {setPlanDecision("");setPlanResult(result);}
                          else setPlanDecision(result==="storage" ? "Couldn’t update the plan yet. Try again." : "This plan choice is no longer available.");
                        }}>Mark block done</button>
                        <button type="button" className={secondaryButton} onClick={()=>{
                          if(dismissPlannedFinish(planned.owner,planned.run.id)) {setPlanDecision("Study time saved. The block stays on your plan.");setPlanResult(undefined);}
                          else setPlanDecision("Couldn’t save that choice yet. Try again.");
                        }}>Leave planned</button>
                      </>}
                      <Link href={plannedRunPlanHref(planned.run)} className={secondaryButton+" inline-flex items-center"}>Back to plan</Link>
                      <Link href="/hub?view=progress" className={secondaryButton+" inline-flex items-center"}>View Progress</Link>
                    </div>
                  ) : (
                    <button type="button" className={secondaryButton + " w-full"} onClick={() => setConfirmReset(true)}>New attempt</button>
                  )}
                </>
              )}
              {confirmFinish && !complete && (
                <div className="flex flex-wrap gap-2 text-sm" role="alert">
                  <p className="basis-full">Finish now and unlock the marking resources?</p>
                  <button type="button" className={secondaryButton + " text-accent"}
                    onClick={() => { saveAttempt({ ...attempt, finishedAt: Date.now() }); setConfirmFinish(false); }}>Finish attempt</button>
                  <button type="button" className={secondaryButton + " text-secondary"} onClick={() => setConfirmFinish(false)}>Keep working</button>
                </div>
              )}
              {confirmReset && (
                <div className="flex flex-wrap gap-2 text-sm" role="alert">
                  <p className="basis-full">Clear the saved answers, working sheets and timer for this paper?</p>
                  <button type="button" className={secondaryButton + " text-accent"} onClick={() => { saveAttempt(empty); setConfirmReset(false); }}>Clear and start over</button>
                  <button type="button" className={secondaryButton + " text-secondary"} onClick={() => setConfirmReset(false)}>Cancel</button>
                </div>
              )}
            </section>

            {subject && <PaperQuestionTracker id={standardKey} paper={trackerPaper} />}

            <div className="grid gap-2">
              {!subject && !complete && <button type="button" onClick={openMistake} className={resourceClass + " text-left"}>
                <NotebookPen className="size-4 shrink-0 text-accent" aria-hidden="true" />Add to Mistake Bank
              </button>}
              {savedMistake && <p className="px-1 text-xs font-medium text-accent" role="status">Saved to Mistake Bank.</p>}
              {deskLink && !sessionNoSpoilers && <Link href={deskLink} className={resourceClass + " border-accent/45 text-accent"} onClick={() => dialog.current?.close()}><BookOpen className="size-4" aria-hidden="true" />Open Interactive Exam Desk</Link>}
              {complete ? <section className={card + " grid gap-2 p-3"} aria-label="After the paper">
                <h3 className="text-sm font-semibold">What next?</h3>
                {(captureAnswers.trim() || working.some(sheet=>sheet.marks.length)) && <SavePaperToNotebook scope={notebookScope} className={resourceClass} label={working.some(sheet=>sheet.marks.length) ? "Save answers and working to My Notebook" : "Save answers to My Notebook"} capture={()=>{
                  const title=[paper.title,paper.session,paper.code].filter(Boolean).join(" · ");
                  return {title,source:notebookPaperSource(storageKey,paperKey,title),responses:[{label:"My answers",answer:captureAnswers,marks:[]},...working.filter(sheet=>sheet.marks.length).map(({label,marks,page})=>({label,marks,page,answer:""}))]};
                }}/>}
                <FinishedPaperReview archive={storageKey} paper={paper} scheme={markScheme || undefined} source={reviewSource} mode={activeMode} attemptId={`session:${attempt.startedAt ?? attempt.endsAt ?? attempt.finishedAt}`} onScoreSaved={onScoreSaved} />
                {examinerReport && <ResourceLink url={examinerReport.url}>{examinerReport.label}</ResourceLink>}
              </section> : (markScheme || examinerReport) && (started && activeMode === "open-book" && !sessionNoSpoilers
                ? <section className={card + " grid gap-2 p-3"} aria-label="Open-book marking resources">
                    {markScheme && <ResourceLink url={markScheme.url}>{markScheme.label}</ResourceLink>}
                    {examinerReport && <ResourceLink url={examinerReport.url}>{examinerReport.label}</ResourceLink>}
                  </section>
                : <div className={card + " p-3"}><p className="text-xs leading-relaxed text-secondary">Finish to reveal marking resources.</p></div>)}
              {subject && <ReportResource target={{ level:paper.qualificationLevel??level, subject: subjectSlug, board, section: "past-papers", paperKey }}
                initialItem={paperReportLabel(paper)} documents={paperDocuments(paper, !complete && (sessionNoSpoilers || !started || activeMode !== "open-book"))} />}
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
                readOnly={complete} onChange={(event) => saveAttempt({ ...attempt, answers: event.target.value },true)}
                placeholder="1(a) …" className="mt-3 w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2.5 text-base leading-relaxed outline-none focus:border-accent" />
              <p className="mt-2 text-xs text-secondary">{storageFailed ? "This browser couldn’t save your answers. Download a copy before closing." : "Saved in this browser only. Answers aren’t marked automatically."}</p>
              {legacyGuestAnswers && <details className="mt-3 rounded border border-[var(--surface-border)] p-2 text-sm">
                <summary className="cursor-pointer font-semibold">Earlier answers on this browser</summary>
                <p className="mt-2 text-xs text-secondary">These older answers are not linked to any account and aren’t added to My Notebook.</p>
                <pre className="mt-2 whitespace-pre-wrap break-words text-xs">{legacyGuestAnswers}</pre>
                <button type="button" onClick={()=>download(legacyGuestAnswers)} className="min-h-11 text-accent">Download earlier answers</button>
              </details>}
              <button type="button" onClick={()=>download()} disabled={!attempt.answers.trim()} className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent disabled:text-secondary/60"><Download className="size-4" aria-hidden="true" />Download answers</button>
            </details>
            <PaperWorkingSheets sheets={working} onChange={setWorkingSheets} locked={complete} status={workingStatus}/>
          </aside>
        </div>
      </div>
    </dialog>
    {mistake && <PaperMistakeDialog source={mistake} close={() => setMistake(undefined)} onSaved={() => setSavedMistake(true)} />}
    </>
  );
}
