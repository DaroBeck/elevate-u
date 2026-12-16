"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { parseHubDisplay, type HubDisplay } from "@/lib/hubDisplay";

const prefix = "elevateu:hub-display:v1:";
const event = "elevateu:hub-display-changed";
function subscribe(update: () => void) {
  const storage = (e: StorageEvent) => { if (!e.key || e.key.startsWith(prefix)) update(); };
  window.addEventListener(event, update);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(event, update); window.removeEventListener("storage", storage); };
}

export function useHubDisplay(userId: string) {
  const getSnapshot = useCallback(() => {
    try { return localStorage.getItem(prefix + userId); } catch { return null; }
  }, [userId]);
  const display = parseHubDisplay(useSyncExternalStore(subscribe, getSnapshot, () => null));
  function setDisplay(key: keyof HubDisplay, checked: boolean) {
    try {
      const previous = parseHubDisplay(getSnapshot());
      localStorage.setItem(prefix + userId, JSON.stringify({ ...previous, [key]: checked }));
      window.dispatchEvent(new Event(event));
      return true;
    } catch { return false; }
  }
  return { display, setDisplay };
}

export function HubDisplayPreferences({ userId }: { userId: string }) {
  const { display, setDisplay } = useHubDisplay(userId);
  const [notice, setNotice] = useState("");
  return <section className="hub-card mb-4 p-4 sm:p-5" aria-labelledby="hub-display-heading">
    <h3 id="hub-display-heading" className="font-bold">Streaks and points</h3>
    <p className="mt-1 text-xs text-secondary">Hide either from your Hub without losing your history. These settings stay on this browser.</p>
    {([["hideStreak", "Hide streaks"], ["hidePoints", "Hide challenge points"]] as const).map(([key, label]) =>
      <label key={key} className="flex min-h-11 items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={display[key]} className="size-4 accent-accent"
          onChange={e => setNotice(setDisplay(key, e.target.checked) ? "" : "This browser couldn’t save the setting.")} />
        {label}
      </label>)}
    {notice && <p role="alert" className="text-xs text-secondary">{notice}</p>}
  </section>;
}
