"use client";

import { useSyncExternalStore } from "react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";

/** A finished go at a question, kept when the student starts again. */
export type PaperAttempt = { at: number; text?: string; boxes?: Record<string, string>; score?: { awarded: number; max: number } };

/**
 * What a student wrote on a question bank sheet: typed answer lines, extra lines
 * they asked for, what they put in the paper's own answer boxes (a tick, or a
 * letter or number), and their previous attempts. Kept in this browser under
 * `elevateu:` keys, one per course, so a signed-in student's answers follow them
 * to their other devices.
 */
export type PaperAnswer = { text?: string; extraLines?: number; boxes?: Record<string, string>; attempts?: PaperAttempt[]; at: number };

const prefix = "elevateu:qbank-answers:v2:";
const legacyKey = "elevateu:qbank-answers:v1";
const changed = "elevateu:qbank-answers-changed";
// Account sync takes values up to 200,000 characters: leave room, dropping the oldest answers first.
const MAX_LENGTH = 150_000;
export const MAX_ANSWER_TEXT = 6_000;
export const MAX_ATTEMPTS = 6;
const empty: Readonly<Record<string, PaperAnswer>> = {};
const cache = new Map<string, { raw: string | null; data: Readonly<Record<string, PaperAnswer>> }>();

/** The course part of a question id ("gcse-chemistry-aqa-2024-june-…" → "gcse-chemistry-aqa"). */
export function answerShard(id: string) {
  return id.match(/^(.*?)-(?:19|20)\d\d-/)?.[1] ?? "other";
}
const keyFor = (shard: string) => prefix + shard;

function boxesFrom(value: unknown) {
  const boxes: Record<string, string> = {};
  if (value && typeof value === "object") for (const [i, mark] of Object.entries(value as Record<string, unknown>)) {
    if (/^\d{1,2}$/.test(i) && typeof mark === "string" && mark.length <= 4) boxes[i] = mark;
  }
  return Object.keys(boxes).length ? boxes : undefined;
}

function attemptFrom(value: unknown): PaperAttempt | undefined {
  if (!value || typeof value !== "object") return;
  const v = value as Record<string, unknown>;
  const s = v.score as Record<string, unknown> | undefined;
  const score = s && Number.isInteger(s.awarded) && Number.isInteger(s.max) ? { awarded: s.awarded as number, max: s.max as number } : undefined;
  const text = typeof v.text === "string" ? v.text.slice(0, MAX_ANSWER_TEXT) : undefined;
  const boxes = boxesFrom(v.boxes);
  if (!text && !boxes && !score) return;
  return { at: typeof v.at === "number" ? v.at : 0, ...(text ? { text } : {}), ...(boxes ? { boxes } : {}), ...(score ? { score } : {}) };
}

function parse(raw: string | null): Record<string, PaperAnswer> {
  try {
    const data: unknown = JSON.parse(raw ?? "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const out: Record<string, PaperAnswer> = {};
    for (const [id, value] of Object.entries(data as Record<string, unknown>)) {
      if (!/^[a-z0-9_.:-]{1,150}$/i.test(id) || !value || typeof value !== "object") continue;
      const v = value as Record<string, unknown>;
      const boxes = boxesFrom(v.boxes);
      const attempts = Array.isArray(v.attempts) ? v.attempts.flatMap(a => attemptFrom(a) ?? []).slice(0, MAX_ATTEMPTS) : [];
      out[id] = {
        ...(typeof v.text === "string" && v.text ? { text: v.text.slice(0, MAX_ANSWER_TEXT) } : {}),
        ...(Number.isInteger(v.extraLines) && (v.extraLines as number) > 0 ? { extraLines: Math.min(40, v.extraLines as number) } : {}),
        ...(boxes ? { boxes } : {}),
        ...(attempts.length ? { attempts } : {}),
        at: typeof v.at === "number" ? v.at : 0,
      };
    }
    return out;
  } catch { return {}; }
}

/** Answers saved before they were kept per course move to their course's key, once. */
function migrate() {
  try {
    const raw = localStorage.getItem(legacyKey);
    if (raw === null) return;
    const old = parse(raw);
    const shards = new Map<string, Record<string, PaperAnswer>>();
    for (const [id, answer] of Object.entries(old)) {
      const shard = answerShard(id);
      shards.set(shard, { ...(shards.get(shard) ?? parse(localStorage.getItem(keyFor(shard)))), [id]: answer });
    }
    for (const [shard, data] of shards) localStorage.setItem(keyFor(shard), JSON.stringify(data));
    localStorage.removeItem(legacyKey);
  } catch { /* Leave the old answers where they are. */ }
}

let migrated = false;
function read(shard: string) {
  if (!migrated) { migrated = true; migrate(); }
  try {
    const raw = localStorage.getItem(keyFor(shard));
    const hit = cache.get(shard);
    if (hit && hit.raw === raw) return hit.data;
    const data = parse(raw);
    cache.set(shard, { raw, data });
    return data;
  } catch { return cache.get(shard)?.data ?? empty; }
}

function subscribe(fn: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === null || e.key.startsWith(prefix)) fn(); };
  window.addEventListener("storage", storage);
  window.addEventListener(changed, fn);
  return () => { window.removeEventListener("storage", storage); window.removeEventListener(changed, fn); };
}

