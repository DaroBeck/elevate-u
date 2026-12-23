"use client";

import { useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { parseGrove, type GroveTree } from "@/lib/garden";

// Preserve the original visitor grove; new account-specific trees never appear on another profile.
const key = "elevateu:canopy-grove:v1";
const event = "elevateu:canopy-grove";
const empty: GroveTree[] = [];
const cache = new Map<string, { raw: string | null; trees: GroveTree[] }>();
const scopedKey = (owner: string) => owner === "visitor" ? key : `${key}:${encodeURIComponent(owner)}`;
function snapshot(owner: string | null) {
  if (!owner) return empty;
  try {
    const raw = localStorage.getItem(scopedKey(owner));
    const old = cache.get(owner);
    if (old?.raw === raw) return old.trees;
    const trees = parseGrove(raw);
    cache.set(owner, { raw, trees });
    return trees;
  } catch { return empty; }
}
function subscribe(callback: () => void) {
  const change = (e: StorageEvent) => { if (!e.key || e.key === key || e.key.startsWith(`${key}:`)) callback(); };
  window.addEventListener(event, callback);
  window.addEventListener("storage", change);
  return () => { window.removeEventListener(event, callback); window.removeEventListener("storage", change); };
}
export function useGrove() { const owner = useAccountOwner(); return useSyncExternalStore(subscribe, () => snapshot(owner), () => empty); }

/** Plant one tree after a verified finished shared session. Sessions are at least 15 minutes, so a 10-minute bucket is unique. */
export function plantGroveTree(room: string, name: string, at: number, owner: string | null = "visitor") {
  if (!owner) return;
  const id = room + ":" + Math.floor(at / 600_000);
  try {
    const old = snapshot(owner);
    if (old.some(tree => tree.id === id)) return;
    const trees = [{ id, room, name, at }, ...old];
    const raw = JSON.stringify(trees);
    localStorage.setItem(scopedKey(owner), raw);
    cache.set(owner, { raw, trees });
    window.dispatchEvent(new Event(event));
  } catch { /* the session itself still counts in Canopy */ }
}
