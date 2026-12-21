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
// Account sync takes values up to 200,000 characters: leave room without evicting existing work.
export const MAX_LENGTH = 150_000;
export const MAX_ANSWER_TEXT = 6_000;

type SaveState = "idle" | "saved" | "full" | "unavailable";
let saveState: SaveState = "idle";
const beforeUnload = (event: BeforeUnloadEvent) => {
  event.preventDefault();
  event.returnValue = "";
};

function setSaveState(state: SaveState) {
  saveState = state;
  if (state === "full" || state === "unavailable") window.addEventListener("beforeunload", beforeUnload);
  else window.removeEventListener("beforeunload", beforeUnload);
  window.dispatchEvent(new Event(changed));
}

const pendingByShard = new Map<string, Record<string, PaperAnswer | null>>();
const draftCache = new Map<string, { saved: Readonly<Record<string, PaperAnswer>>; pending: Record<string, PaperAnswer | null>; data: Readonly<Record<string, PaperAnswer>> }>();
const empty: Readonly<Record<string, PaperAnswer>> = {};
const cache = new Map<string, { raw: string | null; data: Readonly<Record<string, PaperAnswer>> }>();

/** The course part of a question id ("gcse-chemistry-aqa-2024-june-…" → "gcse-chemistry-aqa"). */
export function answerShard(id: string) {
  return id.replace(/^try-[a-z0-9-]+:/i, "").match(/^(.*?)-(?:19|20)\d\d-/)?.[1] ?? "other";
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
      if (!/^[a-z0-9_.:-]{1,200}$/i.test(id) || !value || typeof value !== "object") continue;
      const v = value as Record<string, unknown>;
      const boxes = boxesFrom(v.boxes);
      const attempts = Array.isArray(v.attempts) ? v.attempts.flatMap(a => attemptFrom(a) ?? []) : [];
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

/** Merge by newest write and remove the legacy key only after every shard is durable. */
let migrated = false;
let legacyRaw: string | null = null;
let legacyAnswers: Readonly<Record<string, PaperAnswer>> = {};
function migrate() {
  if (migrated) return true;
  try {
    const raw = localStorage.getItem(legacyKey);
    if (raw === null) { migrated = true; return true; }
    if (raw !== legacyRaw) {
      legacyRaw = raw;
      legacyAnswers = parse(raw);
      draftCache.clear();
    }
    const decoded: unknown = JSON.parse(raw);
    if (!decoded || typeof decoded !== "object" || Array.isArray(decoded) ||
        Object.keys(decoded).length !== Object.keys(legacyAnswers).length) return false;
    const shards = new Map<string, Record<string, PaperAnswer>>();
    for (const [id, answer] of Object.entries(legacyAnswers)) {
      const shard = answerShard(id);
      const data = shards.get(shard) ?? parse(localStorage.getItem(keyFor(shard)));
      if (!data[id] || answer.at > data[id].at) data[id] = answer;
      shards.set(shard, data);
    }
    const writes = [...shards].map(([shard, data]) => [keyFor(shard), JSON.stringify(data)]);
    if (writes.some(([, value]) => value.length > MAX_LENGTH)) return false;
    for (const [key, value] of writes) localStorage.setItem(key, value);
    localStorage.removeItem(legacyKey);
    migrated = true;
    legacyAnswers = {};
    draftCache.clear();
    return true;
  } catch { return false; }
}

function read(shard: string) {
  try {
    const raw = localStorage.getItem(keyFor(shard));
    const hit = cache.get(shard);
    if (hit && hit.raw === raw) return hit.data;
    const data = parse(raw);
    cache.set(shard, { raw, data });
    return data;
  } catch { return cache.get(shard)?.data ?? empty; }
}

function draftSnapshot(shard: string) {
  if (!migrated && legacyRaw === null) migrate();
  const saved = read(shard);
  const pending = pendingByShard.get(shard) ?? noPending;
  if (!Object.keys(pending).length && migrated) return saved;
  const hit = draftCache.get(shard);
  if (hit?.saved === saved && hit.pending === pending) return hit.data;
  const data = { ...saved };
  for (const [id, answer] of Object.entries(legacyAnswers)) {
    if (answerShard(id) === shard && (!data[id] || answer.at > data[id].at)) data[id] = answer;
  }
  for (const [id, answer] of Object.entries(pending)) {
    if (answer === null) delete data[id]; else data[id] = answer;
  }
  draftCache.set(shard, { saved, pending, data });
  return data;
}
const noPending: Record<string, PaperAnswer | null> = {};

export function paperAnswerBackup() {
  if (!migrated && legacyRaw === null) migrate();
  const shards = new Set([...cache.keys(), ...pendingByShard.keys(), ...Object.keys(legacyAnswers).map(answerShard)]);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) shards.add(key.slice(prefix.length));
    }
  } catch { /* Export all readable answers. */ }
  const answers = Object.assign({}, ...[...shards].map(draftSnapshot));
  return JSON.stringify({ version: 2, answers, ...(legacyRaw && !migrated ? { legacyBackup: legacyRaw } : {}) }, null, 2);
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
  return useSyncExternalStore(subscribe, () => { if (!migrated && legacyRaw === null) migrate(); return draftSnapshot(shard); }, () => empty);
}