/** Every saved answer of the course a question id belongs to. */
export function usePaperAnswers(id: string) {
  const shard = answerShard(id);
  return useSyncExternalStore(subscribe, () => read(shard), () => empty);
}

const isEmpty = (a: PaperAnswer) => !a.text?.trim() && !a.extraLines && !Object.keys(a.boxes ?? {}).length && !a.attempts?.length;

function save(shard: string, data: Record<string, PaperAnswer>, keep: string) {
  let json = JSON.stringify(data);
  if (json.length > MAX_LENGTH) {
    const oldest = Object.entries(data).filter(([other]) => other !== keep).sort((a, b) => a[1].at - b[1].at);
    while (json.length > MAX_LENGTH && oldest.length) { delete data[oldest.shift()![0]]; json = JSON.stringify(data); }
  }
  try {
    localStorage.setItem(keyFor(shard), json);
    window.dispatchEvent(new Event(changed));
    return true;
  } catch { return false; }
}

/** Change one question's answer; `undefined` fields are removed. Returns false if this browser can't save. */
export function writePaperAnswer(id: string, change: Partial<Omit<PaperAnswer, "at">> | null) {
  const shard = answerShard(id);
  const data = { ...read(shard) };
  const next = change === null ? undefined : { ...data[id], ...change, at: Date.now() };
  if (next?.text) next.text = next.text.slice(0, MAX_ANSWER_TEXT);
  for (const field of ["text", "extraLines", "boxes", "attempts"] as const) if (next && next[field] === undefined) delete next[field];
  if (!next || isEmpty(next)) delete data[id]; else data[id] = next;
  return save(shard, data, id);
}

/**
 * Put a question's current answer (with its mark, if it had one) at the top of its
 * previous attempts and clear the sheet for a fresh go. Nothing is kept when the
 * sheet was blank and unmarked.
 */
export function startNewAttempt(id: string, score?: { awarded: number; max: number }, at = Date.now()) {
  const shard = answerShard(id);
  const current = read(shard)[id];
  const attempt = attemptFrom({ at, text: current?.text, boxes: current?.boxes, score });
  const attempts = [...(attempt ? [attempt] : []), ...(current?.attempts ?? [])].slice(0, MAX_ATTEMPTS);
  return writePaperAnswer(id, { text: undefined, boxes: undefined, extraLines: undefined, attempts: attempts.length ? attempts : undefined });
}

/** Forget one previous attempt. */
export function removeAttempt(id: string, at: number) {
  const current = read(answerShard(id))[id];
  const attempts = (current?.attempts ?? []).filter(a => a.at !== at);
  return writePaperAnswer(id, { attempts: attempts.length ? attempts : undefined });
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
export function paperChoices(q: Pick<BankQuestionRef, "objective" | "boxes">, answer: Pick<PaperAnswer, "boxes"> | undefined) {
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
