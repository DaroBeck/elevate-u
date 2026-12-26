"use client";

import { questionBankCropUrl } from "@/lib/questionBankCropUrl";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, ExternalLink, Flag, History, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { cropReportTarget, describeBankCrop, type BankCropRecovery } from "@/lib/questionBankCropRecovery";
import { ReportResource } from "@/components/subjects/ReportResource";
import type { BankAnswerBox, BankImage, BankQuestionRef } from "@/lib/questionBankIndex";
import { checkBankChoices, type BankQuestionScore } from "@/lib/questionBankMarks";
import { writeQuestionScore } from "./questionScores";
import {
  MAX_ANSWER_TEXT, hasPaperWorking, boxesForChoices, objectiveBoxMode, paperChoices, removeAttempt, startNewAttempt, usePaperAnswers, writePaperAnswer,
  type PaperAnswer, type PaperAttempt,
} from "./paperAnswers";
import styles from "./PaperSheet.module.css";
import { QuestionWorkingTools } from "./QuestionWorkingTools";
import { MathText } from "@/components/shared/MathText";

// Pixel width of a full-width crop at the renderer's zoom: a question paper's text width.
export const QUESTION_WIDTH = 1060;
const RETRY_DELAYS = [800, 2500, 6000];
const MORE_LINES = 4;
const LETTERS = "ABCD";
// The smallest answer button, in rem.
const MIN_BUTTON = 1.85;

/** A crop that failed to load is retried, then offers its source and an exact report.
 *  Printed answer overlays are not interactive while their underlying image is missing. */
export function CropImage({ src, width, height, widthShare, alt, recovery, children }: {
  src: string; width: number; height: number; widthShare: number; alt: string;
  recovery?: BankCropRecovery; children?: ReactNode;
}) {
  const path = usePathname();
  const [attempt, setAttempt] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
  const [reportOpen, setReportOpen] = useState(false);
  useEffect(() => {
    if (state !== "failed" || attempt >= RETRY_DELAYS.length) return;
    const timer = setTimeout(() => { setAttempt(n => n + 1); setState("loading"); }, RETRY_DELAYS[attempt]);
    return () => clearTimeout(timer);
  }, [state, attempt]);
  const url = attempt || cycle ? `${src}${src.includes("?") ? "&" : "?"}retry=${cycle}-${attempt}` : src;
  const target = recovery && cropReportTarget(path, recovery);
  if (state === "failed" && attempt >= RETRY_DELAYS.length) {
    return <div className={styles.cropFailed}>
      <p role="alert" className="font-semibold">{recovery ? `The ${recovery.label} image didn’t load.` : "This part of the question didn’t load."}</p>
      {recovery && <p>{recovery.part.sitting} · {recovery.part.paperCode} · Q{recovery.refs.join(", Q")}</p>}
      <div className={styles.cropFailedActions}>
        {recovery?.href && <DocumentLink href={recovery.href} documentType="pdf">
          Open original {recovery.kind === "scheme" ? "mark scheme" : "paper"}{recovery.sourcePage ? ` (start page ${recovery.sourcePage})` : ""} <ExternalLink aria-hidden="true" className="size-3.5" />
        </DocumentLink>}
        <button type="button" onClick={() => { setCycle(Date.now()); setAttempt(0); setState("loading"); }}>
          <RotateCcw aria-hidden="true" className="size-3.5" /> Try again
        </button>
        {target && <button type="button" aria-expanded={reportOpen} onClick={() => setReportOpen(value => !value)}>
          <Flag aria-hidden="true" className="size-3.5" /> {reportOpen ? "Close report" : "Report this image"}
        </button>}
      </div>
      {recovery?.href && !recovery.sourcePage && <p>The exact page hasn’t been verified. Find the question in the original PDF.</p>}
      {target && recovery && reportOpen && <div className="w-full min-w-0 rounded-lg bg-primary p-3 text-foreground">
        <ReportResource key={recovery.key + recovery.part.id} target={target} initialKind="broken"
          initialItem={recovery.item} initialDetails={recovery.details} inline />
      </div>}
    </div>;
  }
  return <div className={styles.crop} style={{ width: `${widthShare}%` }}>
    {/* eslint-disable-next-line @next/next/no-img-element -- crops are sized WebP files served from storage */}
    <img key={url} src={url} width={width} height={height} loading="lazy" decoding="async"
      className={state !== "loaded" ? styles.cropLoading : undefined}
      onLoad={() => setState("loaded")} onError={() => setState("failed")} alt={alt} />
    {state === "loaded" && children}
  </div>;
}

