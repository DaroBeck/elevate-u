"use client";

import { collectionStudyMode } from "@/lib/practiceCollections";
import { practiceKeyAction } from "@/lib/questionFocusMode";
import { questionBankCropUrl } from "@/lib/questionBankCropUrl";
import { describeBankCrop } from "@/lib/questionBankCropRecovery";

import { NotebookStudyCaptureButton } from "@/components/notebook/NotebookStudyCaptureButton";
import { QuestionWorkingTools } from "./QuestionWorkingTools";
import { MathText } from "@/components/shared/MathText";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { rememberExactStudy } from "@/components/study/ExactResume";
import { readTopicRecoveryIds } from "@/lib/questionBankRoutes";
import Link from "next/link";
import { Bookmark, ChevronDown, ChevronLeft, ChevronRight, Clock, Copy, ExternalLink, FileText, LockKeyhole, Play, RotateCcw, Shuffle } from "lucide-react";
import { useAccountOwner, useAccountStatus } from "@/components/auth/AccountStatus";
import { bankTaster, bankTasterQuestions } from "@/lib/resourceAccess";
import { useEffect, useMemo, useRef, useState } from "react";
import { BankMistakeActions } from "./BankMistakeActions";
import { useProtectedPapers } from "@/components/study/useProtectedPapers";
import { isProtectedQuestion } from "@/lib/protectedPapers";
import { pickFreshCalculation } from "@/lib/freshQuestionRetry";
import { markFreshQuestionViews, useFreshQuestionViews } from "./useFreshQuestionViews";
import { addStudyMistake } from "@/components/study/studyStorage";
import { groupBankQuestionRefs, questionPdfPage, type BankImage, type BankQuestionRef, type BankResultTag } from "@/lib/questionBankIndex";
import { updateSavedQuestionRefs, useSavedQuestionRefs } from "./savedQuestionRefs";
import { bankDifficultyLabels, checkBankChoices } from "@/lib/questionBankMarks";
import { checkpointQuestionFocus, beginQuestionFocus, setQuestionConfidence, lockQuestionConfidence, type QuestionConfidence, practiceElapsed, practiceModeLabel, practiceTotals, pausePractice, resumePractice, movePractice, submitPractice, readPracticeSessions, writePracticeSession, type PracticeSession } from "@/lib/questionPracticeSessions";
import { getPracticeResume, practiceResumeChanged, resumeAttemptId } from "@/lib/questionPracticeResume";
import { minutesForMarks } from "@/lib/questionBankPaper";
import { copyrightHolder } from "@/lib/paperPdf";
import { QuestionBankMarking } from "./QuestionBankMarking";
import { QuestionBankMarkingDesk } from "./QuestionBankMarkingDesk";
import { CropImage, PaperSheet, QUESTION_WIDTH } from "./PaperSheet";
import { hasQuestionViewport, useQuestionViewport } from "./useQuestionViewport";
import { MAX_ANSWER_TEXT, hasPaperWorking, objectiveBoxMode, getPaperAnswer, paperChoices, retryPaperAnswerSave, usePaperAnswers, writePaperAnswer } from "./paperAnswers";
import { QuestionBankCorrectionDesk } from "./QuestionBankCorrectionDesk";
import { PracticeSessionAnalysis, QuestionConfidencePicker } from "./PracticeSessionAnalysis";
import { RevisionComparison } from "./RevisionComparison";
import { CompletedPracticeExport } from "./CompletedPracticeExport";
import { PracticeQuestionNavigator } from "./PracticeQuestionNavigator";
import { PaperAnswerSaveStatus } from "./PaperAnswerSaveStatus";
import { useQuestionScores, recordCompletedQuestionSession } from "./questionScores";
import type { BankQuestionScore } from "@/lib/questionBankMarks";
import { ExaminerComments } from "./ExaminerComments";
import { RevisionShortcutButton } from "@/components/study/RevisionShortcuts";
import type { ShortcutFilters } from "@/lib/revisionShortcuts";
import { PracticeCollections } from "./PracticeCollections";
import { MakePaperDialog, type PaperFilterInfo } from "./MakePaperDialog";
import type { PaperTopic } from "@/lib/questionBankPaper";
import styles from "./QuestionBankFoundation.module.css";

const control = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";
const arrow = <ExternalLink aria-hidden="true" className="size-3.5" />;
const skills = { practical:"Practical", calculation:"Calculation", "data-interpretation":"Data and graphs", proof:"Proof", modelling:"Modelling", comprehension:"Comprehension" } as Record<string,string>;
const formats = { "multiple-choice":"Multiple choice", "short-answer":"Short answer", structured:"Structured question", "extended-response":"Extended response" } as Record<string,string>;
// About the pace of a real paper (OCR A level: 135 minutes for 100 marks).
const MINUTES_PER_MARK = 1.35;
const sizes = [8, 16, 24, 32];
const PAGE = 20;
// Pixel width of a full-width mark scheme crop at the renderer's zoom (landscape pages).
const SCHEME_WIDTH = 1550;
function sourceLabel(q: BankQuestionRef) {
  return [q.sitting,q.paperLabel ?? q.paperCode,q.tier && q.tier[0].toUpperCase() + q.tier.slice(1)].filter(Boolean).join(" · ");
}
const questionId = (id: string) => `question-${id}`;
const minutesFor = (rows: BankQuestionRef[]) => minutesForMarks(rows.reduce((t, q) => t + q.marks, 0), MINUTES_PER_MARK);
const difficultyBars: Record<string, number> = { "warm-up": 0, core: 1, stretch: 2, challenge: 3 };
const closeMenu = (el: HTMLElement) => el.closest("details")?.removeAttribute("open");

function Bars({ n }: { n: number }) {
  return <span className="inline-flex h-3 items-end gap-0.5 align-middle" aria-hidden="true">
    {[4, 7, 10, 13].map((h, i) => <span key={h} style={{ height: h }} className={`w-0.5 rounded-sm bg-current ${i <= n ? "" : "opacity-25"}`} />)}
  </span>;
}
// Only read in event handlers and timers.
const wallClock = () => Date.now();
const inForeground = () => document.visibilityState === "visible" && document.hasFocus();
const plural = (n: number, word: string) => `${n.toLocaleString("en-GB")} ${word}${n === 1 ? "" : "s"}`;

