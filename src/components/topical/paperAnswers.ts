"use client";

import { useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { cleanExamMarks } from "@/lib/examDeskWork";
import type { ExamMark } from "../pastpapers/ExamMarkup";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import { bankLocalPrefix, bankOwnerPrefix, bankStorageKey, bankStorageKeys, legacyAnswers, legacyAnswerPrefix,
  markLegacyImported, ownedLegacyBankValue, questionIdIsValid, storageKeys, bankPracticeSubmitted,
  readBankScoreStore, readBankBookmarkStore, hasRetainedLegacyBankData } from "@/lib/questionBankStorage";

/** A finished go at a question, kept when the student starts again. */
type Working = { workingText?: string; workingMarks?: ExamMark[]; workingGrid?: boolean };
export function hasPaperWorking(answer?: Working) { return Boolean(answer?.workingText?.trim() || answer?.workingMarks?.length); }
export type PaperAttempt = Working & { at: number; text?: string; boxes?: Record<string, string>; choices?: number[]; score?: { awarded: number; max: number } };
export type PaperAnswer = Working & { text?: string; extraLines?: number; boxes?: Record<string, string>; choices?: number[]; attempts?: PaperAttempt[]; at: number };

const changed = "elevateu:qbank-answers-changed";
export const MAX_ANSWER_TEXT = 6_000;
type SaveState = "idle" | "saved" | "full" | "unavailable";
const saveStates = new Map<string, SaveState>();
const beforeUnload = (event: BeforeUnloadEvent) => {
  event.preventDefault();
  event.returnValue = "";
};

const empty: Readonly<Record<string, PaperAnswer>> = {};
const pending = new Map<string, PaperAnswer | null>(); // Includes the exact owner in every key.
const answerCache = new Map<string, PaperAnswer>();
let revision = 0;
let listening = false;
function beginListening() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("storage", (event) => {
    if (!event.key || event.key.startsWith(bankLocalPrefix)) revision++;
  });
}
const courseCache = new Map<string, { revision: number; signature: string; values: Readonly<Record<string, PaperAnswer>> }>();
const legacyByOwner = new Map<string, Record<string, PaperAnswer>>();
const migrated = new Set<string>();

/** The course part of a question id (without its attempt scope). */
export function answerShard(id: string) {
  return id.replace(/^try-[a-z0-9-]+:/i, "").match(/^(.*?)-(?:19|20)\d\d-/)?.[1] ?? "other";
}
export const paperAnswerStorageKey = (owner: string, id: string) => bankStorageKey(owner, "answers", answerShard(id) + ":" + encodeURIComponent(id));
const answerOwnerPrefix = (owner: string) => bankStorageKey(owner, "answers") + ":";
const idFromKey = (key: string) => decodeURIComponent(key.slice(key.lastIndexOf(":") + 1));

function setSaveState(owner: string, state: SaveState) {
  revision++;
  saveStates.set(owner, state);
  if (pending.size) window.addEventListener("beforeunload", beforeUnload);
  else window.removeEventListener("beforeunload", beforeUnload);
  window.dispatchEvent(new Event(changed));
}

