"use client";

import { useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { dayKey, parseActivities, type HubActivity } from "@/lib/hubActivity";
import { bankLocalPrefix, bankStorageKey } from "@/lib/questionBankStorage";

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
const combinedCache = new Map<string, { base: HubActivity[]; raw: string | null; data: HubActivity[] }>();
function profileSnapshot(owner: string | null) {
  const all = snapshot();
  // Legacy question counts have no verified owner. Preserve them in their old
  // store, never attach them to a different student's totals.
  const raw = owner ? readProfileActivity(owner) : null;
  const cacheKey = owner ?? "";
  const cached = combinedCache.get(cacheKey);
  if (cached?.base === all && cached.raw === raw) return cached.data;
  const data = [...all.filter(row => row.kind !== "questions"), ...parseActivities(raw)];
  combinedCache.set(cacheKey, { base: all, raw, data });
  return data;
}
function readProfileActivity(owner: string) {
  try { return localStorage.getItem(bankStorageKey(owner, "activity")); }
  catch { return null; }
}
function subscribe(callback: () => void) {
  const change = (e: StorageEvent) => { if (!e.key || e.key === key || e.key.startsWith(bankLocalPrefix)) callback(); };
  window.addEventListener(event, callback);
  window.addEventListener("storage", change);
  return () => { window.removeEventListener(event, callback); window.removeEventListener("storage", change); };
}
export function useHubActivity() {
  const owner = useAccountOwner();
  return useSyncExternalStore(subscribe, () => profileSnapshot(owner), () => empty);
}
/** Count one more marked question-bank question towards today, for this owner. */
export function countBankQuestion(at: number, owner: string | null) {
  if (!owner) return;
  const id = `bank:${dayKey(at)}`;
  try {
    const old = parseActivities(readProfileActivity(owner));
    const today = old.find(item => item.id === id);
    const row: HubActivity = { id, kind: "questions", endedAt: at, seconds: 0, questions: Math.min(500, (today?.questions ?? 0) + 1) };
    localStorage.setItem(bankStorageKey(owner, "activity"), JSON.stringify([row, ...old.filter(item => item.id !== id)].slice(0, 1000)));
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
