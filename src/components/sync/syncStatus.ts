"use client";

import { useSyncExternalStore } from "react";

/** "off": accounts aren't set up on this site; "signed-out"; "unavailable": signed in, but the
 *  account store isn't reachable (the browser keeps working alone); "offline": the last attempt failed. */
export type SyncStatus = "off" | "signed-out" | "saving" | "saved" | "unavailable" | "offline";

let status: SyncStatus = "off";
const listeners = new Set<() => void>();

export function setSyncStatus(next: SyncStatus) {
  if (next === status) return;
  status = next;
  listeners.forEach(fn => fn());
}
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function useSyncStatus() { return useSyncExternalStore(subscribe, () => status, () => "off" as SyncStatus); }

/** Where the student's hub data lives, in a short line. */
export function syncStatusText(s: SyncStatus) {
  switch (s) {
    case "saving": case "saved": return "Saved to your account, so it follows you to any device.";
    case "offline": return "Saved on this browser. It will reach your account when you’re back online.";
    case "signed-out": return "Saved on this browser. Sign in to keep it on every device.";
    default: return "Activity and the planner are saved on this browser.";
  }
}