/** `ratio`: the printed box's width over its height, in pixels. */
type PlacedBox = { part: BankQuestionRef; index: number; box: BankAnswerBox; single: boolean; ratio: number };
type Verdict = "right" | "wrong" | "missed" | undefined;

const place = (box: BankAnswerBox): CSSProperties =>
  ({ left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` });
// A button centred on the printed box, never smaller than a comfortable tap.
const centre = (box: BankAnswerBox, ratio: number): CSSProperties => ({
  left: `${(box.left + box.width / 2) * 100}%`, top: `${(box.top + box.height / 2) * 100}%`,
  width: `max(${box.width * 100}%, ${MIN_BUTTON * Math.max(1, ratio)}rem)`, aspectRatio: String(ratio),
});

/** The answer key's options for a part, with any the mark scheme also allows on a one-mark question. */
const rightOptions = (part: BankQuestionRef) =>
  part.objective ? [...part.objective.answers, ...(part.marks === 1 ? part.objective.alsoAccepted ?? [] : [])] : [];

/** One printed answer box, drawn as a button over it: a tick on a click, or a letter or number typed into it. */
function AnswerBox({ placed, answer, verdict, locked, answerId, canEdit }: { placed: PlacedBox; answerId: string; answer?: PaperAnswer; verdict: Verdict; locked: boolean; canEdit: () => boolean }) {
  const owner = useAccountOwner();
  const { part, index, box, single, ratio } = placed;
  const mark = answer?.boxes?.[index] ?? "";
  const label = `Answer box ${index + 1} for Q${part.ref}`;
  const mode = objectiveBoxMode(part);
  function set(value: string) {
    if (!canEdit()) return;
    let boxes = { ...answer?.boxes };
    // A one-answer question takes one choice: a new one moves it.
    if (value && mode === "options" && part.marks === 1) boxes = {};
    if (value) boxes[index] = value; else delete boxes[index];
    writePaperAnswer(answerId, { boxes: Object.keys(boxes).length ? boxes : undefined }, owner);
  }
  const className = `${styles.box} ${verdict ? styles[verdict] : ""}`;
  if (single && !mode) return <input aria-label={`${label}: type your answer`} className={`${className} ${styles.boxInput}`} style={place(box)}
    value={mark} maxLength={4} autoComplete="off" spellCheck={false} readOnly={locked}
    onChange={e => set(e.target.value.replace(/\s+/g, "").toUpperCase().slice(0, 4))} />;
  function key(e: KeyboardEvent<HTMLButtonElement>) {
    if (locked || mode) return;
    if (/^[a-z0-9.\-/]$/i.test(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); set((mark === "✓" ? "" : mark) + e.key.toUpperCase()); }
    else if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); set(mark === "✓" ? "" : mark.slice(0, -1)); }
  }
  const option = mode === "options" ? LETTERS[index] : undefined;
  const BoxMark = mode === "options" && /edexcel/i.test(part.boardName ?? "") ? X : Check;
  return <button type="button" aria-label={option ? `Option ${option} for Q${part.ref}` : label} aria-pressed={Boolean(mark)}
    title={locked ? undefined : mode ? "Choose this answer" : "Tick this box, or type into it"}
    className={`${className} ${styles.centred}`} style={centre(box, ratio)} disabled={locked} onClick={() => set(mark ? "" : "✓")} onKeyDown={key}>
    {mark === "✓" ? <BoxMark aria-hidden="true" strokeWidth={3} className={styles.tick} /> : mark && <span className={styles.typed}>{mark}</span>}
  </button>;
}

/** OCR's single "Your answer" box, replaced by the four options as buttons. */
function LetterChoices({ placed, answer, locked, answerId, canEdit, showVerdict }: { placed: PlacedBox; answerId: string; answer?: PaperAnswer; locked: boolean; canEdit: () => boolean; showVerdict: boolean }) {
  const owner = useAccountOwner();
  const { part, box } = placed;
  const chosen = paperChoices(part, answer);
  const right = rightOptions(part);
  const count = part.objective?.optionCount ?? 4;
  function toggle(n: number) {
    if (!canEdit()) return;
    const next = chosen.includes(n) ? chosen.filter(x => x !== n) : part.marks === 1 ? [n] : chosen.length < part.marks ? [...chosen, n] : chosen;
    writePaperAnswer(answerId, { boxes: boxesForChoices(part, next) }, owner);
  }
  return <div role="group" aria-label={`Your answer to Q${part.ref}`} className={styles.letterRow}
    style={{ left: `${box.left * 100}%`, top: `${(box.top + box.height / 2) * 100}%`, height: `max(${box.height * 100}%, ${MIN_BUTTON}rem)` }}>
    {Array.from({ length: count }, (_, i) => i + 1).map(n => {
      const verdict: Verdict = !showVerdict ? undefined : chosen.includes(n) ? (right.includes(n) ? "right" : "wrong") : right.includes(n) ? "missed" : undefined;
      return <button key={n} type="button" aria-pressed={chosen.includes(n)} aria-label={`Option ${LETTERS[n - 1]} for Q${part.ref}`}
        disabled={locked} onClick={() => toggle(n)}
        className={`${styles.box} ${styles.letter} ${verdict ? styles[verdict] : ""}`}>{LETTERS[n - 1]}</button>;
    })}
  </div>;
}

/** Typed answer lines under the question, ruled like the paper, with room to add more. */
function AnswerLines({ id, answer, base, label, readOnly, examMode, canEdit }: { id: string; answer?: PaperAnswer; base: number; label: string; readOnly: boolean; examMode: boolean; canEdit: () => boolean }) {
  const owner = useAccountOwner();
  const [draft, setDraft] = useState(answer?.text ?? "");
  const [editing, setEditing] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const stored = answer?.text ?? "";
  // Another tab or device changed it while this sheet wasn't being typed on.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- follow the stored answer while not editing
  useEffect(() => { if (!editing) setDraft(stored); }, [stored, editing]);
  useEffect(() => {
    if (draft === stored || readOnly || examMode) return;
    const timer = setTimeout(() => writePaperAnswer(id, { text: draft || undefined }, owner), 400);
    return () => clearTimeout(timer);
  }, [draft, stored, id, owner, readOnly, examMode]);
  const extra = answer?.extraLines ?? 0;
  const lines = Math.max(base + extra, draft.split("\n").length + 1);
  return <div className={styles.lines}>
    <label className="sr-only" htmlFor={`answer-${id}`}>{label}</label>
    <textarea ref={area} id={`answer-${id}`} value={draft} rows={lines} maxLength={MAX_ANSWER_TEXT}
      placeholder="Write your answer here" className={styles.writing} spellCheck readOnly={readOnly}
      onFocus={() => setEditing(true)} onBlur={() => { setEditing(false); if (!examMode && canEdit() && draft !== stored) writePaperAnswer(id, { text: draft || undefined }, owner); }}
      onChange={e => { if (!canEdit()) return; const next=e.target.value; setDraft(next); if (examMode) writePaperAnswer(id, { text: next || undefined }, owner); }} />
    {/\\(?:\(|frac|sqrt)/.test(draft) && <div className="whitespace-pre-wrap rounded border border-slate-200 p-2 text-sm" aria-label="Math formatting preview"><MathText text={draft}/></div>}
    <div className={styles.lineTools}>
      <button type="button" disabled={readOnly} onClick={() => {
        if(!canEdit())return;
        const start=area.current?.selectionStart??draft.length,end=area.current?.selectionEnd??start;
        const next=draft.slice(0,start)+String.raw`\(\frac{numerator}{denominator}\)`+draft.slice(end);
        if(next.length>MAX_ANSWER_TEXT)return;
        setDraft(next);writePaperAnswer(id,{text:next},owner);
        requestAnimationFrame(()=>{area.current?.focus();area.current?.setSelectionRange(start+8,start+17);});
      }}>Insert fraction</button>
      <button type="button" disabled={readOnly} onClick={() => { if (!canEdit()) return; writePaperAnswer(id, { extraLines: extra + MORE_LINES }, owner); area.current?.focus(); }}>
        <Plus aria-hidden="true" className="size-3.5" /> More space</button>
    </div>
  </div>;
}

const when = (at: number) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** What was put in a part's boxes, in words. */
function boxesInWords(part: BankQuestionRef, attempt: Pick<PaperAttempt, "boxes" | "choices">) {
  const boxes = attempt.boxes ?? {};
  if (!Object.keys(boxes).length) return attempt.choices?.length ? `Answer ${attempt.choices.map(n => LETTERS[n-1] ?? n).join(", ")}` : "";
  if (objectiveBoxMode(part)) return `Answer ${paperChoices(part, attempt).map(n => LETTERS[n - 1]).join(", ")}`;
  const entries = Object.entries(boxes).sort((a, b) => Number(a[0]) - Number(b[0]));
  const ticked = entries.filter(([, v]) => v === "✓").map(([i]) => Number(i) + 1);
  const typed = entries.filter(([, v]) => v !== "✓").map(([i, v]) => `box ${Number(i) + 1}: ${v}`);
  return [ticked.length && `Ticked box${ticked.length > 1 ? "es" : ""} ${ticked.join(", ")}`, ...typed].filter(Boolean).join(" · ");
}

/** Earlier goes at this question, newest first, each with its mark, kept when the student starts again. */
function PreviousAttempts({ parts, answers, textId }: { parts: BankQuestionRef[]; answers: Readonly<Record<string, PaperAnswer>>; textId: string }) {
  const owner = useAccountOwner();
  const times = [...new Set(parts.flatMap(p => (answers[p.id]?.attempts ?? []).map(a => a.at)))].sort((a, b) => b - a);
  if (!times.length) return null;
  function restore(at: number) {
    for (const part of parts) {
      const attempt = answers[part.id]?.attempts?.find(a => a.at === at);
      writePaperAnswer(part.id, { boxes: attempt?.boxes, choices: attempt?.choices, ...(part.id === textId ? { text: attempt?.text, workingText: attempt?.workingText, workingMarks: attempt?.workingMarks, workingGrid: attempt?.workingGrid } : {}) }, owner);
    }
  }
  return <ol className={styles.attempts}>
    {times.map((at, n) => {
      const got = parts.map(p => ({ part: p, attempt: answers[p.id]?.attempts?.find(a => a.at === at) }));
      const scored = got.filter(g => g.attempt?.score);
      const awarded = scored.reduce((t, g) => t + g.attempt!.score!.awarded, 0), max = scored.reduce((t, g) => t + g.attempt!.score!.max, 0);
      const text = got.find(g => g.part.id === textId)?.attempt?.text;
      const picks = got.flatMap(g => { const words = g.attempt ? boxesInWords(g.part, g.attempt) : ""; return words ? [parts.length > 1 ? `Q${g.part.ref}: ${words}` : words] : []; });
      return <li key={at}>
        <div className={styles.attemptHead}>
          <span className="font-semibold">Attempt {times.length - n}</span>
          <span className={styles.muted}>{when(at)}</span>
          {scored.length > 0 && <span className={`${styles.attemptScore} ${awarded === max ? styles.full : awarded === 0 ? styles.none : styles.some}`}>{awarded}/{max}</span>}
          <span className="ml-auto flex gap-3">
            <button type="button" onClick={() => restore(at)}>Use this answer</button>
            <button type="button" aria-label={`Delete attempt ${times.length - n}`} onClick={() => parts.forEach(p => removeAttempt(p.id, at, owner))}>
              <Trash2 aria-hidden="true" className="size-3.5" /></button>
          </span>
        </div>
        {picks.length > 0 && <p className={styles.attemptPicks}>{picks.join(" · ")}</p>}
        {text && <p className={styles.attemptText}><MathText text={text}/></p>}
        {got.some(g=>hasPaperWorking(g.attempt)) && <p className={styles.muted}>Includes saved rough working or drawing. Select “Use this answer” to review it.</p>}
        {!text && !picks.length && !got.some(g=>hasPaperWorking(g.attempt)) && <p className={styles.muted}>Nothing written</p>}
      </li>;
    })}
  </ol>;
}

/**
 * The question as printed, on white: its crops with the paper's own answer boxes turned
 * into buttons, a bookmark ribbon on the top edge, ruled answer lines, the marks box,
 * and the student's previous attempts.
 */
export function PaperSheet({ parts, base, images, label, bookmarked, onBookmark, scores, lines = true, fresh = false, answerScope, onAttemptScore, examMode = false, readOnly = false, deadline }: {
  parts: BankQuestionRef[]; base: string; images: BankImage[]; label: string;
  bookmarked: boolean; onBookmark: () => void;
  scores: Record<string, BankQuestionScore | undefined>;
  /** Show ruled lines for a written answer. */
  lines?: boolean;
  /** A fresh retry: marks aren't saved. */
  fresh?: boolean;
  answerScope?: string;
  onAttemptScore?: (id: string, score: BankQuestionScore) => void;
  /** In a running exam selections are editable, but no answers or scores may be revealed. */
  examMode?: boolean;
  /** A submitted attempt's answer is immutable; it can still be self-marked. */
  readOnly?: boolean;
  deadline?: number;
}) {
  const owner = useAccountOwner();
  // Check the clock only from input event handlers, never while rendering.
  // eslint-disable-next-line react-hooks/purity
  const canEdit = () => Boolean(owner && !readOnly && (deadline === undefined || Date.now() < deadline));
  const q = parts[0];
  const answerId = (id: string) => answerScope ? `${answerScope}:${id}` : id;
  const answers = usePaperAnswers(answerId(q.id));
  const [showAttempts, setShowAttempts] = useState(false);
  const [resourceReport, setResourceReport] = useState<{ id: string; kind: "box" | "crop" | "tier" }>();
  const [, level, subject, board, section] = usePathname().split("/");
  const reportPart = parts.find(part => part.id === resourceReport?.id);
  const reportTarget = level && subject && board && section === "question-bank" ? { level, subject, board, section } : undefined;
  const [status, setStatus] = useState("");
  const scoreOf = (p: BankQuestionRef) => !examMode && scores[p.id]?.max === p.marks ? scores[p.id] : undefined;
  const placed = new Map<string, PlacedBox[]>();
  for (const part of parts) for (const [index, box] of (part.boxes ?? []).entries()) {
    const image = part.images?.question.find(img => img[0] === box.image);
    const ratio = image ? (box.width * image[1]) / (box.height * image[2]) : 1;
    placed.set(box.image, [...(placed.get(box.image) ?? []), { part, index, box, single: part.boxes!.length === 1, ratio }]);
  }
  const marks = parts.reduce((t, p) => t + p.marks, 0);
  const marked = parts.every(p => scoreOf(p));
  const awarded = marked ? parts.reduce((t, p) => t + (scoreOf(p)?.awarded ?? 0), 0) : undefined;
  // Multiple choice answered on the paper: checked from the sheet, then locked until the student starts again.
  const onPaper = fresh && !onAttemptScore ? [] : parts.filter(p => objectiveBoxMode(p) && p.objective);
  const scored = (p: BankQuestionRef) => Boolean(!examMode && objectiveBoxMode(p) && scoreOf(p)?.method === "checked");
  const locked = (p: BankQuestionRef) => readOnly || scored(p);
  const ready = onPaper.filter(p => !scoreOf(p) && paperChoices(p, answers[answerId(p.id)]).length === p.marks);
  const waiting = onPaper.filter(p => !scoreOf(p));
  function check() {
    if (examMode || readOnly || !canEdit()) return;
    for (const p of ready) {
      const score = checkBankChoices(p.objective!, paperChoices(p, answers[answerId(p.id)]), p.marks);
      if (score && onAttemptScore) onAttemptScore(p.id, score);
      else if (score && !fresh) writeQuestionScore(p.id, score, owner);
    }
  }
  function verdict({ part, index }: PlacedBox): Verdict {
    if (!scored(part) || objectiveBoxMode(part) !== "options") return;
    const chosen = Boolean(answers[answerId(part.id)]?.boxes?.[index]);
    const right = rightOptions(part).includes(index + 1);
    return chosen ? (right ? "right" : "wrong") : right ? "missed" : undefined;
  }
  const hasWork = parts.some(p => answers[answerId(p.id)]?.text || Object.keys(answers[answerId(p.id)]?.boxes ?? {}).length || hasPaperWorking(answers[answerId(p.id)]) || scoreOf(p));
  const attemptCount = new Set(parts.flatMap(p => (answers[answerId(p.id)]?.attempts ?? []).map(a => a.at))).size;
  function startAgain() {
    const at = Date.now();
    let ok = true;
    for (const p of parts) {
      const s = scoreOf(p);
      ok = startNewAttempt(p.id, s ? { awarded: s.awarded, max: s.max } : undefined, at, owner) && ok;
      if (s && !fresh) ok = writeQuestionScore(p.id, undefined, owner) && ok;
    }
    setStatus(ok ? "Fresh sheet. Your last attempt is in Previous attempts." : "This browser couldn’t start a new attempt.");
  }
  // Written lines: about one per mark, from two to eight.
  const baseLines = Math.min(8, Math.max(2, marks));
  return <div className={styles.sheet}>
    <button type="button" onClick={onBookmark} aria-pressed={bookmarked}
      aria-label={bookmarked ? `Remove the bookmark from ${label}` : `Bookmark ${label}`} title={bookmarked ? "Bookmarked: in Bookmarks on My Desk" : "Bookmark this question"}
      className={`${styles.ribbon} ${bookmarked ? styles.ribbonOn : ""}`}><span className="sr-only">{bookmarked ? "Bookmarked" : "Bookmark"}</span></button>
    <div className="space-y-1">
      {images.map(([key, w, h], i) => <CropImage key={key} src={questionBankCropUrl(base,key)} width={w} height={h}
        widthShare={Math.min(100, (w / QUESTION_WIDTH) * 100)} alt={i === 0 ? label : ""} recovery={describeBankCrop(parts,key,"question")}>
        {placed.get(key)?.map(item => objectiveBoxMode(item.part) === "letter"
          ? <LetterChoices key={`${item.part.id}-${item.index}`} placed={item} answerId={answerId(item.part.id)} answer={answers[answerId(item.part.id)]} locked={locked(item.part)} canEdit={canEdit} showVerdict={scored(item.part)} />
          : <AnswerBox key={`${item.part.id}-${item.index}`} placed={item} answerId={answerId(item.part.id)} answer={answers[answerId(item.part.id)]} verdict={verdict(item)} locked={locked(item.part)} canEdit={canEdit} />)}
      </CropImage>)}
    </div>
    {onPaper.length > 0 && <div className="my-3 grid gap-3">
      {onPaper.map(part => {
        const id = answerId(part.id);
        const chosen = paperChoices(part, answers[id]);
        const fixed = locked(part);
        return <fieldset key={part.id} className="min-w-0 rounded-lg border border-slate-300 px-3 pb-3">
          <legend className="px-1.5 text-sm font-semibold">{`Q${part.ref}: choose below or on the paper`}</legend>
          <div className="flex flex-wrap gap-2">
            {Array.from({length:part.objective!.optionCount}, (_, i) => i + 1).map(n => {
              const selected = chosen.includes(n);
              return <button key={n} type="button" aria-label={`Choose ${LETTERS[n - 1]} below the paper for Q${part.ref}`}
                aria-pressed={selected} disabled={fixed || (!selected && part.marks > 1 && chosen.length >= part.marks)}
                className="min-h-11 min-w-11 rounded-lg border border-slate-400 font-semibold text-slate-950 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-700 aria-pressed:border-blue-800 aria-pressed:bg-blue-100 disabled:opacity-60"
                onClick={() => {
                  if (!canEdit()) return;
                  const next = selected ? chosen.filter(x => x !== n) : part.marks === 1 ? [n] : [...chosen, n];
                  writePaperAnswer(id, { boxes: boxesForChoices(part, next) }, owner);
                }}>{LETTERS[n - 1]}</button>;
            })}
          </div>
        </fieldset>;
      })}
    </div>}
    {parts.filter(part => part.boxes?.length && !objectiveBoxMode(part)).map(part => {
      const id = answerId(part.id);
      const boxes = answers[id]?.boxes ?? {};
      const updateBox = (index: number, value: string) => {
        if (!canEdit()) return;
        const next = { ...boxes };
        if (value) next[index] = value; else delete next[index];
        writePaperAnswer(id, { boxes: Object.keys(next).length ? next : undefined }, owner);
      };
      return <fieldset key={part.id} className="my-3 min-w-0 rounded-lg border border-slate-300 px-3 pb-3">
        <legend className="px-1.5 text-sm font-semibold">{`Q${part.ref}: answer boxes`}</legend>
        {part.boxes!.length === 1
          ? <label className="inline-flex flex-wrap items-center gap-2 text-sm">Answer in box 1
            <input className="min-h-11 w-24 max-w-full rounded-lg border border-slate-400 px-2 text-base" value={boxes[0] ?? ""}
              maxLength={4} readOnly={locked(part)} onChange={e => updateBox(0, e.target.value.replace(/\s+/g, "").toUpperCase().slice(0, 4))} />
          </label>
          : <div className="flex flex-wrap gap-2">{part.boxes!.map((box, index) =>
            <button key={`${box.image}-${index}`} type="button" aria-label={`Choose box ${index + 1} below the paper for Q${part.ref}`}
              aria-pressed={Boolean(boxes[index])} disabled={locked(part)}
              className="min-h-11 min-w-11 rounded-lg border border-slate-400 px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-blue-700 aria-pressed:border-blue-800 aria-pressed:bg-blue-100"
              onClick={() => updateBox(index, boxes[index] ? "" : "✓")}>
              Box {index + 1}{boxes[index] ? ` · ${boxes[index]}` : ""}
            </button>)}</div>}
      </fieldset>;
    })}
    <div className={styles.footer}>
      {lines ? <AnswerLines key={owner+":"+answerId(q.id)} id={answerId(q.id)} answer={answers[answerId(q.id)]} base={baseLines} label={`Your answer to ${label}`} examMode={examMode} readOnly={readOnly} canEdit={canEdit} />
        : <div className={styles.checkRow}>
          {!examMode && !readOnly && waiting.length > 0 && <button type="button" className={styles.checkButton} disabled={ready.length !== waiting.length} onClick={check}>
            Check answer</button>}
          {!examMode && !readOnly && waiting.length > 0 && ready.length !== waiting.length && <span className={styles.muted}>
            {onPaper.length === 1 && onPaper[0].marks > 1 ? `Choose ${onPaper[0].marks} answers` : "Choose an answer above or on the paper"}</span>}
        </div>}
      <div className={styles.markBox} aria-label={awarded === undefined ? `${marks} marks available` : `${awarded} out of ${marks} marks`} role="img">
        <span className={styles.awarded}>{awarded ?? ""}</span>
        <span className={styles.available}>{marks}</span>
      </div>
    </div>
    {!examMode && !readOnly && lines && waiting.length > 0 && <div className={styles.checkRow}>
      <button type="button" className={styles.checkButton} disabled={ready.length !== waiting.length} onClick={check}>Check multiple choice</button>
    </div>}
    <QuestionWorkingTools key={owner+":"+answerId(q.id)} id={answerId(q.id)} readOnly={readOnly} examMode={examMode} deadline={deadline}/>
    {reportTarget && <details className="mt-2 text-sm text-slate-800">
      <summary className="min-h-11 cursor-pointer rounded py-3 font-semibold underline decoration-slate-400 underline-offset-2 focus-visible:outline-2 focus-visible:outline-blue-700">
        Report an issue with this question
      </summary>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {parts.flatMap(part => (["crop", ...(part.boxes?.length ? ["box"] : []), ...(part.twin ? ["tier"] : [])] as ("box" | "crop" | "tier")[]).map(kind =>
          <button key={part.id + kind} type="button" aria-expanded={resourceReport?.id === part.id && resourceReport.kind === kind}
            onClick={() => setResourceReport(resourceReport?.id === part.id && resourceReport.kind === kind ? undefined : {id: part.id, kind})}
            className="inline-flex min-h-11 items-center gap-1.5 rounded px-1 text-xs font-semibold text-slate-700 underline decoration-slate-400 underline-offset-2 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-blue-700">
            <Flag aria-hidden="true" className="size-3.5" />{kind === "box" ? "Report a misplaced box" : kind === "tier" ? "Report a suspect tier match" : "Report a broken crop"} {parts.length > 1 && `in Q${part.ref}`}
          </button>))}
        {reportPart && resourceReport && <div className="min-w-0 basis-full rounded-lg bg-primary p-3 text-foreground">
          <ReportResource key={reportPart.id + resourceReport.kind} target={{ ...reportTarget, questionId: reportPart.id }} initialKind="broken"
            initialItem={`${resourceReport.kind === "box" ? "Misplaced answer box" : resourceReport.kind === "tier" ? "Suspect tier match" : "Broken crop"} · ${reportPart.sitting} · ${reportPart.paperCode} · Q${reportPart.ref}`.slice(0, 120)} inline />
        </div>}
      </div>
    </details>}
    {!answerScope && (hasWork || attemptCount > 0) && <div className={styles.attemptBar}>
      {attemptCount > 0 && <button type="button" aria-expanded={showAttempts} onClick={() => setShowAttempts(!showAttempts)}>
        <History aria-hidden="true" className="size-3.5" /> Previous attempts ({attemptCount})
        <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform ${showAttempts ? "rotate-180" : ""}`} /></button>}
      {hasWork && <button type="button" onClick={startAgain} title="Clears this sheet and keeps what you did in Previous attempts">
        <RotateCcw aria-hidden="true" className="size-3.5" /> Start again</button>}
      <span role="status" className={styles.muted}>{status}</span>
    </div>}
    {!answerScope && showAttempts && <PreviousAttempts parts={parts} answers={answers} textId={q.id} />}
  </div>;
}
