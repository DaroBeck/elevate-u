"use client";

import { useSyncExternalStore } from "react";
import { parseBankScores, type BankQuestionScore } from "@/lib/questionBankMarks";

const key = "elevateu:question-scores:v1";
const eventName = "elevateu:question-scores-changed";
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
function subscribe(fn: () => void) {
  const storage = (e:StorageEvent) => { if (e.key === key || e.key === null) fn(); };
  window.addEventListener("storage",storage);
  window.addEventListener(eventName,fn);
  return () => {
    window.removeEventListener("storage",storage);
    window.removeEventListener(eventName,fn);
  };
}
export function useQuestionScores() { return useSyncExternalStore(subscribe,read,()=>empty); }
export function writeQuestionScore(id:string, value:BankQuestionScore | undefined) {
  const data = {...read()};
  if (value) data[id] = value;
  else delete data[id];
  if (Object.keys(data).length > 750) return false;
  try {
    localStorage.setItem(key,JSON.stringify(data));
    window.dispatchEvent(new Event(eventName));
    return true;
  } catch { return false; }
}