function downloadReferences(rows: BankQuestionRef[], reports: boolean) {
  const content = ["ElevateU practice set · official past-paper references", "",
    ...rows.flatMap(q => [
      `Q${q.ref} · ${q.sitting} · ${q.paperCode} · ${q.marks} marks · ${q.title}`,
      `Question: ${questionPdfPage(q.questionPdf,q.questionPage)}`,
      ...(q.contextPage > 0 && q.contextPage < q.questionPage ? [`Context: ${questionPdfPage(q.questionPdf,q.contextPage)}`] : []),
      `Mark scheme: ${questionPdfPage(q.schemePdf,q.schemePage)}`,
      ...(reports && q.examinerPdf ? [`Examiner’s report: ${q.examinerPdf}`] : []),
      "",
    ]),
  ].join("\n");
  const href = URL.createObjectURL(new Blob([content],{type:"text/plain;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = href;
  a.download = "elevateu-practice-references.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function shuffledIds(ids: string[], seed: number) {
  let next = seed;
  for (let i = ids.length - 1; i > 0; i--) {
    next = (Math.imul(1664525, next) + 1013904223) >>> 0;
    const j = Math.floor((next / 2 ** 32) * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

// The stem images a set of parts shares, then each part's own, without repeats.
function questionImages(parts: BankQuestionRef[]) {
  const seen = new Set<string>();
  const out: BankImage[] = [];
  for (const part of parts) for (const img of [...(part.images?.stem ?? []), ...(part.images?.question ?? [])]) {
    if (!seen.has(img[0])) { seen.add(img[0]); out.push(img); }
  }
  return out;
}

function schemeImages(parts: BankQuestionRef[]) {
  const seen = new Set<string>();
  return parts.flatMap(part => part.images?.scheme ?? []).filter(img => !seen.has(img[0]) && Boolean(seen.add(img[0])));
}

function Crops({ base, images, label, parts, full = QUESTION_WIDTH }: { base: string; images: BankImage[]; label: string; parts: BankQuestionRef[]; full?: number }) {
  return <div className={`${styles.sheet} space-y-1`}>
    {/* Plain images: crops are already sized WebP files served from storage. */}
    {/* Every crop is rendered at the same zoom, so its share of a full text width keeps all text the same size. */}
    {images.map(([key, w, h], i) => <CropImage key={key} src={questionBankCropUrl(base,key)} width={w} height={h}
      widthShare={Math.min(100, (w / full) * 100)} alt={i === 0 ? label : ""} recovery={describeBankCrop(parts,key,"scheme")} />)}
  </div>;
}

function FallbackWorking({ id, locked = false, deadline }: { id: string; locked?: boolean; deadline?: number }) {
  const owner = useAccountOwner();
  const stored = usePaperAnswers(id);
  return <label className="block text-sm font-medium">Your working
    <textarea className="mt-1 block w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2 text-base"
      rows={4} maxLength={MAX_ANSWER_TEXT} readOnly={locked} value={stored[id]?.text ?? ""}
      onChange={e => { if (!locked && (deadline === undefined || wallClock() < deadline)) writePaperAnswer(id, { text: e.target.value || undefined }, owner); }}
      placeholder="Optional. Compare it with the mark scheme when you’re ready." />
  </label>;
}

type Practice = PracticeSession;
type Scorecard = PracticeSession;

type Props = {
  matches: BankQuestionRef[];
  rows: BankQuestionRef[];
  whole: boolean;
  subjectPath: string;
  tags: Map<string, BankResultTag>;
  picked: ReadonlySet<string>;
  selectTag: (tag: BankResultTag) => void;
  subject?: string;
  /** The page's filters in words, for naming a paper made from them. */
  filterInfo?: PaperFilterInfo;
  /** The spec's topics, for building a paper from chosen topics. */
  paperTopics?: PaperTopic[];
  shortcutFilters?: ShortcutFilters;
};

export function QuestionBankResults(props: Props) {
  const owner = useAccountOwner();
  // React state and local storage must never cross an account boundary.
  return owner ? <OwnedQuestionBankResults key={owner} owner={owner} {...props} /> : <p role="status" className="mt-4 text-sm text-secondary">Loading your Question Bank workspace…</p>;
}

function OwnedQuestionBankResults({ matches, rows, whole, subjectPath, tags, picked, selectTag, subject = "Practice paper", filterInfo, paperTopics = [], shortcutFilters, owner }: Props & { owner: string }) {
  const protectedPapers = useProtectedPapers(owner);
  const [includeProtected,setIncludeProtected] = useState(false);
  const saved = useSavedQuestionRefs();
  const scores = useQuestionScores();
  const soloScores = useQuestionScores(false);
  const [progressFilter, setProgressFilter] = useState("all");
  const [focusedId, setFocusedId] = useState<string>();
  const [freshRetry, setFreshRetry] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [status, setStatus] = useState("");
  const [answerFor, setAnswerFor] = useState<string[]>([]);
  const [reportFor, setReportFor] = useState<string[]>([]);
  const [paperOpen, setPaperOpen] = useState(false);
  // The practice set's own paper, or (undefined) a paper from the filtered questions.
  const [paperSet, setPaperSet] = useState<BankQuestionRef[]>();
  const [showPreview, setShowPreview] = useState(true);
  const [includeReports, setIncludeReports] = useState(false);
  const [shuffled, setShuffled] = useState<string[]>([]);
  const [setIds, setSetIds] = useState<string[]>([]);
  const [setOpen, setSetOpen] = useState(false);
  const [practice, setPracticeState] = useState<Practice>();
  // The questions of a practice that just ended, for its scorecard.
  const [summary, setSummary] = useState<Scorecard>();
  const [retryScope, setRetryScope] = useState<string>();
  const [recoveryIds, setRecoveryIds] = useState<string[]>([]);
  const [sessions, setSessions] = useState<Practice[]>([]);
  const [reviewQuestion, setReviewQuestion] = useState<string>();
  const [extraTime, setExtraTime] = useState("0");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [legacyFound, setLegacyFound] = useState(false);
  const submitting = useRef<string | undefined>(undefined);
  const [size, setSize] = useState(16);
  const [limit, setLimit] = useState(PAGE);
  const [now, setNow] = useState(() => Date.now());
  const history = sessions.filter(session => session.submittedAt !== undefined).sort((a,b)=>(b.submittedAt ?? 0)-(a.submittedAt ?? 0));
  const unfinished = sessions.filter(session => session.submittedAt === undefined);
  const reviewing = !practice && summary && reviewQuestion && summary.ids.includes(reviewQuestion) ? summary : undefined;
  const examActive = practice?.mode === "exam";
  const visibleScores = practice ? (examActive ? {} : practice.marks) : reviewing ? reviewing.marks : freshRetry ? {} : soloScores;
  const answerScope = practice?.attemptId ?? reviewing?.attemptId ?? retryScope;
  // The one-second clock must not regroup or rescan the bank unless inputs changed.
  const rowsById = useMemo(() => new Map(rows.map(q => [q.id,q])), [rows]);
  const eligibleRows = useMemo(() => includeProtected ? rows : rows.filter(q=>!isProtectedQuestion(protectedPapers,q,subjectPath)), [includeProtected,rows,protectedPapers,subjectPath]);
  const eligibleIds = useMemo(() => new Set(eligibleRows.map(q=>q.id)), [eligibleRows]);
  const hiddenMockCount = rows.length-eligibleRows.length;
  const pictured = useMemo(() => rows.some(q => q.images), [rows]);
  const savedIds = useMemo(() => new Set(saved), [saved]);
  const savedHere = useMemo(() => rows.filter(q => savedIds.has(q.id)), [rows,savedIds]);
  const setRows = setIds.flatMap(id => eligibleIds.has(id) ? rowsById.get(id) ?? [] : []);
  const focused = focusedId ? rowsById.get(focusedId) : undefined;
  const allMatching = useMemo(() => (focused ? [focused] : matches).filter(q => {
    if (!eligibleIds.has(q.id)) return false;
    if (focused) return true;
    if (savedOnly && !savedIds.has(q.id)) return false;
    const s = scores[q.id];
    const marked = s?.max === q.marks;
    return progressFilter === "all" || (progressFilter === "unmarked" && !marked) ||
      (progressFilter === "marked" && marked) || (progressFilter === "retry" && marked && s.awarded < s.max);
  }), [focused,matches,eligibleIds,savedOnly,savedIds,scores,progressFilter]);
  // Visitors get a taster of each filtered list; a free account opens the whole bank.
  const accountStatus = useAccountStatus();
  const { shown: display, locked: lockedCount } = useMemo(() => {
    const result = bankTaster(allMatching, accountStatus);
    const order = new Map(shuffled.map((id,index) => [id,index]));
    if (order.size) result.shown.sort((a,b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
    return result;
  }, [allMatching,accountStatus,shuffled]);
  const groups = useMemo(() => groupBankQuestionRefs(display, whole), [display,whole]);
  const practising = practice ? rowsById.get(practice.ids[practice.at]) : undefined;
  const reviewRow = reviewing && reviewQuestion ? rowsById.get(reviewQuestion) : undefined;
  const cards = practice ? (practising ? [[practising]] : []) : reviewRow ? [[reviewRow]] : focused && eligibleIds.has(focused.id) ? [[focused]] : groups;
  const practiceScores = practice?.ids.flatMap(id => { const score = practice.marks[id]; return score && score.max === rowsById.get(id)?.marks ? [score] : []; }) ?? [];
  const viewportRoot = useRef<HTMLElement>(null);
  function revealViewportQuestion(id: string) {
    const index = cards.findIndex(parts => parts.some(part => part.id === id));
    if (index < 0) {
      if (practice || reviewing || focusedId === id || !rows.some(row => row.id === id)) return false;
      setFocusedId(id);
      return true;
    }
    if (index < limit) return false;
    setLimit(index + 1);
    return true;
  }
  const visibleLayout = cards.slice(0, limit).map(parts => parts.map(p => p.id).join(" ")).join("|");
  useQuestionViewport(viewportRoot, subjectPath + "|" + owner, visibleLayout + "/" + answerFor.join("|"), revealViewportQuestion);
  const activityOwner = owner;
  const recentViews = useFreshQuestionViews(viewportRoot, subjectPath, activityOwner, visibleLayout);
  const timedRows = display.slice(0, size);
  const left = practice?.deadline === undefined ? undefined : Math.max(0, practice.deadline - now);
  const examLocked = Boolean(examActive && left === 0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("item");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- query parameters are read after hydration
    if (id) setFocusedId(id);
    if (id && params.get("retry")==="1") { setFreshRetry(true); setRetryScope(`try-${crypto.randomUUID().slice(0, 12)}`); }
    // "?progress=retry": the Student Hub's link to the questions that dropped marks.
    const progress = params.get("progress");
    if (progress === "retry" || progress === "unmarked" || progress === "marked") setProgressFilter(progress);
    // "?saved=1": the Student Hub's link to the questions the student bookmarked.
    if (params.get("saved") === "1") setSavedOnly(true);
    function load() {
      try {
        const list = readPracticeSessions(localStorage, owner, subjectPath);
        setSessions(list);
        // Old sessions have no trustworthy owner. Leave them untouched, never show them to another sign-in.
        setLegacyFound(Boolean(localStorage.getItem(`eu-qbank-practice:${subjectPath}`) || localStorage.getItem(`eu-qbank-history:${subjectPath}`)));
      } catch { setStatus("This browser couldn’t load your saved sessions."); }
    }
    load();
    const changed = (event: StorageEvent) => { if (!event.key || event.key.includes(":practice-session:")) load(); };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, [owner, subjectPath]);

  useEffect(() => {
    if (focusedId && !hasQuestionViewport(subjectPath + "|" + owner, focusedId)) document.getElementById(questionId(focusedId))?.scrollIntoView({ block: "start" });
  }, [focusedId, subjectPath, owner]);

  useEffect(() => {
    if (reviewQuestion) document.getElementById(questionId(reviewQuestion))?.scrollIntoView({block:"start"});
  }, [reviewQuestion]);

  const focusedQuestion = focused?.id;
  const focusedLabel = focused ? `Q${focused.ref} · ${focused.sitting} · ${focused.paperCode}` : "";
  useEffect(() => {
    if (focusedQuestion && !freshRetry) rememberExactStudy("question",subjectPath+"/question-bank",focusedQuestion,focusedLabel,owner);
  }, [focusedQuestion, focusedLabel, freshRetry, subjectPath, owner]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read URL only in the browser
    setRecoveryIds(readTopicRecoveryIds(params, new Set(rows.map(q => q.id))));
  }, [rows]);

  const activeRef = useRef<Practice | undefined>(undefined);
  const openedResume = useRef<string | undefined>(undefined);
  // The ref is kept in event handlers, not during render: rapid MCQ edits and navigation save the same attempt.
  function persist(session: Practice) {
    let ok = false;
    try { ok = writePracticeSession(localStorage, owner, subjectPath, session); } catch { /* browser storage blocked */ }
    if (ok) {
      setSessions(existing => [...existing.filter(item => item.attemptId !== session.attemptId), session]
        .sort((a, b) => b.savedAt - a.savedAt));
      window.dispatchEvent(new Event(practiceResumeChanged));
    }
    if (!ok) setStatus("This browser couldn’t save this session. Keep this tab open and try saving again; your older saved attempts are unchanged.");
    return ok;
  }
  function setActive(session: Practice | undefined) {
    activeRef.current = session;
    setPracticeState(session);
    // Refresh/back to this active page should reopen the exact attempt rather than a loose question.
    try {
      const url = new URL(window.location.href);
      if (session) {
        url.searchParams.set("resumeSession",session.attemptId);
        url.searchParams.delete("item");
        url.searchParams.delete("retry");
        // Once an intentional planned launch has persisted, the attempt owns
        // the page. Do not scroll back to its launch card after submitting.
        if(url.searchParams.has("collection") && collectionStudyMode(url.searchParams)) {
          url.searchParams.delete("collection");
          url.searchParams.delete("collectionMode");
        }
      } else url.searchParams.delete("resumeSession");
      if (url.href !== window.location.href) window.history.replaceState(window.history.state,"",url);
    } catch { /* The persisted session remains available from My Desk. */ }
  }

  const active = Boolean(practice);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    // Store the elapsed checkpoint and current position while a session is open.
    const checkpoint = (foreground: boolean) => {
      const session = activeRef.current;
      if (!session) return;
      const at = wallClock();
      const next = { ...checkpointQuestionFocus(session, at, foreground), savedAt: at };
      // Keep the live focus anchor in the ref, not React state; persistence is a checkpoint,
      // not evidence that the student returned to a hidden tab.
      activeRef.current = next;
      try { writePracticeSession(localStorage, owner, subjectPath, next); } catch { /* previous checkpoint remains */ }
    };
    const checkVisibility = () => checkpoint(inForeground());
    const stop = () => checkpoint(false);
    const saver = setInterval(checkVisibility, 10000);
    document.addEventListener("visibilitychange", checkVisibility);
    window.addEventListener("focus", checkVisibility);
    window.addEventListener("blur", stop);
    window.addEventListener("pagehide", stop);
    window.addEventListener("pageshow", checkVisibility);
    return () => {
      clearInterval(timer); clearInterval(saver);
      document.removeEventListener("visibilitychange", checkVisibility);
      window.removeEventListener("focus", checkVisibility);
      window.removeEventListener("blur", stop);
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("pageshow", checkVisibility);
      stop();
    };
  }, [active, owner, subjectPath]); // active attempt changes are written synchronously

  const idleTimed = !practice && unfinished.some(session => session.deadline !== undefined);
  useEffect(() => {
    if (!idleTimed) return;
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [idleTimed]);

  function finish(active = activeRef.current) {
    if (!active || submitting.current === active.attemptId) return;
    // Periodic checkpoints update the ref without re-rendering.
    if (activeRef.current?.attemptId === active.attemptId) active = activeRef.current;
    // Submission freezes the answer store; flush any previous failed writes first.
    if (!retryPaperAnswerSave(owner, active.attemptId)) {
      setStatus("Your answers could not all be saved yet. Keep this tab open, use the backup or retry saving, then submit. The exam clock will not grant extra time.");
      return;
    }
    submitting.current = active.attemptId;
    const at = wallClock();
    const marks = { ...active.marks };
    const answered: string[] = [];
    for (const id of active.ids) {
      const q = rowsById.get(id);
      const response = getPaperAnswer(`${active.attemptId}:${id}`, owner);
      const completed = Boolean(response?.text?.trim() || Object.values(response?.boxes ?? {}).some(Boolean) || response?.choices?.length || (!q?.objective && hasPaperWorking(response)) || marks[id]);
      if (completed) answered.push(id);
      if (active.mode === "exam" && q?.objective) {
        const choices = objectiveBoxMode(q) ? paperChoices(q, response) : (response?.choices ?? []);
        const checked = checkBankChoices(q.objective, choices, q.marks);
        if (checked) marks[id] = checked;
        else if (!completed) marks[id] = { awarded: 0, max: q.marks, method: "checked" };
      }
    }
    const card = submitPractice(active, at, answered, marks);
    if (!persist(card)) {
      // Another tab may have submitted this attempt while this one remained open.
      try {
        const saved = readPracticeSessions(localStorage, owner, subjectPath);
        const existing = saved.find(session => session.attemptId === active.attemptId && session.submittedAt !== undefined);
        if (existing) {
          setSessions(saved); setActive(undefined); setSummary(existing); setConfirmSubmit(false);
          setAnswerFor([]); setReportFor([]); setReviewQuestion(undefined);
          setStatus("This exam was already submitted in another tab. Its original scorecard is shown.");
          return;
        }
      } catch { /* keep current active attempt */ }
      submitting.current = undefined;
      setConfirmSubmit(false);
      return; // No submission until the scorecard is durable; keep the old session available.
    }
    setActive(undefined);
    setConfirmSubmit(false);
    setAnswerFor([]);
    setReportFor([]);
    setReviewQuestion(undefined);
    setSummary(card);
    if (!recordCompletedQuestionSession(card.marks, at, owner)) setStatus("Your scorecard is saved, but Question Bank progress couldn’t update.");
  }
  // At zero lock answers immediately. The effect submits only once, not once per render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (examLocked && practice) finish(practice); }, [examLocked, practice?.attemptId]);

  function saveAttemptScore(id: string, value: BankQuestionScore | undefined) {
    const active = activeRef.current;
    if (!active || active.mode === "exam") return;
    const at = wallClock();
    const next = { ...lockQuestionConfidence(checkpointQuestionFocus(active, at, inForeground()), [id]), marks: { ...active.marks, [id]: value }, savedAt: at };
    persist(next);
    setActive(next);
  }

  function rateConfidence(id: string, value: QuestionConfidence | undefined) {
    const current = activeRef.current;
    if (!current) return;
    const at = wallClock();
    const next = setQuestionConfidence(current, id, value, at);
    if (next !== current && persist(next)) setActive(next);
  }
  function lockConfidence(ids: readonly string[]) {
    const current = activeRef.current;
    if (!current || current.mode === "exam") return;
    const next = { ...lockQuestionConfidence(current, ids), savedAt: wallClock() };
    // Prevent retroactive rating even if the browser is temporarily unable to save.
    persist(next); setActive(next);
  }
  function lockPaperConfidence(question: BankQuestionRef, resource: "schemePdf" | "examinerPdf") {
    if (!question[resource]) return;
    const ids = activeRef.current?.ids.filter(id => rowsById.get(id)?.[resource] === question[resource]) ?? [];
    lockConfidence(ids);
  }

  function saveReviewScore(id: string, value: BankQuestionScore) {
    if (!reviewing) return;
    if (reviewing.maxMarks?.[id] !== undefined && reviewing.maxMarks[id] !== value.max) {
      setStatus("This question's published marks changed since submission. Its original scorecard is unchanged.");
      return;
    }
    // Use the latest persisted card rather than writing stale marks for a different question.
    let current = reviewing;
    try { current = readPracticeSessions(localStorage, owner, subjectPath).find(s => s.attemptId === reviewing.attemptId && s.submittedAt !== undefined) ?? reviewing; } catch { /* keep visible card */ }
    const next = { ...current, marks: { ...current.marks, [id]: value }, savedAt: wallClock() };
    if (persist(next)) {
      setSummary(next);
      if (!recordCompletedQuestionSession({[id]: value}, next.submittedAt ?? next.savedAt, owner)) setStatus("This marking change is saved in the scorecard, but Question Bank progress couldn’t update.");
    }
  }

  function saveDropped(parts: BankQuestionRef[]) {
    const saved = parts.filter(question => addStudyMistake({
      title: `Q${question.ref}: ${question.title}`, question: question.ref, notes: "",
      subject: [question.boardName, question.subjectName, question.sitting, question.paperCode].filter(Boolean).join(" · "),
      href: subjectPath + "/question-bank?" + new URLSearchParams({ item: question.id }),
      paperUrl: questionPdfPage(question.questionPdf, question.questionPage),
    })).length;
    setStatus(saved ? `${plural(saved, "question")} saved to Mistake Bank.` : "Couldn’t save to Mistake Bank in this browser.");
  }

  function setPractice(next: Practice | undefined) {
    const current = activeRef.current;
    const at = wallClock();
    if (current && (!next || next.attemptId !== current.attemptId)) {
      const paused = pausePractice(current, at);
      if (!persist(paused)) return;
    }
    if (!next) { setActive(undefined); setConfirmSubmit(false); return; }
    const same = current?.attemptId === next.attemptId;
    const activated = beginQuestionFocus(same ? { ...next, savedAt: at } : resumePractice(next, at), at, inForeground());
    if (!persist(activated)) return;
    if (!same) { setAnswerFor([]); setReportFor([]); setSummary(undefined); setReviewQuestion(undefined); setConfirmSubmit(false); setPaperOpen(false); }
    setFocusedId(undefined);
    setNow(at);
    setActive(activated);
    window.scrollTo({ top: document.getElementById("bank-results")?.offsetTop ?? 0, behavior: "smooth" });
  }
  // The direct My Desk link names only a locally owned durable attempt.
  // Reopen its original question ids even if the course's default filters changed.
  // A stale/deleted link never starts a different practice.
  useEffect(() => {
    const requested = resumeAttemptId(new URLSearchParams(window.location.search));
    if (!requested || openedResume.current === requested || activeRef.current || rows.length === 0) return;
    openedResume.current = requested;
    try {
      const session = getPracticeResume(localStorage,owner,subjectPath,requested);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore an external browser session after hydration
      if (!session) { setStatus("This session isn't saved for your account on this browser."); return; }
      if (session.submittedAt !== undefined) { setSummary(session); setFocusedId(undefined); setStatus("This session already finished. Its original scorecard is shown."); return; }
      if (!session.ids.every(id=>rowsById.has(id))) {
        setStatus("Some original questions are no longer available. Your unfinished session is retained and has not been replaced.");
        return;
      }
      // If a paper was reserved after creating this set, let the student explicitly reveal it.
      if (session.ids.some(id=>!eligibleIds.has(id))) {
        setStatus("This session contains a reserved mock question. Reveal it in the bank before resuming.");
        return;
      }
      setFreshRetry(false); setRetryScope(undefined);
      setPractice(session);
    } catch { setStatus("This browser couldn't load your saved session."); }
    // This runs once per direct link, after index rows are available; the active session
    // then owns its own state, irrespective of changes to filters or URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner,subjectPath,rows]);
  function move(index: number) {
    if (activeRef.current && !(activeRef.current.mode === "exam" && wallClock() >= (activeRef.current.deadline ?? 0))) {
      setPractice(movePractice(activeRef.current, index, wallClock()));
    }
  }

  function flagCurrent() {
    const active = activeRef.current;
    if (!active || (active.mode === "exam" && wallClock() >= (active.deadline ?? 0))) return;
    const id = active.ids[active.at];
    const flagged = active.flagged ?? [];
    const next = {...active, flagged: flagged.includes(id) ? flagged.filter(value => value !== id) : [...flagged,id], savedAt: wallClock()};
    if (persist(next)) setActive(next);
  }

  function toggleSet(parts: BankQuestionRef[]) {
    const ids = parts.map(q => q.id);
    const wasAdded = ids.every(id => setIds.includes(id));
    setSetIds(current => wasAdded ? current.filter(id => !ids.includes(id)) : [...new Set([...current,...ids])]);
    setStatus(wasAdded ? "Removed from practice set." : "Added to practice set.");
  }

  function start(parts: BankQuestionRef[], timed: boolean | number = false, previous?: Scorecard, collectionExtra?:number) {
    if (parts.some(q=>!eligibleIds.has(q.id))) {setStatus("This set contains a reserved mock question. Enable the reserved-mock filter before starting it."); return;}
    if (!parts.length) return;
    const at = wallClock();
    setNow(at);
    const baseMinutes = typeof timed === "number" ? timed : timed ? minutesFor(parts) : 0;
    const extraPercent = baseMinutes && typeof timed !== "number" ? Math.max(0, Math.min(100, Number(collectionExtra ?? extraTime) || 0)) : 0;
    const allowedMinutes = baseMinutes ? Math.ceil(baseMinutes * (1 + extraPercent / 100)) : 0;
    const ids = [...new Set(parts.map(q => q.id))];
    setFreshRetry(false); setRetryScope(undefined);
    setPractice({ ids, at: 0, attemptId: `try-${crypto.randomUUID().slice(0, 12)}`,
      maxMarks: Object.fromEntries(parts.map(q=>[q.id,q.marks])), mode: baseMinutes ? "exam" : "practice", startedAt: at, savedAt: at, elapsedMs: 0, visited: [ids[0]], marks: {}, questionTiming: { byId: {} }, confidence: {},
      prior: Object.fromEntries(parts.map(q => [q.id, previous?.marks[q.id] ?? previous?.prior[q.id] ?? history.find(card => card.marks[q.id])?.marks[q.id] ?? scores[q.id]])),
      retry: Boolean(previous), ...(allowedMinutes ? { allowedMinutes, extraPercent, deadline: at + allowedMinutes * 60_000 } : {}) });

  }

  function differentCalculation(question: BankQuestionRef) {
    if (!activityOwner) { setStatus("Wait for your account to load, then try again."); return; }
    const pool = accountStatus === "signed-in" || accountStatus === "off" ? eligibleRows : display;
    try {
      const seen = markFreshQuestionViews(subjectPath, activityOwner, [question.id]);
      for (const id of recentViews.current.keys()) seen.add(id);
      for (const id of Object.keys(scores)) if (scores[id]) seen.add(id);
      for (const card of history) for (const id of card.ids) seen.add(id);
      for (const session of unfinished) for (const id of session.ids) seen.add(id);
      const next = pickFreshCalculation(question, pool, tags, seen, rows);
      if (!next) {
        setStatus(`Q${question.ref}: no unseen calculation at this level is available for the same skill yet.`);
        return;
      }
      markFreshQuestionViews(subjectPath, activityOwner, [next.id]);
      // The existing no-spoilers route starts with blank working and does not replace a paused practice.
      window.location.assign(`${subjectPath}/question-bank?${new URLSearchParams({ item: next.id, retry: "1" })}`);
    } catch {
      setStatus("Your browser couldn’t keep track of recently seen questions. Your current work is unchanged.");
    }
  }
  function differentButton(q: BankQuestionRef, identify = false) {
    if (!q.skills.includes("calculation")) return null;
    return <button key={q.id} type="button" className={control} onClick={() => differentCalculation(q)}>
      Try a different question on this{identify && ` · Q${q.ref}`}
    </button>;
  }

  function shuffle() {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    setShuffled(shuffledIds(display.map(q => q.id), seed));
  }

  function bookmark(parts: BankQuestionRef[], save: boolean) {
    const ok = updateSavedQuestionRefs(parts.map(q => q.id), save, owner);
    setStatus(ok ? (save ? "Added to Bookmarks on My Desk." : "Bookmark removed.") : "This browser could not update your saved questions.");
  }

  // How the student is doing on the questions these filters list.
  const listScores = useMemo(() => matches.flatMap(q => scores[q.id]?.max === q.marks ? [scores[q.id]] : []), [matches,scores]);
  const listAwarded = listScores.reduce((t, v) => t + v.awarded, 0), listMax = listScores.reduce((t, v) => t + v.max, 0);
  const listRetry = listScores.filter(v => v.awarded < v.max).length;
  const listShare = listMax ? Math.round((listAwarded / listMax) * 100) : 0;

  function toggleFocusMode() {
    setFocusMode(value=>!value);
    requestAnimationFrame(()=>{
      viewportRoot.current?.focus({preventScroll:true});
      viewportRoot.current?.scrollIntoView({block:"start"});
    });
  }
  // In practice: keyboard navigation must not steal input or close a modal.
  useEffect(() => {
    if (!practice) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const interactive = Boolean(target?.closest("input,textarea,select,button,a,summary,canvas,audio,video,iframe,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=slider],[role=combobox],[role=listbox],[role=spinbutton],[role=menu],[role=grid]"));
      const action=practiceKeyAction({key:e.key,defaultPrevented:e.defaultPrevented,altKey:e.altKey,ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey,
        repeat:e.repeat,isComposing:e.isComposing,interactive,modal:Boolean(document.querySelector('dialog[open],[aria-modal="true"]')),
        pendingConfirmation:confirmSubmit,selection:Boolean(window.getSelection()?.toString()),focusMode,locked:examLocked});
      if(action==="next" && practice.at+1<practice.ids.length){e.preventDefault();move(practice.at+1);}
      else if(action==="previous" && practice.at>0){e.preventDefault();move(practice.at-1);}
      else if(action==="flag"){e.preventDefault();flagCurrent();}
      else if(action==="exit"){e.preventDefault();toggleFocusMode();}
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const resumable = unfinished.filter(session => session.ids.every(id => rowsById.has(id) && eligibleIds.has(id)));
  const dateLabel = (at: number) => new Date(at).toLocaleString("en-GB", {dateStyle:"medium", timeStyle:"short"});
  const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

  return <section ref={viewportRoot} id="bank-results" aria-label="Past paper question results" data-qbank-focus-active={Boolean(practice && focusMode)} tabIndex={-1} className="mt-5 scroll-mt-20 space-y-4 focus:outline-none">
    <PaperAnswerSaveStatus />
    {freshRetry && focused && !eligibleIds.has(focused.id) && <div className="rounded-lg border border-[var(--surface-border)] p-3 text-sm">This question is from a reserved mock. <button type="button" className={control} onClick={()=>setIncludeProtected(true)}>Reveal anyway</button></div>}
    {freshRetry ? <div className="rounded-xl border border-[var(--surface-border)] p-3">
      <p className="font-semibold">Fresh retry · No spoilers</p>
      <p className="text-xs text-secondary">Your previous marks are still saved. No timer starts, and any checking here is for this visit only.</p>
      <a className={control+" mt-2"} href={subjectPath+"/question-bank"}>Return to the question bank</a>
      <Link className={control+" mt-2 ml-2"} href="/hub?view=mistakes">Record how it went in Mistake Bank</Link>
    </div> : <>
    {!practice && legacyFound && <p className="text-xs text-secondary">Older, unassigned browser attempts are still preserved on this device. They aren’t shown here because they may belong to someone else using this browser.</p>}
    {!practice && unfinished.length > 0 && <section aria-label="Unfinished practice sessions" className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
      <h2 className="font-semibold">Resume a session ({unfinished.length})</h2>
      <p className="mt-1 text-xs text-secondary">Start another practice whenever you like. Your unfinished sessions stay here. Timed exams keep counting down while you leave the page.</p>
      <ul className="mt-2 grid gap-2">
        {unfinished.map(session => {
          const valid = resumable.some(item => item.attemptId === session.attemptId);
          const expired = session.deadline !== undefined && session.deadline <= now;
          return <li key={session.attemptId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--surface-border)] px-3 py-2">
            <div><p className="text-sm font-semibold">{practiceModeLabel(session.mode)} · {plural(session.ids.length, "question")}</p>
              <p className="text-xs text-secondary">{dateLabel(session.startedAt)} · Question {session.at + 1} of {session.ids.length}{session.mode === "exam" ? expired ? " · Time expired" : " · Timer continues" : " · Paused"}{!valid && (session.ids.every(id=>rowsById.has(id)) ? " · Includes a reserved mock" : " · Some source questions are no longer available")}</p>
            </div>
            <button type="button" disabled={!valid} className={control} onClick={() => setPractice(session)}>{expired ? "Submit expired exam" : "Resume"}</button>
          </li>;
        })}
      </ul>
    </section>}
    {recoveryIds.length > 0 && !practice && <div className="rounded-xl border border-[var(--surface-border)] p-3">
      <p className="text-sm font-semibold">Topic review</p>
      <p className="text-xs text-secondary">Retry the first question, then work through any questions you haven’t marked yet.</p>
      <button type="button" className={control} onClick={() => {
        start(recoveryIds.flatMap(id => eligibleIds.has(id) ? rowsById.get(id) ?? [] : []));
        setRecoveryIds([]);
      }}>Start {recoveryIds.length === 1 ? "one-question retry" : `${recoveryIds.length}-question review`}</button>
    </div>}
    <div data-qbank-chrome className={`flex flex-wrap items-center gap-3 border-b-2 border-[var(--surface-border)] pb-3 ${styles.cards}`}>
      <h2 className="mr-1 text-2xl font-semibold" role="status">
        {whole ? plural(groups.length, "question") : pictured ? plural(display.length, "question") : `${display.length} question ${display.length===1?"part":"parts"}`}
      </h2>
      {!practice && <div className="inline-flex overflow-visible rounded-xl">
        <button type="button" disabled={!display.length} onClick={() => start(timedRows)}
          className="inline-flex min-h-11 items-center gap-2 rounded-l-xl bg-accent/90 px-4 font-semibold text-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50">
          <Play className="size-4 fill-current" aria-hidden="true" /> Practice
          <span className="text-xs font-medium opacity-80">{plural(timedRows.length, "question")} · {minutesFor(timedRows)} min</span>
        </button>
        <details className="relative">
          <summary aria-label="Start options" className="flex min-h-11 cursor-pointer list-none items-center rounded-r-xl border-l border-primary/30 bg-accent/90 px-2.5 text-primary hover:bg-accent">
            <ChevronDown className="size-4" aria-hidden="true" />
          </summary>
          <div className="absolute left-0 z-20 mt-2 grid w-72 gap-1 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
            <label className="flex items-center justify-between gap-2 px-2 py-1.5 text-sm">How many
              <select aria-label="Number of questions" value={size} onChange={e => setSize(Number(e.target.value))}
                className="rounded-md border border-[var(--surface-border)] bg-primary px-1.5 py-1 text-foreground">
                {sizes.map(n => <option key={n} value={n}>{n} questions</option>)}
              </select>
            </label>
            <button type="button" className={control+" justify-start"} disabled={!display.length} onClick={e => { closeMenu(e.currentTarget); start(timedRows); }}>
              <Play className="size-4" aria-hidden="true" /> Practise {plural(timedRows.length, "question")}, mark as you go</button>
            <label className="flex items-center justify-between gap-2 px-2 py-1.5 text-sm">Exam extra time
              <span className="flex items-center gap-1"><input type="number" min={0} max={100} step={5} aria-label="Exam extra time percentage" className="w-20 rounded-md border border-[var(--surface-border)] bg-primary px-1.5 py-1" value={extraTime} onChange={e=>setExtraTime(e.target.value)}/> %</span></label>
            <div className="flex flex-wrap gap-1 px-2">{[0,25,50,100].map(pct=><button key={pct} type="button" aria-pressed={Number(extraTime)===pct} className="min-h-10 rounded border border-[var(--surface-border)] px-2 text-xs aria-pressed:bg-accent/15" onClick={()=>setExtraTime(String(pct))}>{pct===0?"None":`+${pct}%`}</button>)}</div>
            <button type="button" className={control+" justify-start"} disabled={!display.length} onClick={e => { closeMenu(e.currentTarget); start(timedRows, true); }}>
              <Clock className="size-4" aria-hidden="true" /> Timed exam · {Math.ceil(minutesFor(timedRows)*(1+Math.max(0,Math.min(100,Number(extraTime)||0))/100))} min</button>
            <p className="px-2 text-xs text-secondary">Answers and reports stay hidden until you submit. The exam timer does not pause.</p>
            <button type="button" className={control+" justify-start"} disabled={!display.length} onClick={e => { closeMenu(e.currentTarget); start(display); }}>
              <Play className="size-4" aria-hidden="true" /> All {plural(display.length, "question")}</button>

          </div>
        </details>
      </div>}
      {pictured && !practice && <button type="button" className={control+" min-h-11"} disabled={!display.length} onClick={() => { setPaperSet(undefined); setPaperOpen(true); }}>
        <FileText className="size-4" aria-hidden="true" /> Make a paper</button>}
      {!practice && !reviewing && !focusedId && shortcutFilters && <RevisionShortcutButton
        href={subjectPath+"/question-bank?"+new URLSearchParams({shortcutFilters:JSON.stringify(shortcutFilters),progress:progressFilter,...(savedOnly?{saved:"1"}:{})})}
        label={[subject,"Question Bank",...filterInfo?.topics.map(t=>t.title).slice(0,3)??[],shortcutFilters.tier==="all"?"":shortcutFilters.tier,progressFilter==="unmarked"?"Unattempted":progressFilter==="retry"?"Retry":progressFilter==="marked"?"Marked":"",savedOnly?"Saved only":""].filter(Boolean).join(" · ")} />}
      {!practice && <details className="relative ml-auto">
        <summary className={control+" min-h-11 cursor-pointer list-none"}>More options <ChevronDown className="size-3.5" aria-hidden="true" /></summary>
        <div className="absolute right-0 z-20 mt-2 grid min-w-64 gap-1 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
          <label className="grid gap-1 px-1 py-1 text-sm">Marking status
            <select className={control+" bg-primary"} data-qbank-filter value={progressFilter} onChange={e=>{setProgressFilter(e.target.value);setPractice(undefined);}}>
              <option value="all">All questions</option><option value="unmarked">Not marked yet</option>
              <option value="marked">Marked</option><option value="retry">Needs another try</option>
            </select>
          </label>
          <button type="button" className={control+" justify-start aria-pressed:bg-accent/15"} aria-pressed={savedOnly}
            data-qbank-filter onClick={() => { setSavedOnly(!savedOnly); setPractice(undefined); }}><Bookmark className="size-4" aria-hidden="true" /> Saved only ({savedHere.length})</button>
          <button type="button" className={control+" justify-start"} aria-expanded={setOpen} onClick={() => setSetOpen(!setOpen)}>Practice set ({setRows.length})</button>
          {!pictured && <button type="button" className={control} onClick={() => setShowPreview(!showPreview)}>Question previews: {showPreview ? "On" : "Off"}</button>}
          <button type="button" className={control+" justify-start"} onClick={shuffle} disabled={!display.length}><Shuffle className="size-4" aria-hidden="true" /> Shuffle questions</button>
          {shuffled.length > 0 && <button type="button" className={control+" justify-start"} onClick={() => setShuffled([])}>Restore filter order</button>}
          <Link className={control+" justify-start"} href={`${subjectPath}/past-papers`}>Whole past papers →</Link>
        </div>
      </details>}
    </div>
    {!practice && protectedPapers.length>0 && <label className="flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 text-sm"><input type="checkbox" checked={includeProtected} onChange={e=>setIncludeProtected(e.target.checked)} className="size-4 accent-accent"/> Include questions from reserved mocks {hiddenMockCount>0 && <span className="text-secondary">({hiddenMockCount} hidden)</span>}</label>}
    {pictured && !practice && <MakePaperDialog open={paperOpen} close={() => setPaperOpen(false)} subject={subject} pool={display} rows={accountStatus === "signed-in" || accountStatus === "off" ? eligibleRows : display} whole={whole} filterInfo={filterInfo} topics={paperTopics} fixed={paperSet}
      practise={(chosen, minutes) => start(chosen, minutes ?? false)} />}
    <div data-qbank-chrome className="flex flex-wrap items-center justify-between gap-2 text-sm text-secondary">
      <span>{pictured ? `Past-paper questions © ${copyrightHolder(rows[0]?.boardName) ?? "the exam board"}`
        : rows.some(q=>q.indexingStage) ? "Some topics are still being checked" : "AQA Cell Biology · June 2022 and June 2023"} · Scores saved in this browser</span>
      <Link className="text-accent hover:underline" href={`${subjectPath}/past-papers`}>View whole past papers →</Link>
    </div>
    {pictured && !practice && !freshRetry && listScores.length > 0 && <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2.5 text-sm">
      <span className="font-semibold">Your progress here</span>
      <span className="flex min-w-40 flex-1 items-center gap-2">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-border)]" aria-hidden="true">
          <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((listScores.length / Math.max(1, matches.length)) * 100)}%` }} />
        </span>
        <span className="tabular-nums text-secondary">{listScores.length.toLocaleString("en-GB")} of {plural(matches.length, "question")} marked</span>
      </span>
      <span className="tabular-nums"><strong>{listShare}%</strong> <span className="text-secondary">of marks ({listAwarded}/{listMax})</span></span>
      {listRetry > 0 && <button type="button" className="font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
        data-qbank-filter aria-pressed={progressFilter === "retry"} onClick={() => { setProgressFilter(progressFilter === "retry" ? "all" : "retry"); setPractice(undefined); }}>
        {progressFilter === "retry" ? "Show every question" : `${plural(listRetry, "question")} to try again`}</button>}
      {listScores.length < matches.length && <button type="button" className="font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
        data-qbank-filter aria-pressed={progressFilter === "unmarked"} onClick={() => { setProgressFilter(progressFilter === "unmarked" ? "all" : "unmarked"); setPractice(undefined); }}>
        {progressFilter === "unmarked" ? "Show every question" : "Only ones I haven’t done"}</button>}
    </div>}
    {history.length > 0 && !practice && !freshRetry && <label className="block text-sm text-secondary">Saved scorecards
      <select className={control+" ml-2 bg-primary"} value={summary?.attemptId ?? ""} onChange={e => { setSummary(history.find(card=>card.attemptId===e.target.value)); setReviewQuestion(undefined); setAnswerFor([]); setReportFor([]); }}>
        <option value="">Choose an attempt</option>
        {history.map(card => <option key={card.attemptId} value={card.attemptId}>{dateLabel(card.submittedAt ?? card.savedAt)} · {practiceModeLabel(card.mode)} · {plural(card.ids.length, "question")}</option>)}
      </select>
    </label>}
    {summary && !practice && (() => {
      const scores = summary.marks;
      const done = summary.ids.flatMap(id => rowsById.get(id) ?? []);
      const markedRows = done.flatMap(q => {
        const score = scores[q.id];
        return score?.max === (summary.maxMarks?.[q.id] ?? q.marks) ? [{ q, score }] : [];
      });
      const totals = practiceTotals(summary, id => rowsById.get(id)?.marks);
      const { awarded: got, markedMax: out, allMax, fullPercent, markedPercent, unavailable } = totals;
      const droppedRows = markedRows.flatMap(({ q, score }) => score.awarded < score.max ? [q] : []);
      const markedIds = new Set(markedRows.map(({ q }) => q.id));

      return <section aria-label="Practice scorecard" className="rounded-2xl border border-accent/40 bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{practiceModeLabel(summary.mode)} finished · {dateLabel(summary.submittedAt ?? summary.savedAt)}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{fullPercent === undefined ? "Whole-test total unavailable" : `${got}/${allMax} · ${fullPercent}%`}</p>
            <p className="text-sm text-secondary">Whole test{markedRows.length < done.length && " (provisional until marking is complete)"}</p>
            <p className="mt-1 text-sm"><strong>{out ? `${got}/${out} (${markedPercent}%)` : "Not marked yet"}</strong> of marked questions · {markedRows.length} of {plural(summary.ids.length, "question")} marked</p>
            <p className="mt-1 text-xs text-secondary">Time taken: {clock(summary.elapsedMs)}{summary.mode === "exam" && summary.allowedMinutes ? ` / ${summary.allowedMinutes} min allowed` : ""} · {totals.skipped ?? "Unknown number of"} unanswered · {totals.unvisited} not visited{unavailable > 0 && ` · ${unavailable} source questions unavailable`}</p>
          </div>
          <button type="button" className={control} onClick={() => {setSummary(undefined);setReviewQuestion(undefined);setAnswerFor([]);setReportFor([]);}}>Close</button>
        </div>
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Your marks by question">
          {done.map(q => {
            const storedScore = scores[q.id];
            const v = storedScore?.max === (summary.maxMarks?.[q.id] ?? q.marks) ? storedScore : undefined;
            const tint = !v ? "border-[var(--surface-border)] text-secondary" : v.awarded === v.max ? "border-emerald-500/50 bg-emerald-500/10" : v.awarded === 0 ? "border-red-400/50 bg-red-500/10" : "border-amber-400/50 bg-amber-500/10";
            return <li key={q.id}><button type="button" onClick={() => {setReviewQuestion(q.id);setFocusedId(undefined);setAnswerFor([q.id]);setReportFor([]);}}
              className={`min-h-9 rounded-lg border px-2.5 text-sm tabular-nums hover:border-accent focus-visible:outline-2 focus-visible:outline-accent ${tint}`}>
              Q{q.ref} <span className="font-semibold">{v ? `${v.awarded}/${v.max}` : summary.answered?.includes(q.id) ? "Unmarked" : "Skipped"}</span>{v && summary.prior[q.id]?.max === v.max && <span className="ml-1 text-secondary"> · previous {summary.prior[q.id]?.awarded}/{v.max}</span>}</button></li>;
          })}
        </ul>
        <PracticeSessionAnalysis key={summary.attemptId} session={summary} rows={rowsById} review={id => { setReviewQuestion(id);setFocusedId(undefined);setAnswerFor([id]);setReportFor([]); }}/>
        <RevisionComparison key={"compare:"+summary.attemptId} owner={owner} course={subjectPath} session={summary} sessions={history} rows={rowsById} allowed={accountStatus==="signed-in" || accountStatus==="off" ? eligibleIds : new Set(display.map(q=>q.id))}/>
        <div className="mt-3 flex flex-wrap gap-2">
          {summary.submittedAt!==undefined && <CompletedPracticeExport key={summary.attemptId} owner={owner} subjectPath={subjectPath}
            subject={subject} attemptId={summary.attemptId} rows={rowsById}
            allowedIds={accountStatus==="signed-in" || accountStatus==="off" ? eligibleIds : new Set(display.map(q=>q.id))}
            className={control}/>}
          {/* eslint-disable-next-line react-hooks/refs -- start reads activeRef only from this click handler */}
          {droppedRows.length > 0 && <button type="button" className={control+" bg-accent/15 text-accent"} onClick={() => start(droppedRows, false, summary)}>
            <RotateCcw className="size-4" aria-hidden="true" /> Retry the {plural(droppedRows.length, "question")} you dropped marks on</button>}
          {droppedRows.length > 0 && <button type="button" className={control} onClick={() => saveDropped(droppedRows)}>Save them to Mistake Bank</button>}
          {droppedRows.map(q => differentButton(q, true))}
          {done.length > markedRows.length && <button type="button" className={control} onClick={() => {const next=done.find(q=>!markedIds.has(q.id));if(next){setReviewQuestion(next.id);setFocusedId(undefined);setAnswerFor([next.id]);setReportFor([]);}}}>Review and mark the unmarked ones</button>}
          {reviewing && <button type="button" className={control} onClick={() => {setReviewQuestion(undefined);setAnswerFor([]);}}>Close question review</button>}
        </div>
        {droppedRows.length > 0 && <QuestionBankCorrectionDesk key={summary.attemptId ?? String(history.indexOf(summary))} subjectPath={subjectPath}
          attemptId={summary.attemptId} control={control} rows={markedRows.filter(({ score }) => score.awarded < score.max)} />}
      </section>;
    })()}
    {status && <p className="text-sm text-accent" role="status">{status}</p>}
    {!practice && !freshRetry && (accountStatus === "signed-in" || accountStatus === "off") &&
      <PracticeCollections key={subjectPath + owner} owner={owner} course={subjectPath} eligible={accountStatus === "signed-in" || accountStatus === "off" ? eligibleRows : display} selected={setRows} suggested={timedRows}
        onStart={(parts,timed,extra)=>start(parts,timed,undefined,extra)} onLoad={ids=>{setSetIds(ids);setSetOpen(true);setStatus("Collection loaded into your practice set.");}} />}
    {setOpen && !practice && <section aria-label="Practice set" className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
      {!setRows.length ? <p className="text-sm text-secondary">Use “Add to set” on any question.</p> : <>
        <ul className="mb-3 space-y-1 text-sm">
          {setRows.map(q => <li className="flex flex-wrap items-center justify-between gap-x-3" key={q.id}>
            <span>Q{q.ref} · {q.sitting} · <MathText text={q.title}/></span>
            <button type="button" aria-label={`Remove Q${q.ref} from set`} className="min-h-9 text-accent hover:underline" onClick={() => toggleSet([q])}>Remove</button>
          </li>)}
        </ul>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={control} onClick={() => start(setRows)}>Practise this set</button>
          {pictured && <button type="button" className={control} onClick={() => { setPaperSet(setRows); setPaperOpen(true); }}>Make a paper</button>}
          <button type="button" className={control} onClick={() => downloadReferences(setRows,includeReports)}>Download reference sheet</button>
          <label className="flex items-center gap-1.5 text-sm text-secondary"><input type="checkbox" checked={includeReports} onChange={e => setIncludeReports(e.target.checked)} /> Include available examiner reports</label>
        </div>
      </>}
    </section>}
    {practice && practising && <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
      <span className="mr-auto px-2 text-sm font-medium">{practiceModeLabel(practice.mode)} · {practice.at+1} of {practice.ids.length}
        {examActive && <span className="block text-xs text-secondary">Answers and marks hidden until submission</span>}
        {!examActive && practiceScores.length > 0 && <span className="block text-xs text-secondary">
          {practiceScores.reduce((total,v)=>total+v.awarded,0)}/{practiceScores.reduce((total,v)=>total+v.max,0)} so far · {practiceScores.length} marked
        </span>}
      </span>
      {left === undefined && <span className="px-2 py-1 text-xs text-secondary">Elapsed {clock(practiceElapsed(practice,now))}</span>}
      {left !== undefined && <span role="timer" className={`rounded-lg px-2 py-1 font-mono text-sm ${left === 0 ? "bg-red-500/20 text-red-300" : "bg-accent/10"}`}>
        {left === 0 ? "Time’s up" : clock(left)}
      </span>}
      <button type="button" className={control} aria-keyshortcuts="ArrowLeft" disabled={practice.at===0 || examLocked} onClick={() => move(practice.at-1)}><ChevronLeft className="size-4" aria-hidden="true" /> Previous</button>
      {practice.at+1 < practice.ids.length
        ? <button type="button" className={control} aria-keyshortcuts="ArrowRight" disabled={examLocked} onClick={() => move(practice.at+1)}>Next <ChevronRight className="size-4" aria-hidden="true" /></button>
        : <button type="button" className={control+" bg-accent/15 text-accent"} onClick={()=>setConfirmSubmit(true)}>{examActive ? "Submit exam" : "Finish and see your score"}</button>}
      <button type="button" className={control} aria-pressed={focusMode} aria-keyshortcuts={focusMode?"Escape":undefined} onClick={toggleFocusMode}>{focusMode ? "Exit focus mode" : "Focus mode"}</button>
      {focusMode && <button type="button" className={control} aria-keyshortcuts="F" disabled={examLocked} aria-pressed={practice.flagged?.includes(practice.ids[practice.at])??false} onClick={flagCurrent}>{practice.flagged?.includes(practice.ids[practice.at])?"Remove flag":"Flag"}</button>}
      <button type="button" className={control} onClick={()=>setPractice(undefined)}>{examActive ? "Leave & save (clock keeps running)" : "Pause and save"}</button>
      <button type="button" className={control} onClick={()=>setConfirmSubmit(true)}>{examActive ? "Submit now" : "End practice"}</button>
      {focusMode && <p className="basis-full px-2 text-xs text-secondary">Keyboard: ← previous · → next · F flag · Esc exit focus (when not writing or using a control).</p>}
      {confirmSubmit && <div role="group" aria-label="Confirm submission" className="basis-full rounded-lg border border-[var(--surface-border)] p-2">
        <p className="mb-2 text-sm">{examActive ? "Submit your exam? This locks your answers and reveals marking resources." : "Finish this practice? You can review the original answers afterwards."}</p>
        <button type="button" className={control+" mr-2"} onClick={()=>finish()}>Confirm submission</button>
        <button type="button" className={control} onClick={()=>setConfirmSubmit(false)}>Keep working</button>
      </div>}
      {examLocked && <button type="button" className={control} onClick={()=>finish()}>Save submitted exam</button>}
    </div>}
    {practice && practising && <PracticeQuestionNavigator session={practice} rows={rowsById} locked={examLocked} move={move} toggleFlag={flagCurrent} focusMode={focusMode}/>}
    {reviewing && <p role="status" className="rounded-lg bg-[var(--surface)] px-3 py-2 text-sm">Reviewing your submitted answers. You can mark these, but your original answer is read-only.</p>}
    {!cards.length && <p className="rounded-lg border border-[var(--surface-border)] p-3 text-sm text-secondary">
      {savedOnly ? "No saved questions match these filters." : "No questions match these filters. Try clearing a topic or another filter."}
    </p>}
    {focused && <button type="button" className={control} onClick={() => setFocusedId(undefined)}>Show all matching questions</button>}
    </>}
    {freshRetry && !focused && <p className="text-sm text-secondary">This question is no longer in the index. Return to the question bank to choose another.</p>}
    <div className="divide-y divide-[var(--surface-border)]">
      {(freshRetry && !focused ? [] : cards).slice(0, limit).map(parts => {
        const q = parts[0];
        const isWhole = whole && !practising && !focused && !reviewing;
        const number = isWhole ? q.ref.replace(/\(.*$/, "").split(".")[0] : q.ref;
        const open = !examActive && answerFor.includes(q.id);
        const bookmarked = parts.every(part => saved.includes(part.id));
        const inSet = parts.every(part => setIds.includes(part.id));
        const details = [...new Set(parts.flatMap(part => part.codes))].flatMap(code => tags.get(code) ?? []);
        const official = questionPdfPage(q.questionPdf,isWhole ? q.contextPage || q.questionPage : q.questionPage);
        const marks = parts.reduce((t, p) => t + p.marks, 0);
        const images = q.images ? questionImages(parts) : [];
        const recordings = [...new Set(parts.flatMap(part => part.audio ? [part.audio] : []))];
        const scheme = q.images ? schemeImages(parts) : [];
        const reportOpen = !examActive && reportFor.includes(q.id) && (!(practice?.retry || freshRetry) || open);
        const hasReport = Boolean(q.examinerComments || q.examinerPdf);
        const bars = difficultyBars[q.difficulty ?? ""];
        const partScores = parts.map(part => visibleScores[part.id]?.max === part.marks ? visibleScores[part.id] : undefined);
        const cardScore = partScores.length && partScores.every(Boolean)
          ? { awarded: partScores.reduce((t, v) => t + v!.awarded, 0), max: marks } : undefined;
        const dropped = parts.filter((part, i) => partScores[i] && partScores[i]!.awarded < part.marks);
        return <article id={questionId(q.id)} key={q.id} data-qbank-question={parts.map(part => part.id).join(" ")}
          className="grid scroll-mt-24 gap-3 py-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6 lg:grid-cols-[9rem_minmax(0,1fr)_15rem]">
          <aside data-qbank-topic-sidebar aria-label={`Topics for question ${number}`} className="flex min-w-0 flex-wrap gap-x-4 gap-y-2 sm:flex-col sm:items-start">
            {!details.length && <span className="text-xs text-secondary">Topic not assigned</span>}
            {details.map(tag => <div key={tag.code} className="min-w-0">
              <p className={styles.topicPath}>{tag.parent}</p>
              <button type="button" className="min-h-9 text-left text-sm font-medium text-accent underline-offset-4 hover:underline aria-pressed:underline"
                disabled={Boolean(practice || reviewing)} data-qbank-filter aria-pressed={tag.ids.every(id => picked.has(id))} onClick={() => {setFocusedId(undefined);selectTag(tag);setPractice(undefined);}}>
                {tag.number && <span className="mr-1 text-xs text-secondary">{tag.number}</span>}{tag.title}
              </button>
            </div>)}
          </aside>
          <div className="min-w-0 space-y-3">
            <header className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h3 className="text-lg font-semibold">Q{number}</h3>
              <span className="text-sm text-secondary">{sourceLabel(q)}</span>
              <span className="text-sm font-medium">· {plural(marks, "mark")}</span>
              {!isWhole && q.difficulty && <span title="Estimated difficulty" className="inline-flex items-center gap-1.5 text-sm text-secondary">
                · {bars !== undefined && <Bars n={bars} />}{bankDifficultyLabels[q.difficulty]}</span>}
              {!isWhole && q.skills.map(s => <span key={s} className="rounded-full border border-[var(--surface-border)] px-2 py-0.5 text-xs text-secondary">{skills[s] ?? s}</span>)}
              {!isWhole && q.twin?.questionPdf && <a href={q.twin.questionPdf} target="_blank" rel="noopener noreferrer" title={`Open the ${q.twin.tier} question paper`}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--surface-border)] px-2 py-0.5 text-xs text-secondary">
                <Copy aria-hidden="true" className="size-3" /> Also Q{q.twin.ref} on {q.twin.tier === "higher" ? "Higher" : "Foundation"}</a>}
              {cardScore && <span className={`ml-auto rounded-full px-2.5 py-0.5 text-sm font-semibold tabular-nums ${cardScore.awarded === cardScore.max ? "bg-emerald-500/15 text-emerald-400" : cardScore.awarded === 0 ? "bg-red-500/15 text-red-300" : "bg-amber-500/15 text-amber-300"}`}
                title="Your mark">{cardScore.awarded}/{cardScore.max}</span>}
            </header>
            {recordings.map(src => <div key={src} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-secondary">Recording</p>
              <audio controls preload="none" src={src} className="w-full" aria-label={`Recording for question ${number}`} />
            </div>)}
            {practice && <QuestionConfidencePicker value={practice.confidence?.[q.id]} locked={Boolean(examLocked || practice.marks[q.id] || practice.confidenceLocked?.includes(q.id))} onChange={value=>rateConfidence(q.id,value)}/>}
            {images.length ? <PaperSheet parts={parts} base={q.images!.base} images={images} label={`Question ${number}`}
              bookmarked={bookmarked} onBookmark={() => bookmark(parts, !bookmarked)} scores={visibleScores} answerScope={answerScope} examMode={examActive} readOnly={Boolean(reviewing || examLocked)} deadline={practice?.deadline}
              lines={!parts.every(part => objectiveBoxMode(part) || (part.format === "multiple-choice" && (part.boxes?.length ?? 0) >= 2))} fresh={freshRetry} onAttemptScore={practice ? saveAttemptScore : reviewing ? saveReviewScore : undefined} />
            : <div className="relative">
              <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 sm:p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{isWhole ? "Question overview" : formats[q.format] ?? "Question preview"}</p>
                {!isWhole && <h4 className="mt-1 font-semibold"><MathText text={q.title}/></h4>}
                {isWhole ? <ul className="mt-2 space-y-1 text-sm text-secondary">
                  {parts.map(part => <li key={part.id}><DocumentLink className="text-accent hover:underline" href={questionPdfPage(part.questionPdf,part.questionPage)}>Q{part.ref}</DocumentLink>{` · ${part.title} · ${plural(part.marks, "mark")}`}</li>)}
                </ul> : showPreview && <p className="mt-2 text-sm leading-relaxed text-secondary">{q.preview}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <DocumentLink className={control+" text-accent"} href={official}>{(isWhole ? q.contextPage || q.questionPage : q.questionPage) <= 0 ? "Open original paper" : isWhole ? "Open whole question" : "Open original question"} {arrow}</DocumentLink>
                  {!isWhole && q.contextPage>0 && q.contextPage<q.questionPage && <DocumentLink className={control} href={questionPdfPage(q.questionPdf,q.contextPage)}>Question context {arrow}</DocumentLink>}
                </div>
              </div>
              <button type="button" onClick={() => bookmark(parts, !bookmarked)} aria-pressed={bookmarked}
                aria-label={bookmarked ? `Remove Q${number} from Saved questions` : `Save Q${number}`} title={bookmarked ? "Saved" : "Save question"}
                className="absolute right-2 top-2 grid size-9 place-items-center rounded-lg bg-primary/80 text-accent hover:bg-primary focus-visible:outline-2 focus-visible:outline-accent">
                <Bookmark aria-hidden="true" className={`size-5 ${bookmarked ? "fill-current" : ""}`} />
              </button>
            </div>}
            {!images.length && (practising || freshRetry || reviewing) && <FallbackWorking id={answerScope ? `${answerScope}:${q.id}` : q.id} locked={Boolean(reviewing || examLocked)} deadline={practice?.deadline} />}
            {!images.length && <QuestionWorkingTools key={owner+":"+answerScope+":"+q.id} id={answerScope ? `${answerScope}:${q.id}` : q.id} readOnly={Boolean(reviewing||examLocked)} examMode={examActive} deadline={practice?.deadline}/>}
            <div className="flex flex-wrap items-center gap-2">
              {!examActive && <button type="button" className={control+" bg-accent/15 text-accent"} aria-expanded={open} aria-controls={`mark-${q.id}`} data-qbank-anchor-control="mark-scheme"
                onClick={() => {if (!open) lockConfidence(parts.map(part=>part.id));setAnswerFor(open ? answerFor.filter(id=>id!==q.id) : [...answerFor,q.id]);if(!practice && !reviewing) rememberExactStudy("question",subjectPath+"/question-bank",q.id,`Q${q.ref} · ${q.sitting} · ${q.paperCode}`,owner);}}>
                {open ? "Hide mark scheme" : (practice?.retry || freshRetry) ? "Reveal mark scheme" : "Mark scheme"}</button>}
              <button type="button" className={control} aria-pressed={inSet} onClick={() => toggleSet(parts)}>{inSet ? "✓ In your set" : "+ Add to set"}</button>
              {parts.length===1
                ? <NotebookStudyCaptureButton className={control} ariaLabel={`Take a note on question ${q.ref}`}
                    capture={{kind:"question",subjectPath,questionId:q.id,ref:q.ref,sitting:q.sitting,paperCode:q.paperCode}}>Take a note on this question</NotebookStudyCaptureButton>
                : <details className="relative">
                  <summary className={control+" cursor-pointer list-none"}>Take a note on a part <ChevronDown className="size-3.5" aria-hidden="true" /></summary>
                  <ul className="absolute left-0 z-10 mt-1 grid max-h-60 min-w-52 gap-1 overflow-y-auto rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
                    {parts.map(part=><li key={part.id}><NotebookStudyCaptureButton className={control+" justify-start"} ariaLabel={`Take a note on question ${part.ref}`}
                      capture={{kind:"question",subjectPath,questionId:part.id,ref:part.ref,sitting:part.sitting,paperCode:part.paperCode}}>{`Take a note on Q${part.ref}`}</NotebookStudyCaptureButton></li>)}
                  </ul>
                </details>}
              <details className="relative">
                <summary className={control+" cursor-pointer list-none"}>More <ChevronDown className="size-3.5" aria-hidden="true" /></summary>
                <div className="absolute left-0 z-10 mt-1 grid min-w-56 gap-1 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
                  <DocumentLink className={control+" justify-start"} href={q.questionPdf}>Original paper {arrow}</DocumentLink>
                  {!examActive && (!(practice?.retry || freshRetry) || open) && <DocumentLink className={control+" justify-start"} href={q.schemePdf} onClick={()=>lockPaperConfidence(q,"schemePdf")}>Whole mark scheme {arrow}</DocumentLink>}
                  {!examActive && (!(practice?.retry || freshRetry) || open) && q.examinerPdf && <DocumentLink className={control+" justify-start"} href={q.examinerPdf} onClick={()=>lockPaperConfidence(q,"examinerPdf")}>Full examiners’ report {arrow}</DocumentLink>}
                </div>
              </details>
            </div>
            <div id={`mark-${q.id}`} hidden={!open} className="space-y-2">
              {open && <QuestionBankMarkingDesk parts={parts} answerScope={answerScope}>
                {scheme.length > 0 && <Crops parts={parts} base={q.images!.base} images={scheme} label={`Mark scheme for question ${number}`} full={q.format === "multiple-choice" ? QUESTION_WIDTH : SCHEME_WIDTH} />}
                {(!scheme.length || parts.some(part => !part.images?.scheme?.length)) && <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--surface-border)] p-2 text-sm text-secondary">
                  <span>Check any missing parts against the original mark scheme.</span>
                  {parts.filter(part => !scheme.length || !part.images?.scheme?.length).map(part => <DocumentLink key={part.id} className={control+" text-accent"} href={questionPdfPage(part.schemePdf,part.schemePage)} onClick={()=>lockPaperConfidence(part,"schemePdf")}>{isWhole ? `Mark scheme for Q${part.ref}` : "Open original mark scheme"} {arrow}</DocumentLink>)}
                </div>}</QuestionBankMarkingDesk>}
            </div>
            {(!isWhole || open) && parts.map(part => <QuestionBankMarking key={answerScope ? `${answerScope}:${part.id}` : part.id} question={part}
              current={visibleScores[part.id]} freshRetry={freshRetry} answerScope={answerScope} answerOpen={open} examMode={examActive} reviewed={Boolean(reviewing)} locked={examLocked} deadline={practice?.deadline}
              onAttemptScore={practice ? value => saveAttemptScore(part.id, value) : reviewing ? value => saveReviewScore(part.id, value) : undefined} />)}
            {!freshRetry && !practice && dropped.some(part => part.skills.includes("calculation")) &&
              <div className="flex flex-wrap gap-2">{dropped.map(part => differentButton(part, parts.length > 1))}</div>}
            {!examActive && !freshRetry && (parts.length===1 ? <BankMistakeActions question={q} coursePath={subjectPath} control={control} prompt={dropped.length > 0}/> :
              <details className="rounded-lg border border-[var(--surface-border)] px-2 py-1">
                <summary className="min-h-10 cursor-pointer py-2 text-sm font-medium">Save a question part to Mistake Bank{dropped.length > 0 && ` · marks dropped on ${dropped.map(p => `Q${p.ref}`).join(", ")}`}</summary>
                <ul className="space-y-3 pb-2">{parts.map(part=><li key={part.id} className="flex flex-wrap items-start gap-2"><span className="min-h-9 pt-2 text-sm font-semibold">Q{part.ref}</span><BankMistakeActions question={part} coursePath={subjectPath} control={control} prompt={dropped.includes(part)}/></li>)}</ul>
              </details>)}
          </div>
          <div data-qbank-report-column className="min-w-0 sm:col-start-2 lg:col-start-3 lg:row-start-1">
            {!examActive && hasReport && (!(practice?.retry || freshRetry) || open) && <button type="button" className={control+" w-full justify-between lg:w-auto"} aria-expanded={reportOpen} aria-controls={`report-${q.id}`}
              onClick={() => {if (!reportOpen) lockConfidence(parts.map(part=>part.id));setReportFor(reportOpen ? reportFor.filter(id => id !== q.id) : [...reportFor, q.id]);}}>
              {reportOpen ? "Hide examiner’s report" : "Examiner’s report"} <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform ${reportOpen ? "rotate-180" : ""}`} />
            </button>}
            {!examActive && hasReport && (!(practice?.retry || freshRetry) || open) && reportOpen && <div id={`report-${q.id}`} className="mt-2">
              {q.examinerComments ? <ExaminerComments parts={parts} id={`report-${q.id}`} />
                : <p className="text-sm text-secondary">There are no per-question comments for this paper yet. <DocumentLink className="text-accent hover:underline"
                  href={q.examinerPdf} onClick={()=>lockPaperConfidence(q,"examinerPdf")}>Open the examiners’ report</DocumentLink>.</p>}
            </div>}
          </div>
        </article>;
      })}
    </div>
    {lockedCount > 0 && <div className="rounded-xl border border-[#bd805e]/65 bg-[#bd805e]/10 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold"><LockKeyhole className="size-4 text-[var(--tier-bronze)]" aria-hidden="true" />
        {lockedCount} more {lockedCount === 1 ? "question matches" : "questions match"} these filters</p>
      <p className="mt-1 text-secondary">You’re seeing the first {bankTasterQuestions}. Create a free account to open the whole Question Bank. Your practice is saved on this browser.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link href="/sign-up" className="inline-flex min-h-10 items-center rounded-lg bg-accent px-3 font-semibold text-white hover:opacity-90">Create free account</Link>
        <Link href="/sign-in" className="inline-flex min-h-10 items-center font-semibold text-accent hover:underline">Sign in</Link>
      </div>
    </div>}
    {cards.length > limit && <div className="flex justify-center">
      <button type="button" className={control} onClick={() => setLimit(limit + PAGE)}>
        Show {Math.min(PAGE, cards.length - limit)} more · {cards.length - limit} left
      </button>
    </div>}
  </section>;
}
