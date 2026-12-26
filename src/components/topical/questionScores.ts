"use client";

import { useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { countBankQuestion } from "@/components/hub/hubActivityStorage";
import { bankScoresChanged as eventName, mergeBankScores, type BankQuestionScore } from "@/lib/questionBankMarks";
import { bankLocalPrefix, readBankScoreStore, writeBankScores } from "@/lib/questionBankStorage";

const empty: Readonly<Record<string, BankQuestionScore>> = {};
let revision = 0;
let listening = false;
function beginListening() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("storage", e => { if (e.key === null || e.key.startsWith(bankLocalPrefix)) revision++; });
  window.addEventListener(eventName, () => { revision++; });
}
type Snapshot = { revision: number; signature: string; scores: Readonly<Record<string, BankQuestionScore>> };
const cache = new Map<string, Snapshot>();
function read(owner: string | null, includeCompleted: boolean) {
  if (!owner) return empty;
  beginListening();
  const key = owner + ":" + includeCompleted;
  const cached = cache.get(key);
  if (cached?.revision === revision) return cached.scores;
  try {
    const solo = readBankScoreStore(localStorage, owner, "scores");
    const data = includeCompleted ? mergeBankScores(solo, readBankScoreStore(localStorage, owner, "session-scores")) : solo;
    const signature = JSON.stringify(data);
    const prior = cache.get(key);
    if (prior?.signature === signature) { prior.revision = revision; return prior.scores; }
    cache.set(key, { revision, signature, scores: data });
    return data;
  } catch { return cache.get(key)?.scores ?? empty; }
}
function subscribe(fn: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === null || e.key.startsWith(bankLocalPrefix)) fn(); };
  window.addEventListener("storage", storage);
  window.addEventListener(eventName, fn);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(eventName, fn);
  };
}
export function useQuestionScores(includeCompletedSessions = true) {
  const owner = useAccountOwner();
  return useSyncExternalStore(subscribe, () => read(owner, includeCompletedSessions), () => empty);
}
export function recordCompletedQuestionSession(scores: Readonly<Record<string, BankQuestionScore | undefined>>, at = Date.now(), owner: string | null = null) {
  if (!owner) return false;
  const marked = Object.entries(scores).filter((entry): entry is [string, BankQuestionScore] => Boolean(entry[1]));
  if (!marked.length) return true;
  try {
    const current = readBankScoreStore(localStorage, owner, "session-scores");
    const changes = Object.fromEntries(marked.filter(([id]) => (current[id]?.at ?? 0) <= at)
      .map(([id, value]) => [id, { ...value, at }]));
    if (!writeBankScores(localStorage, owner, "session-scores", changes)) return false;
    window.dispatchEvent(new Event(eventName));
    marked.filter(([id]) => (current[id]?.at ?? 0) < at).forEach(() => countBankQuestion(at, owner));
    return true;
  } catch { return false; }
}
export function writeQuestionScore(id: string, value: BankQuestionScore | undefined, owner: string | null = null) {
  if (!owner) return false;
  const at = Date.now();
  try {
    const existing = readBankScoreStore(localStorage, owner, "scores")[id];
    if (!writeBankScores(localStorage, owner, "scores", { [id]: value ? { ...value, at } : undefined })) return false;
    window.dispatchEvent(new Event(eventName));
    if (value && !existing) countBankQuestion(at, owner);
    return true;
  } catch { return false; }
}
