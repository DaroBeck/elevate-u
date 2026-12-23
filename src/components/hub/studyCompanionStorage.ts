"use client";
import { useCallback, useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { companionStorageKey, emptyCompanion, parseCompanion, type CompanionState } from "@/lib/studyCompanion";

const changed = "elevateu:study-companion-change";
const cache = new Map<string, { raw: string | null; value: CompanionState }>();
function read(key: string | null): CompanionState {
  if (!key) return emptyCompanion;
  try {
    const raw = localStorage.getItem(key), previous = cache.get(key);
    if (previous && previous.raw === raw) return previous.value;
    const value = parseCompanion(raw);
    cache.set(key, { raw, value });
    return value;
  } catch { return emptyCompanion; }
}
function subscribe(onChange: () => void) {
  window.addEventListener(changed, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(changed, onChange); window.removeEventListener("storage", onChange); };
}
export function useStudyCompanion() {
  const owner = useAccountOwner();
  const key = owner ? companionStorageKey(owner) : null;
  const snapshot = useCallback(() => read(key), [key]);
  const state = useSyncExternalStore(subscribe, snapshot, () => emptyCompanion);
  const update = useCallback((operation: (previous: CompanionState) => CompanionState) => {
    if (!key) return false;
    try {
      // Read the latest value for every operation; don't overwrite a newer
      // history merely because another My Desk tab was open.
      const previous = read(key), value = operation(previous);
      if (previous === value) return true;
      const raw = JSON.stringify(value);
      localStorage.setItem(key, raw);
      cache.set(key, { raw, value });
      window.dispatchEvent(new Event(changed));
      return true;
    } catch { return false; }
  }, [key]);
  return { state, update, owner };
}
