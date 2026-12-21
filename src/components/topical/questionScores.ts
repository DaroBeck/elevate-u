"use client";

import { useSyncExternalStore } from "react";
import { countBankQuestion } from "@/components/hub/hubActivityStorage";
import { bankScoreStorageKey as key, bankScoresChanged as eventName, parseBankScores, mergeBankScores, type BankQuestionScore } from "@/lib/questionBankMarks";

const sessionKey = "elevateu:question-session-scores:v1";
const empty: Readonly<Record<string,BankQuestionScore>> = {};
let previous: string | null = null;
let saved = empty;

function read() {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== previous) { previous = raw; saved = parseBankScores(raw); }
  } catch { /* Don't drop the last readable scores. */ }
  return saved;
}
let previousSession: string | null = null;
let previousSolo = empty;
let combined = empty;
function readCombined() {
  const solo = read();
  try {
    const raw = localStorage.getItem(sessionKey);
    if (solo !== previousSolo || raw !== previousSession) {
      previousSolo = solo;
      previousSession = raw;
      combined = mergeBankScores(solo, parseBankScores(raw));
    }
  } catch { return solo; }
  return combined;
}
function subscribe(fn: () => void) {
  const storage = (e:StorageEvent) => { if (e.key === key || e.key === sessionKey || e.key === null) fn(); };
  window.addEventListener("storage",storage);
  window.addEventListener(eventName,fn);
  return () => {
    window.removeEventListener("storage",storage);
    window.removeEventListener(eventName,fn);
  };
}
export function useQuestionScores(includeCompletedSessions = true) {
  return useSyncExternalStore(subscribe, includeCompletedSessions ? readCombined : read, () => empty);
}
export function recordCompletedQuestionSession(scores: Readonly<Record<string, BankQuestionScore | undefined>>, at = Date.now()) {
  const marked = Object.entries(scores).filter((entry): entry is [string, BankQuestionScore] => Boolean(entry[1]));
  if (!marked.length) return true;
  try {
    const current = parseBankScores(localStorage.getItem(sessionKey));
    const next = mergeBankScores(current, Object.fromEntries(marked.map(([id, value]) => [id, { ...value, at }])));
    if (Object.keys(next).length > 750) return false;
    localStorage.setItem(sessionKey, JSON.stringify(next));
    window.dispatchEvent(new Event(eventName));
    marked.forEach(() => countBankQuestion(at));
    return true;
  } catch { return false; }
}
export function writeQuestionScore(id:string, value:BankQuestionScore | undefined) {
  const data = {...read()};
  const at = Date.now();
  if (value) data[id] = { ...value, at };
  else delete data[id];
  if (Object.keys(data).length > 750) return false;
  try {
    localStorage.setItem(key,JSON.stringify(data));
    window.dispatchEvent(new Event(eventName));
    if (value) countBankQuestion(at);
    return true;
  } catch { return false; }
}
