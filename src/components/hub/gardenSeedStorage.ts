"use client";

import { useSyncExternalStore } from "react";
import type { SeedId } from "@/lib/garden";

const key = "elevateu:garden-seed:v1";
const event = "elevateu:garden-seed-change";
let temporaryChoice: SeedId | null = null;

function snapshot() {
  try { return localStorage.getItem(key) ?? temporaryChoice; }
  catch { return temporaryChoice; }
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => { if (!e.key || e.key === key) { temporaryChoice = null; onChange(); } };
  window.addEventListener("storage", onStorage);
  window.addEventListener(event, onChange);
  return () => { window.removeEventListener("storage", onStorage); window.removeEventListener(event, onChange); };
}

export function useGardenSeed() { return useSyncExternalStore(subscribe, snapshot, () => null); }

export function chooseGardenSeed(id: SeedId) {
  try { localStorage.setItem(key, id); temporaryChoice = null; }
  catch { temporaryChoice = id; }
  window.dispatchEvent(new Event(event));
}