function boxesFrom(value: unknown) {
  const boxes: Record<string, string> = {};
  if (value && typeof value === "object") for (const [i, mark] of Object.entries(value as Record<string, unknown>)) {
    if (/^\d{1,2}$/.test(i) && typeof mark === "string" && mark.length <= 4) boxes[i] = mark;
  }
  return Object.keys(boxes).length ? boxes : undefined;
}
function choicesFrom(value: unknown) {
  if (!Array.isArray(value)) return;
  const choices = [...new Set(value.filter((n): n is number => Number.isInteger(n) && n > 0 && n <= 100))].sort((a, b) => a - b);
  return choices.length ? choices : undefined;
}
function scoreFrom(value: unknown) {
  if (!value || typeof value !== "object") return;
  const { awarded, max } = value as Record<string, unknown>;
  if (typeof awarded === "number" && typeof max === "number" && Number.isInteger(awarded) && Number.isInteger(max) &&
      awarded >= 0 && max > 0 && awarded <= max && max <= 150) return { awarded, max };
}
function workingFrom(value: Record<string, unknown>): Working {
  const workingText = typeof value.workingText === "string" ? value.workingText.slice(0, MAX_ANSWER_TEXT) : "";
  const workingMarks = cleanExamMarks(value.workingMarks);
  return { ...(workingText ? { workingText } : {}), ...(workingMarks.length ? { workingMarks } : {}), ...(value.workingGrid === true ? { workingGrid:true } : {}) };
}
function attemptFrom(value: unknown): PaperAttempt | undefined {
  if (!value || typeof value !== "object") return;
  const v = value as Record<string, unknown>;
  const score = scoreFrom(v.score);
  const text = typeof v.text === "string" ? v.text.slice(0, MAX_ANSWER_TEXT) : undefined;
  const boxes = boxesFrom(v.boxes);
  const choices = choicesFrom(v.choices);
  const working=workingFrom(v);
  if (!text && !boxes && !choices && !score && !hasPaperWorking(working)) return;
  return { at: typeof v.at === "number" && Number.isFinite(v.at) ? v.at : 0,
    ...working, ...(text ? { text } : {}), ...(boxes ? { boxes } : {}), ...(choices ? { choices } : {}), ...(score ? { score } : {}) };
}
function answerFrom(value: unknown): PaperAnswer | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const v = value as Record<string, unknown>;
  const boxes = boxesFrom(v.boxes);
  const choices = choicesFrom(v.choices);
  const attempts = Array.isArray(v.attempts) ? v.attempts.flatMap(a => attemptFrom(a) ?? []) : [];
  return {
    ...workingFrom(v),
    ...(typeof v.text === "string" && v.text ? { text: v.text.slice(0, MAX_ANSWER_TEXT) } : {}),
    ...(Number.isInteger(v.extraLines) && (v.extraLines as number) > 0 ? { extraLines: Math.min(40, v.extraLines as number) } : {}),
    ...(boxes ? { boxes } : {}), ...(choices ? { choices } : {}), ...(attempts.length ? { attempts } : {}),
    at: typeof v.at === "number" && Number.isFinite(v.at) ? v.at : 0,
  };
}
/** Portable restores use the exact same answer and drawing sanitizers as local storage. */
export function parsePortablePaperAnswer(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value) || !("at" in value) || typeof value.at !== "number" || !Number.isFinite(value.at) || value.at < 0) return;
  return answerFrom(value);
}
function parseLegacy(raw: string): Record<string, PaperAnswer> | undefined {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return;
    const out: Record<string, PaperAnswer> = {};
    for (const [id, record] of Object.entries(value)) {
      const answer = answerFrom(record);
      if (!questionIdIsValid(id) || !answer) return;
      out[id] = answer;
    }
    return out;
  } catch { return; }
}
function mergeAnswer(a: PaperAnswer | undefined, b: PaperAnswer) {
  if (!a) return b;
  const latest = a.at >= b.at ? a : b;
  const attempts = [...(a.attempts ?? []), ...(b.attempts ?? [])];
  const unique = [...new Map(attempts.map(attempt => [JSON.stringify(attempt), attempt])).values()].sort((a, b) => b.at - a.at);
  return { ...latest, ...(unique.length ? { attempts: unique } : {}) };
}
function storedAnswer(key: string) {
  try {
    const raw = localStorage.getItem(key);
    const answer = raw === null ? undefined : answerFrom(JSON.parse(raw));
    if (answer) answerCache.set(key, answer); else answerCache.delete(key);
    return answer;
  } catch { return answerCache.get(key); }
}

/** Migrate only proven-owned legacy values. Keep original bytes for recovery.
 * A failed copy remains readable to that same owner; no other account sees it. */
function migrate(owner: string) {
  if (migrated.has(owner)) return true;
  const readable: Record<string, PaperAnswer> = {};
  let ok = true;
  try {
    for (const key of [legacyAnswers, ...storageKeys(localStorage).filter(k => k.startsWith(legacyAnswerPrefix))]) {
      const raw = ownedLegacyBankValue(localStorage, owner, key);
      if (raw === null) continue;
      const records = parseLegacy(raw);
      if (!records) { ok = false; continue; }
      let copied = true;
      for (const [id, answer] of Object.entries(records)) {
        readable[id] = mergeAnswer(readable[id], answer);
        const scoped = paperAnswerStorageKey(owner, id);
        const merged = mergeAnswer(storedAnswer(scoped), answer);
        try { localStorage.setItem(scoped, JSON.stringify(merged)); answerCache.set(scoped, merged); }
        catch { copied = false; }
      }
      if (copied) {
        try { markLegacyImported(localStorage, owner, key); }
        catch { ok = false; }
      } else ok = false;
    }
  } catch { ok = false; }
  if (ok) { migrated.add(owner); legacyByOwner.delete(owner); }
  else legacyByOwner.set(owner, readable);
  return ok;
}

