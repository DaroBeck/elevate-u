"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect } from "react";
import { createSync } from "@/lib/accountSyncClient";
import { setSyncStatus } from "./syncStatus";

const EVERY = 8000;

/** Mirrors the student's study data between this browser and their account
 *  while they are signed in (src/lib/accountSync.ts, src/lib/accountSyncClient.ts). */
export function AccountSync() {
  const { isLoaded, userId } = useAuth();
  useEffect(() => {
    if (!isLoaded) return;
    const sync = createSync({
      storage: window.localStorage,
      request: async (body, keepalive) => {
        const res = await fetch("/api/account-sync", body === undefined ? { cache: "no-store" }
          : { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: Boolean(keepalive) && body.length < 60_000 });
        return res.json();
      },
      // The hub's widgets re-read their key on a "storage" event.
      announce: key => window.dispatchEvent(new StorageEvent("storage", { key })),
      status: setSyncStatus,
    });
    if (!userId) { sync.signedOut(); return; }
    sync.begin(userId);
    let stopped = false;
    const pull = () => { if (!stopped) void sync.pull(userId); };
    const push = (keepalive = false) => { if (!stopped) void sync.push(userId, keepalive); };
    pull();
    const timer = window.setInterval(() => push(), EVERY);
    // Another device's changes arrive when the student comes back to this tab.
    const visible = () => document.visibilityState === "visible" ? pull() : push(true);
    const leave = () => push(true);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pagehide", leave);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pagehide", leave);
    };
  }, [isLoaded, userId]);
  return null;
}