const isEmpty = (a: PaperAnswer) => !a.text?.trim() && !a.extraLines && !Object.keys(a.boxes ?? {}).length && !a.attempts?.length;

export function usePaperAnswerSaveState() {
  return useSyncExternalStore<SaveState>(subscribe, () => saveState, () => "idle");
}

export function retryPaperAnswerSave() {
  if (!pendingByShard.size) return true;
  if (!migrated && !migrate()) { setSaveState("unavailable"); return false; }
  let failure: "full" | "unavailable" | undefined;
  for (const shard of pendingByShard.keys()) {
    const json = JSON.stringify(draftSnapshot(shard));
    if (json.length > MAX_LENGTH) { failure = "full"; continue; }
    try { localStorage.setItem(keyFor(shard), json); pendingByShard.delete(shard); }
    catch { failure ??= "unavailable"; }
  }
  setSaveState(failure ?? "saved");
  return failure === undefined;
}

/** Change one question's answer; `undefined` fields are removed. Returns false if this browser can't save. */
export function writePaperAnswer(id: string, change: Partial<Omit<PaperAnswer, "at">> | null) {
  const shard = answerShard(id);
  const data = draftSnapshot(shard);
  const next = change === null ? undefined : { ...data[id], ...change, at: Date.now() };
  if (next?.text) next.text = next.text.slice(0, MAX_ANSWER_TEXT);
  for (const field of ["text", "extraLines", "boxes", "attempts"] as const) if (next && next[field] === undefined) delete next[field];
  pendingByShard.set(shard, { ...pendingByShard.get(shard), [id]: next && !isEmpty(next) ? next : null });
  return retryPaperAnswerSave();
}

/**
 * Put a question's current answer (with its mark, if it had one) at the top of its
 * previous attempts and clear the sheet for a fresh go. Nothing is kept when the
 * sheet was blank and unmarked.
 */
export function startNewAttempt(id: string, score?: { awarded: number; max: number }, at = Date.now()) {
  const shard = answerShard(id);
  const current = draftSnapshot(shard)[id];
  const attempt = attemptFrom({ at, text: current?.text, boxes: current?.boxes, score });
  const attempts = [...(attempt ? [attempt] : []), ...(current?.attempts ?? [])];
  return writePaperAnswer(id, { text: undefined, boxes: undefined, extraLines: undefined, attempts: attempts.length ? attempts : undefined });
}

/** Forget one previous attempt. */
export function removeAttempt(id: string, at: number) {
  const current = draftSnapshot(answerShard(id))[id];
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
