"use client";

import { useSyncExternalStore } from "react";
import { dayKey, parseActivities, type HubActivity } from "@/lib/hubActivity";

const key = "elevateu:hub-activity:v1";
const event = "elevateu:hub-activity";
const empty: HubActivity[] = [];
let lastRaw: string | null = null;
let last = empty;

function snapshot() {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== lastRaw) { lastRaw = raw; last = parseActivities(raw); }
  } catch { return empty; }
  return last;
}
function subscribe(callback: () => void) {
  const change = (e: StorageEvent) => { if (!e.key || e.key === key) callback(); };
  window.addEventListener(event, callback);
  window.addEventListener("storage", change);
  return () => { window.removeEventListener(event, callback); window.removeEventListener("storage", change); };
}
export function useHubActivity() { return useSyncExternalStore(subscribe, snapshot, () => empty); }
/** Count one more marked question-bank question towards today (one row per day). */
export function countBankQuestion(at: number) {
  const id = `bank:${dayKey(at)}`;
  try {
    const old = snapshot();
    const today = old.find(item => item.id === id);
    const row: HubActivity = { id, kind: "questions", endedAt: at, seconds: 0, questions: Math.min(500, (today?.questions ?? 0) + 1) };
    const raw = JSON.stringify([row, ...old.filter(item => item.id !== id)].slice(0, 1000));
    localStorage.setItem(key, raw);
    lastRaw = raw;
    last = parseActivities(raw);
    window.dispatchEvent(new Event(event));
  } catch { /* the score itself is still saved */ }
}
export function saveHubActivity(row: HubActivity) {
  try {
    const old = snapshot();
    if (old.some(item => item.id === row.id)) return true;
    const raw = JSON.stringify([row, ...old].slice(0, 1000));
    localStorage.setItem(key, raw);
    lastRaw = raw;
    last = parseActivities(raw);
    window.dispatchEvent(new Event(event));
    return true;
  } catch { return false; }
}
