"use client";

import { useSyncExternalStore } from "react";
import { parseGrove, type GroveTree } from "@/lib/garden";

// Trees grown with friends in Canopy, kept with the rest of the student's
// elevateu: data so the Garden can show them (and account sync mirrors them).
const key = "elevateu:canopy-grove:v1";
const event = "elevateu:canopy-grove";
let lastRaw: string | null = null;
let last: GroveTree[] = [];
const empty: GroveTree[] = [];

function snapshot() {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== lastRaw) { lastRaw = raw; last = parseGrove(raw); }
    return last;
  } catch { return empty; }
}
function subscribe(callback: () => void) {
  const change = (e: StorageEvent) => { if (!e.key || e.key === key) callback(); };
  window.addEventListener(event, callback);
  window.addEventListener("storage", change);
  return () => { window.removeEventListener(event, callback); window.removeEventListener("storage", change); };
}
export function useGrove() { return useSyncExternalStore(subscribe, snapshot, () => empty); }

/** Plant one tree for a finished shared session. Sessions are at least 15 minutes, so a 10-minute bucket is unique. */
export function plantGroveTree(room: string, name: string, at: number) {
  const id = room + ":" + Math.floor(at / 600_000);
  try {
    const old = snapshot();
    if (old.some(tree => tree.id === id)) return;
    localStorage.setItem(key, JSON.stringify([{ id, room, name, at }, ...old].slice(0, 500)));
    window.dispatchEvent(new Event(event));
  } catch { /* the session itself still counts in Canopy */ }
}
