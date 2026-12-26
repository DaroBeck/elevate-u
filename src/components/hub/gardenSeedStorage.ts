"use client";

import { useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import type { SeedId } from "@/lib/garden";

const key = "elevateu:garden-seed:v1";
const event = "elevateu:garden-seed-change";
const temporaryChoices = new Map<string, SeedId>();
const scopedKey = (owner: string) => owner === "visitor" ? key : `${key}:${encodeURIComponent(owner)}`;

function snapshot(owner: string | null) {
  if (!owner) return null;
  try { return localStorage.getItem(scopedKey(owner)) ?? temporaryChoices.get(owner) ?? null; }
  catch { return temporaryChoices.get(owner) ?? null; }
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => { if (!e.key || e.key === key || e.key.startsWith(`${key}:`)) { temporaryChoices.clear(); onChange(); } };
  window.addEventListener("storage", onStorage);
  window.addEventListener(event, onChange);
  return () => { window.removeEventListener("storage", onStorage); window.removeEventListener(event, onChange); };
}

export function useGardenSeed() { const owner = useAccountOwner(); return useSyncExternalStore(subscribe, () => snapshot(owner), () => null); }

/** Old unowned choices remain on the visitor profile; do not silently copy them into another student's account. */
export function chooseGardenSeed(id: SeedId, owner: string | null = "visitor") {
  if (!owner) return;
  try { localStorage.setItem(scopedKey(owner), id); temporaryChoices.delete(owner); }
  catch { temporaryChoices.set(owner, id); }
  window.dispatchEvent(new Event(event));
}
