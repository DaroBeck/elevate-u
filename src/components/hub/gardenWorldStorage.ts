"use client";

import { useEffect, useSyncExternalStore } from "react";
import { initialWorld, gardenWorldStorageKey, parseGardenWorld, gardenEvidence, gardenForestHistory, retainGardenInventory, type GardenWorld } from "@/lib/gardenWorld";

import { rewardInventory } from "@/lib/studyRewards";
import { useStudyRewards } from "./studyRewardsStorage";
import type { HubActivity } from "@/lib/hubActivity";
import type { StudySubject } from "@/lib/studyWorkspace";

const eventName = "elevateu:garden-world-change";
const cache = new Map<string, { raw: string | null; value: GardenWorld }>();

export function gardenWorldSnapshot(owner: string | null): GardenWorld {
  if (!owner) return initialWorld;
  try {
    const key = gardenWorldStorageKey(owner);
    const raw = localStorage.getItem(key);
    const cached = cache.get(owner);
    if (cached && cached.raw === raw) return cached.value;
    const value = parseGardenWorld(raw);
    cache.set(owner, { raw, value });
    return value;
  } catch { return initialWorld; }
}
function subscribe(callback: () => void) {
  const storage = (e: StorageEvent) => { if (!e.key || e.key.startsWith("elevateu:garden-world:v1:")) callback(); };
  window.addEventListener("storage", storage);
  window.addEventListener(eventName, callback);
  return () => { window.removeEventListener("storage", storage); window.removeEventListener(eventName, callback); };
}
export function useGardenWorld(owner: string | null) {
  return useSyncExternalStore(subscribe, () => gardenWorldSnapshot(owner), () => initialWorld);
}
export function saveGardenWorld(owner: string | null, next: (old: GardenWorld) => GardenWorld) {
  if (!owner) return false;
  try {
    const old = gardenWorldSnapshot(owner), value = next(old);
    const raw = JSON.stringify(value), key = gardenWorldStorageKey(owner);
    if (raw === localStorage.getItem(key)) return true;
    localStorage.setItem(key, raw);
    cache.set(owner, { raw, value });
    window.dispatchEvent(new Event(eventName));
    return true;
  } catch { return false; }
}

/** Observe owned study progress from any Student Hub page, not just the Garden. */
export function useCaptureGardenEvidence(owner: string | null, rows: readonly HubActivity[], now: number, subjects: readonly StudySubject[], historyRows: readonly HubActivity[] = rows) {
  const ledger = useStudyRewards(owner);
  useEffect(() => {
    if (owner) saveGardenWorld(owner, old => retainGardenInventory({ ...old, evidence: gardenEvidence(old.evidence, rows, now, subjects), forest: gardenForestHistory(old.forest, historyRows, now) }, rewardInventory(ledger)));
  }, [owner, rows, now, subjects, historyRows, ledger]);
}
