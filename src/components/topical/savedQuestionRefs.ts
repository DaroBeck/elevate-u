"use client";

import { useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { bankLocalPrefix, readBankBookmarkStore, writeBankBookmarks } from "@/lib/questionBankStorage";

const changed = "elevateu:saved-question-refs-changed";
const empty: readonly string[] = [];
let revision = 0;
let listening = false;
function beginListening() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("storage", e => { if (e.key === null || e.key.startsWith(bankLocalPrefix)) revision++; });
  window.addEventListener(changed, () => { revision++; });
}
const cache = new Map<string, { revision: number; signature: string; ids: readonly string[] }>();
function read(owner: string | null) {
  if (!owner) return empty;
  beginListening();
  const cached = cache.get(owner);
  if (cached?.revision === revision) return cached.ids;
  try {
    const ids = readBankBookmarkStore(localStorage, owner);
    const signature = JSON.stringify(ids);
    const previous = cache.get(owner);
    if (previous?.signature === signature) { previous.revision = revision; return previous.ids; }
    cache.set(owner, { revision, signature, ids });
    return ids;
  } catch { return cache.get(owner)?.ids ?? empty; }
}
function subscribe(listener: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === null || e.key.startsWith(bankLocalPrefix)) listener(); };
  window.addEventListener(changed, listener);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener("storage", storage);
  };
}
export function useSavedQuestionRefs() {
  const owner = useAccountOwner();
  return useSyncExternalStore(subscribe, () => read(owner), () => empty);
}
export function updateSavedQuestionRefs(values: readonly string[], save: boolean, owner: string | null = null) {
  if (!owner) return false;
  try {
    if (!writeBankBookmarks(localStorage, owner, values, save)) return false;
    window.dispatchEvent(new Event(changed));
    return true;
  } catch { return false; }
}
