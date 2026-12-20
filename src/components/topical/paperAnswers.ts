"use client";

import { useSyncExternalStore } from "react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";

/**
 * What a student wrote on a question bank sheet: typed answer lines, extra lines
 * they asked for, and what they put in the paper's own answer boxes (a tick, or a
 * letter or number typed into a box). Kept in this browser under an `elevateu:`
 * key, so a signed-in student's answers follow them to their other devices.
 */
export type PaperAnswer = { text?: string; extraLines?: number; boxes?: Record<string, string>; at: number };

const key = "elevateu:qbank-answers:v1";
const changed = "elevateu:qbank-answers-changed";
// Account sync takes values up to 200,000 characters: leave room, dropping the oldest answers first.
const MAX_LENGTH = 150_000;
export const MAX_ANSWER_TEXT = 6_000;
const empty: Readonly<Record<string, PaperAnswer>> = {};
let previous: string | null = null;
let saved = empty;

function parse(raw: string | null): Record<string, PaperAnswer> {
  try {
    const data: unknown = JSON.parse(raw ?? "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const out: Record<string, PaperAnswer> = {};
    for (const [id, value] of Object.entries(data as Record<string, unknown>)) {
      if (!/^[a-z0-9_.:-]{1,150}$/i.test(id) || !value || typeof value !== "object") continue;
      const v = value as Record<string, unknown>;
      const boxes: Record<string, string> = {};
      if (v.boxes && typeof v.boxes === "object") for (const [i, mark] of Object.entries(v.boxes as Record<string, unknown>)) {
        if (/^\d{1,2}$/.test(i) && typeof mark === "string" && mark.length <= 4) boxes[i] = mark;
      }
      out[id] = {
        ...(typeof v.text === "string" ? { text: v.text.slice(0, MAX_ANSWER_TEXT) } : {}),
        ...(Number.isInteger(v.extraLines) && (v.extraLines as number) > 0 ? { extraLines: Math.min(40, v.extraLines as number) } : {}),
        ...(Object.keys(boxes).length ? { boxes } : {}),
        at: typeof v.at === "number" ? v.at : 0,
      };
    }
    return out;
  } catch { return {}; }
}

function read() {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== previous) { previous = raw; saved = parse(raw); }
  } catch { /* Keep the last readable answers. */ }
  return saved;
}

function subscribe(fn: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === key || e.key === null) fn(); };
  window.addEventListener("storage", storage);
  window.addEventListener(changed, fn);
  return () => { window.removeEventListener("storage", storage); window.removeEventListener(changed, fn); };
}

export function usePaperAnswers() { return useSyncExternalStore(subscribe, read, () => empty); }

const isEmpty = (a: PaperAnswer) => !a.text?.trim() && !a.extraLines && !Object.keys(a.boxes ?? {}).length;

/** Change one question's answer; `undefined` fields are removed. Returns false if this browser can't save. */
export function writePaperAnswer(id: string, change: Partial<Omit<PaperAnswer, "at">> | null) {
  const data = { ...read() };
  const next = change === null ? undefined : { ...data[id], ...change, at: Date.now() };
  if (next?.text) next.text = next.text.slice(0, MAX_ANSWER_TEXT);
  for (const field of ["text", "extraLines", "boxes"] as const) if (next && next[field] === undefined) delete next[field];
  if (!next || isEmpty(next)) delete data[id]; else data[id] = next;
  let json = JSON.stringify(data);
  if (json.length > MAX_LENGTH) {
    const oldest = Object.entries(data).filter(([other]) => other !== id).sort((a, b) => a[1].at - b[1].at);
    while (json.length > MAX_LENGTH && oldest.length) { delete data[oldest.shift()![0]]; json = JSON.stringify(data); }
  }
  try {
    localStorage.setItem(key, json);
    window.dispatchEvent(new Event(changed));
    return true;
  } catch { return false; }
}

/**
 * How a multiple-choice question's key lines up with the boxes printed on its crop:
 * one box per option in reading order (Edexcel's crossed boxes), or a single "Your answer"
 * box that takes a letter (OCR).
 */
export function objectiveBoxMode(q: Pick<BankQuestionRef, "objective" | "boxes">): "options" | "letter" | undefined {
  const count = q.boxes?.length ?? 0;
  if (!q.objective?.letters || !count) return;
  if (count === q.objective.optionCount) return "options";
  if (count === 1) return "letter";
}

/** The options a student has chosen on the paper, as option numbers (A is 1). */
export function paperChoices(q: Pick<BankQuestionRef, "objective" | "boxes">, answer: PaperAnswer | undefined) {
  const mode = objectiveBoxMode(q);
  const boxes = answer?.boxes ?? {};
  if (mode === "options") return Object.entries(boxes).filter(([, mark]) => mark).map(([i]) => Number(i) + 1).sort((a, b) => a - b);
  if (mode === "letter") return [...new Set((boxes["0"] ?? "").toUpperCase().split("").map(l => "ABCD".indexOf(l) + 1).filter(n => n > 0))];
  return [];
}

/** The paper's boxes for a set of chosen options. */
export function boxesForChoices(q: Pick<BankQuestionRef, "objective" | "boxes">, choices: readonly number[]): Record<string, string> | undefined {
  const mode = objectiveBoxMode(q);
  if (!choices.length) return undefined;
  if (mode === "options") return Object.fromEntries(choices.map(n => [String(n - 1), "✓"]));
  if (mode === "letter") return { "0": choices.map(n => "ABCD"[n - 1]).join("") };
}
