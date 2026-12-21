"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Plus, RotateCcw } from "lucide-react";
import type { BankAnswerBox, BankImage, BankQuestionRef } from "@/lib/questionBankIndex";
import type { BankQuestionScore } from "@/lib/questionBankMarks";
import { MAX_ANSWER_TEXT, objectiveBoxMode, usePaperAnswers, writePaperAnswer, type PaperAnswer } from "./paperAnswers";
import styles from "./PaperSheet.module.css";

// Pixel width of a full-width crop at the renderer's zoom: a question paper's text width.
export const QUESTION_WIDTH = 1060;
const RETRY_DELAYS = [800, 2500, 6000];
const MORE_LINES = 4;

/** A crop that failed to load is retried a few times, then says so and offers a retry. */
export function CropImage({ src, width, height, widthShare, alt }: { src: string; width: number; height: number; widthShare: number; alt: string }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
  useEffect(() => {
    if (state !== "failed" || attempt >= RETRY_DELAYS.length) return;
    const timer = setTimeout(() => { setAttempt(n => n + 1); setState("loading"); }, RETRY_DELAYS[attempt]);
    return () => clearTimeout(timer);
  }, [state, attempt]);
  const url = attempt ? `${src}?retry=${attempt}` : src;
  if (state === "failed" && attempt >= RETRY_DELAYS.length) {
    return <div role="alert" className={styles.cropFailed} style={{ width: `${widthShare}%`, aspectRatio: `${width} / ${height}` }}>
      <span>This part of the question didn’t load.</span>
      <button type="button" onClick={() => { setAttempt(1); setState("loading"); }}>
        <RotateCcw aria-hidden="true" className="size-3.5" /> Try again
      </button>
    </div>;
  }
  // eslint-disable-next-line @next/next/no-img-element -- crops are sized WebP files served from storage
  return <img src={url} width={width} height={height} loading="lazy" decoding="async"
    className={state === "loading" ? styles.cropLoading : undefined}
    onLoad={() => setState("loaded")} onError={() => setState("failed")}
    style={{ width: `${widthShare}%` }} alt={alt} />;
}

type PlacedBox = { part: BankQuestionRef; index: number; box: BankAnswerBox; single: boolean };