export function getPaperAnswer(id: string, owner: string | null): PaperAnswer | undefined {
  if (!owner || !questionIdIsValid(id)) return undefined;
  migrate(owner);
  const key = paperAnswerStorageKey(owner, id);
  if (pending.has(key)) {
    try { if (!bankPracticeSubmitted(localStorage, owner, id)) return pending.get(key) ?? undefined; }
    catch { return pending.get(key) ?? undefined; }
  }
  const old = legacyByOwner.get(owner)?.[id];
  const current = storedAnswer(key);
  return old ? mergeAnswer(current, old) : current;
}

function courseSnapshot(owner: string | null, shard: string) {
  if (!owner) return empty;
  beginListening();
  migrate(owner);
  const prefix = bankStorageKey(owner, "answers", shard) + ":";
  const cached = courseCache.get(prefix);
  if (cached?.revision === revision) return cached.values;
  const keys = new Set([...answerCache.keys(), ...pending.keys()].filter(key => key.startsWith(prefix)));
  try {
    for (const key of bankStorageKeys(localStorage, owner, "answers")) if (key.startsWith(prefix)) keys.add(key);
  } catch { /* use same owner's last readable data */ }
  const values: Record<string, PaperAnswer> = {};
  for (const key of keys) {
    try { const id = idFromKey(key); const answer = getPaperAnswer(id, owner); if (answer) values[id] = answer; }
    catch { /* invalid local key */ }
  }
  for (const id of Object.keys(legacyByOwner.get(owner) ?? {})) if (answerShard(id) === shard) {
    const answer = getPaperAnswer(id, owner);
    if (answer) values[id] = answer;
  }
  const signature = JSON.stringify(values);
  const hit = courseCache.get(prefix);
  if (hit?.signature === signature) { hit.revision = revision; return hit.values; }
  courseCache.set(prefix, { revision, signature, values });
  return values;
}

export function paperAnswerBackup(owner: string | null = null) {
  if (!owner) return JSON.stringify({ version: 3, answers: {} }, null, 2);
  migrate(owner);
  revision++; // read current durable records even when no hook was mounted
  const shards = new Set<string>();
  for (const key of [...answerCache.keys(), ...pending.keys()]) {
    if (key.startsWith(answerOwnerPrefix(owner))) {
      try { shards.add(answerShard(idFromKey(key))); } catch { /* malformed local key */ }
    }
  }
  let keys: string[] = [];
  try { keys = bankStorageKeys(localStorage, owner); } catch { /* pending answers remain recoverable */ }
  for (const key of keys) if (key.startsWith(answerOwnerPrefix(owner))) {
    try { shards.add(answerShard(idFromKey(key))); } catch { /* malformed local key */ }
  }
  for (const id of Object.keys(legacyByOwner.get(owner) ?? {})) shards.add(answerShard(id));
  const answers = Object.assign({}, ...[...shards].map(shard => courseSnapshot(owner, shard)));
  const records: Record<string, unknown> = {};
  for (const key of keys) {
    const relative = key.slice(bankOwnerPrefix(owner).length);
    if (relative.startsWith("answers:") || relative.startsWith("legacy-imported:") || relative.startsWith("legacy-provenance:")) continue;
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) records[relative] = JSON.parse(raw);
    } catch { /* malformed unrelated record */ }
  }
  let scores = {}, sessionScores = {}, bookmarks: string[] = [];
  try {
    scores = readBankScoreStore(localStorage, owner, "scores");
    sessionScores = readBankScoreStore(localStorage, owner, "session-scores");
    bookmarks = readBankBookmarkStore(localStorage, owner);
  } catch { /* retain every readable record */ }
  const unsavedDrafts = Object.fromEntries([...pending.entries()].filter(([key]) => key.startsWith(answerOwnerPrefix(owner)))
    .map(([key, value]) => [idFromKey(key), value]));
  return JSON.stringify({ version: 3, answers, scores, sessionScores, bookmarks, records, unsavedDrafts }, null, 2);
}

function subscribe(fn: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === null || e.key.startsWith(bankLocalPrefix)) fn(); };
  window.addEventListener("storage", storage);
  window.addEventListener(changed, fn);
  return () => { window.removeEventListener("storage", storage); window.removeEventListener(changed, fn); };
}

