"use client";

import { useSyncExternalStore } from "react";

const key = "elevateu:saved-question-refs:v1";
const changed = "elevateu:saved-question-refs-changed";
const empty: readonly string[] = [];
let previous: string | null = null;
let ids = empty;
function read() {
  try {
    const raw = localStorage.getItem(key);
    if (previous === raw) return ids;
    const stored: unknown = JSON.parse(raw ?? "[]");
    ids = Array.isArray(stored) ? stored.filter((value): value is string =>
      typeof value === "string" && /^[a-z0-9_.:-]{1,150}$/i.test(value)).slice(0, 500) : empty;
    previous = raw;
  } catch { /* Readable data remains available when storage is unavailable. */ }
  return ids;
}
function subscribe(listener: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === key || e.key === null) listener(); };
  window.addEventListener(changed, listener);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener("storage", storage);
  };
}
export function useSavedQuestionRefs() { return useSyncExternalStore(subscribe, read, () => empty); }

export function updateSavedQuestionRefs(values: readonly string[], save: boolean) {
  const set = new Set(read());
  for (const id of values) {
    if (save) set.add(id);
    else set.delete(id);
  }
  if (set.size > 500) return false;
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
    window.dispatchEvent(new Event(changed));
    return true;
  } catch { return false; }
}