/** One printed answer box: a tick on a click, or a letter or number typed into it. */
function AnswerBox({ placed, answer, cross, verdict, answerId }: {
  placed: PlacedBox; answerId: string; answer?: PaperAnswer; cross: boolean; verdict?: "right" | "wrong" | "missed";
}) {
  const { part, index, box, single } = placed;
  const mark = answer?.boxes?.[index] ?? "";
  const label = `Answer box ${index + 1} for Q${part.ref}`;
  const mode = objectiveBoxMode(part);
  function set(value: string) {
    let boxes = { ...answer?.boxes };
    // A one-answer question takes one tick: a new tick moves it.
    if (value && mode === "options" && part.marks === 1) boxes = {};
    if (value) boxes[index] = value; else delete boxes[index];
    writePaperAnswer(answerId, { boxes: Object.keys(boxes).length ? boxes : undefined });
  }
  const style = { left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` };
  const className = `${styles.box} ${verdict ? styles[verdict] : ""}`;
  if (single) return <input aria-label={`${label}: type your answer`} className={`${className} ${styles.boxInput}`} style={style}
    value={mark} maxLength={4} autoComplete="off" spellCheck={false} readOnly={Boolean(verdict)}
    onChange={e => set(e.target.value.replace(/\s+/g, "").toUpperCase().slice(0, 4))} />;
  function key(e: KeyboardEvent<HTMLButtonElement>) {
    if (verdict) return;
    if (/^[a-z0-9.\-/]$/i.test(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); set((mark === "✓" ? "" : mark) + e.key.toUpperCase()); }
    else if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); set(mark === "✓" ? "" : mark.slice(0, -1)); }
  }
  return <button type="button" aria-label={label} aria-pressed={Boolean(mark)} title={verdict ? undefined : "Tick this box, or type into it"}
    className={className} style={style} disabled={Boolean(verdict)} onClick={() => set(mark ? "" : "✓")} onKeyDown={key}>
    {mark === "✓" ? <span aria-hidden="true">{cross ? "✕" : "✓"}</span> : mark && <span className={styles.typed}>{mark}</span>}
  </button>;
}

/** Typed answer lines under the question, ruled like the paper, with room to add more. */
function AnswerLines({ id, answer, base, label }: { id: string; answer?: PaperAnswer; base: number; label: string }) {
  const [draft, setDraft] = useState(answer?.text ?? "");
  const [editing, setEditing] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const stored = answer?.text ?? "";
  // Another tab or device changed it while this sheet wasn't being typed on.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- follow the stored answer while not editing
  useEffect(() => { if (!editing) setDraft(stored); }, [stored, editing]);
  useEffect(() => {
    if (draft === stored) return;
    const timer = setTimeout(() => writePaperAnswer(id, { text: draft || undefined }), 400);
    return () => clearTimeout(timer);
  }, [draft, stored, id]);
  const extra = answer?.extraLines ?? 0;
  const written = draft.split("\n").length;
  const lines = Math.max(base + extra, written + 1);
  return <div className={styles.lines}>
    <label className="sr-only" htmlFor={`answer-${id}`}>{label}</label>
    <textarea ref={area} id={`answer-${id}`} value={draft} rows={lines} maxLength={MAX_ANSWER_TEXT}
      placeholder="Write your answer here" className={styles.writing} spellCheck
      onFocus={() => setEditing(true)} onBlur={() => { setEditing(false); if (draft !== stored) writePaperAnswer(id, { text: draft || undefined }); }}
      onChange={e => setDraft(e.target.value)} />
    <div className={styles.lineTools}>
      {(draft || extra > 0) && <button type="button" onClick={() => { setDraft(""); writePaperAnswer(id, { text: undefined, extraLines: undefined }); area.current?.focus(); }}>Clear</button>}
      <button type="button" onClick={() => { writePaperAnswer(id, { extraLines: extra + MORE_LINES }); area.current?.focus(); }}>
        <Plus aria-hidden="true" className="size-3.5" /> More space</button>
    </div>
  </div>;
}

/**
 * The question as printed, on white: its crops with the paper's own answer boxes made
 * clickable, a bookmark ribbon on the top edge, ruled answer lines and the marks box.
 */
export function PaperSheet({ parts, base, images, label, bookmarked, onBookmark, scores, lines = true, revealed, answerScope }: {
  parts: BankQuestionRef[]; base: string; images: BankImage[]; label: string;
  bookmarked: boolean; onBookmark: () => void;
  scores: Record<string, BankQuestionScore | undefined>;
  /** Show ruled lines for a written answer. */
  lines?: boolean;
  /** Parts whose answer has been checked, so their boxes show right and wrong. */
  revealed?: ReadonlySet<string>;
  answerScope?: string;
}) {
  const answers = usePaperAnswers();
  const answerId = (id: string) => answerScope ? `${answerScope}:${id}` : id;
  const q = parts[0];
  const cross = /edexcel|pearson/i.test(q.boardName ?? "");
  const placed = new Map<string, PlacedBox[]>();
  for (const part of parts) for (const [index, box] of (part.boxes ?? []).entries()) {
    placed.set(box.image, [...(placed.get(box.image) ?? []), { part, index, box, single: part.boxes!.length === 1 }]);
  }
  const marks = parts.reduce((t, p) => t + p.marks, 0);
  const marked = parts.every(p => scores[p.id]?.max === p.marks);
  const awarded = marked ? parts.reduce((t, p) => t + (scores[p.id]?.awarded ?? 0), 0) : undefined;
  function verdict(placedBox: PlacedBox): "right" | "wrong" | "missed" | undefined {
    const { part, index } = placedBox;
    const mode = objectiveBoxMode(part);
    if (!revealed?.has(part.id) || mode !== "options" || !part.objective) return;
    const chosen = Boolean(answers[answerId(part.id)]?.boxes?.[index]);
    const right = [...part.objective.answers, ...(part.marks === 1 ? part.objective.alsoAccepted ?? [] : [])].includes(index + 1);
    return chosen ? (right ? "right" : "wrong") : right ? "missed" : undefined;
  }
  // Written lines: about one per mark, from two to eight, for each part.
  const baseLines = Math.min(8, Math.max(2, marks));
  return <div className={styles.sheet}>
    <button type="button" onClick={onBookmark} aria-pressed={bookmarked}
      aria-label={bookmarked ? `Remove the bookmark from ${label}` : `Bookmark ${label}`} title={bookmarked ? "Bookmarked: in Bookmarks on My Desk" : "Bookmark this question"}
      className={`${styles.ribbon} ${bookmarked ? styles.ribbonOn : ""}`}><span className="sr-only">{bookmarked ? "Bookmarked" : "Bookmark"}</span></button>
    <div className="space-y-1">
      {images.map(([key, w, h], i) => <div key={key} className={styles.crop} style={{ width: `${Math.min(100, (w / QUESTION_WIDTH) * 100)}%` }}>
        <CropImage src={`${base}${key}.webp`} width={w} height={h} widthShare={100} alt={i === 0 ? label : ""} />
        {placed.get(key)?.map(item => <AnswerBox key={`${item.part.id}-${item.index}`} placed={item}
          answerId={answerId(item.part.id)} answer={answers[answerId(item.part.id)]} cross={cross} verdict={verdict(item)} />)}
      </div>)}
    </div>
    <div className={styles.footer}>
      {lines ? <AnswerLines key={answerId(q.id)} id={answerId(q.id)} answer={answers[answerId(q.id)]} base={baseLines} label={`Your answer to ${label}`} /> : <span className="flex-1" />}
      <div className={styles.markBox} aria-label={awarded === undefined ? `${marks} marks available` : `${awarded} out of ${marks} marks`} role="img">
        <span className={styles.awarded}>{awarded ?? ""}</span>
        <span className={styles.available}>{marks}</span>
      </div>
    </div>
  </div>;
}