/** Every saved answer of the course a question id belongs to, for this owner. */
export function usePaperAnswers(id: string) {
  const owner = useAccountOwner();
  const shard = answerShard(id);
  return useSyncExternalStore(subscribe, () => courseSnapshot(owner, shard), () => empty);
}
export function usePaperAnswerSaveState() {
  const owner = useAccountOwner();
  return useSyncExternalStore<SaveState>(subscribe, () => owner ? saveStates.get(owner) ?? "idle" : "idle", () => "idle");
}
export function useRetainedLegacyBankData() {
  const owner = useAccountOwner();
  return useSyncExternalStore(subscribe, () => {
    try { return Boolean(owner && hasRetainedLegacyBankData(localStorage, owner)); }
    catch { return false; }
  }, () => false);
}

const isEmpty = (a: PaperAnswer) => !a.text?.trim() && !a.extraLines && !Object.keys(a.boxes ?? {}).length &&
  !a.choices?.length && !a.attempts?.length && !hasPaperWorking(a) && !a.workingGrid;

function flushPaperAnswers(owner: string, keys: readonly string[]) {
  if (!keys.length) return true;
  if (!migrate(owner)) { setSaveState(owner, "unavailable"); return false; }
  let failure: "full" | "unavailable" | undefined;
  for (const key of keys) {
    const value = pending.get(key);
    try {
      // A stale tab cannot overwrite a submitted practice answer. Retain its
      // separate unsaved draft in the backup but not in the durable record.
      if (bankPracticeSubmitted(localStorage, owner, idFromKey(key))) { failure ??= "unavailable"; continue; }
      if (value) { localStorage.setItem(key, JSON.stringify(value)); answerCache.set(key, value); }
      else { localStorage.removeItem(key); answerCache.delete(key); }
      pending.delete(key);
    } catch (error) {
      failure ??= error instanceof Error && error.name === "QuotaExceededError" ? "full" : "unavailable";
    }
  }
  const remaining = [...pending.keys()].some(key => key.startsWith(answerOwnerPrefix(owner)));
  setSaveState(owner, failure ?? (remaining ? saveStates.get(owner) === "full" ? "full" : "unavailable" : "saved"));
  return failure === undefined;
}
export function retryPaperAnswerSave(owner: string | null = null, attemptId?: string) {
  if (!owner) return false;
  const keys = [...pending.keys()].filter(key => key.startsWith(answerOwnerPrefix(owner)) &&
    (!attemptId || idFromKey(key).startsWith(attemptId + ":")));
  return flushPaperAnswers(owner, keys);
}

/** Each question has its own record, without a growing per-course byte cap.
 * On real browser quota failure, keep the draft in this owner's memory. */
export function writePaperAnswer(id: string, change: Partial<Omit<PaperAnswer, "at">> | null, owner: string | null = null) {
  if (!owner || !questionIdIsValid(id)) return false;
  try { if (bankPracticeSubmitted(localStorage, owner, id)) return false; } catch { /* retry will not persist without checking submission state */ }
  const current = getPaperAnswer(id, owner);
  const next = change === null ? undefined : { ...current, ...change, at: Date.now() };
  if (next?.text) next.text = next.text.slice(0, MAX_ANSWER_TEXT);
  if (next?.workingText) next.workingText = next.workingText.slice(0, MAX_ANSWER_TEXT);
  if (next?.workingMarks) next.workingMarks = cleanExamMarks(next.workingMarks);
  for (const field of ["text", "extraLines", "boxes", "choices", "attempts", "workingText", "workingMarks", "workingGrid"] as const)
    if (next && next[field] === undefined) delete next[field];
  const key = paperAnswerStorageKey(owner, id);
  pending.set(key, next && !isEmpty(next) ? next : null);
  return flushPaperAnswers(owner, [key]);
}

export function startNewAttempt(id: string, score?: { awarded: number; max: number }, at = Date.now(), owner: string | null = null) {
  if (!owner) return false;
  const current = getPaperAnswer(id, owner);
  const attempt = attemptFrom({ at, text: current?.text, boxes: current?.boxes, choices: current?.choices, workingText:current?.workingText, workingMarks:current?.workingMarks, workingGrid:current?.workingGrid, score });
  const attempts = [...(attempt ? [attempt] : []), ...(current?.attempts ?? [])];
  return writePaperAnswer(id, { text: undefined, boxes: undefined, choices: undefined, extraLines: undefined, workingText:undefined, workingMarks:undefined, workingGrid:undefined, attempts: attempts.length ? attempts : undefined }, owner);
}

/** Forget one previous attempt, only on the active owner's sheet. */
export function removeAttempt(id: string, at: number, owner: string | null = null) {
  if (!owner) return false;
  const current = getPaperAnswer(id, owner);
  const attempts = (current?.attempts ?? []).filter(a => a.at !== at);
  return writePaperAnswer(id, { attempts: attempts.length ? attempts : undefined }, owner);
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
