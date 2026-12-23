"use client";

import { useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { dayKey, parseActivities, type HubActivity } from "@/lib/hubActivity";
import { bankLocalPrefix, bankStorageKey } from "@/lib/questionBankStorage";

const legacyKey = "elevateu:hub-activity:v1";
const ownerPrefix = "elevateu:hub-activity:owner:v1:";
export const ownedActivityKey = (owner: string) => ownerPrefix + encodeURIComponent(owner);
const event = "elevateu:hub-activity";
const empty: HubActivity[] = [];
const cache = new Map<string, { raw: string | null; rows: HubActivity[] }>();
function snapshot(key: string) {
  try {
    const raw = localStorage.getItem(key), previous = cache.get(key);
    if (previous && previous.raw === raw) return previous.rows;
    const rows = parseActivities(raw); cache.set(key, { raw, rows }); return rows;
  } catch { return empty; }
}
const combinedCache = new Map<string, { owned: HubActivity[]; legacy: HubActivity[]; questions: HubActivity[]; data: HubActivity[] }>();
/** Old device-wide focus rows are preserved, but never credited to a signed-in owner or a new reward. */
export function readHubActivity(owner: string | null, includeGuestHistory = false): HubActivity[] {
  if (!owner) return empty;
  const owned = snapshot(ownedActivityKey(owner));
  const legacy = includeGuestHistory && owner === "visitor" ? snapshot(legacyKey) : empty;
  const questions = snapshot(bankStorageKey(owner, "activity"));
  const key = `${owner}:${includeGuestHistory}`;
  const previous = combinedCache.get(key);
  if (previous?.owned === owned && previous.legacy === legacy && previous.questions === questions) return previous.data;
  const data = [...new Map([...legacy.filter(row => row.kind !== "questions"), ...owned.filter(row => row.kind !== "questions"), ...questions].map(row => [row.id, row])).values()];
  combinedCache.set(key, { owned, legacy, questions, data });
  return data;
}
function subscribe(callback: () => void) {
  const change = (e: StorageEvent) => { if (!e.key || e.key === legacyKey || e.key.startsWith(ownerPrefix) || e.key.startsWith(bankLocalPrefix)) callback(); };
  window.addEventListener(event, callback);
  window.addEventListener("storage", change);
  return () => { window.removeEventListener(event, callback); window.removeEventListener("storage", change); };
}
export function useHubActivity() {
  const owner = useAccountOwner();
  return useSyncExternalStore(subscribe, () => readHubActivity(owner, true), () => empty);
}
export function useOwnedHubActivity() {
  const owner = useAccountOwner();
  return useSyncExternalStore(subscribe, () => readHubActivity(owner), () => empty);
}
/** Count one more marked question-bank question towards today, for this owner. */
export function countBankQuestion(at: number, owner: string | null) {
  if (!owner) return;
  const id = `bank:${dayKey(at)}`;
  try {
    const key = bankStorageKey(owner, "activity");
    const old = snapshot(key);
    const today = old.find(item => item.id === id);
    const row: HubActivity = { id, kind: "questions", endedAt: at, seconds: 0, questions: Math.min(500, (today?.questions ?? 0) + 1) };
    localStorage.setItem(key, JSON.stringify([row, ...old.filter(item => item.id !== id)].slice(0, 1000)));
    window.dispatchEvent(new Event(event));
  } catch { /* the score itself is still saved */ }
}
export function saveHubActivity(row: HubActivity, owner: string | null) {
  if (!owner) return false;
  try {
    const key = ownedActivityKey(owner);
    const raw=localStorage.getItem(key),old=snapshot(key);
    if(raw!==null){const original=JSON.parse(raw);if(!Array.isArray(original)||original.length!==old.length)return false;}
    if (old.some(item => item.id === row.id)) return true;
    if(old.length>=2500)return false;
    const next=JSON.stringify([row,...old]);if(next.length>2_000_000||localStorage.getItem(key)!==raw)return false;
    localStorage.setItem(key,next);
    window.dispatchEvent(new Event(event));
    return true;
  } catch { return false; }
}
