"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useSyncExternalStore } from "react";

type Entry = { index: number; key: string; url: string | null };
type SiteNavigation = EventTarget & {
  currentEntry: Entry | null;
  entries(): Entry[];
  traverseTo(key: string): { committed: Promise<unknown>; finished: Promise<unknown> };
};
const nativeNavigation = () => (window as Window & { navigation?: SiteNavigation }).navigation;
function neighbour(nav: SiteNavigation | undefined, delta: -1 | 1) {
  const index = nav?.currentEntry?.index;
  if (index === undefined || typeof nav?.entries !== "function" || typeof nav.traverseTo !== "function") return;
  const adjacent = nav.entries().find(entry => entry.index === index + delta);
  // The Navigation API only exposes contiguous same-origin history.
  try {
    return adjacent?.url && new URL(adjacent.url).origin === window.location.origin ? adjacent : undefined;
  } catch { return undefined; }
}
function getSnapshot() {
  const nav = nativeNavigation();
  return (neighbour(nav,-1) ? 1 : 0) | (neighbour(nav,1) ? 2 : 0);
}
const serverSnapshot = () => 0;
function subscribe(refresh: () => void) {
  const nav = nativeNavigation();
  nav?.addEventListener("currententrychange", refresh);
  window.addEventListener("popstate", refresh);
  window.addEventListener("pageshow", refresh);
  return () => {
    nav?.removeEventListener("currententrychange", refresh);
    window.removeEventListener("popstate", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}
function traverse(delta: -1 | 1) {
  const nav = nativeNavigation();
  const entry = neighbour(nav,delta);
  if (!nav || !entry) return;
  try {
    const pending = nav.traverseTo(entry.key);
    void pending.committed.catch(() => undefined);
    void pending.finished.catch(() => undefined);
  } catch { /* Another navigation already replaced that entry. */ }
}
export function SiteHistoryControls() {
  const state = useSyncExternalStore(subscribe,getSnapshot,serverSnapshot);
  const button = "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-secondary";
  return <div className="site-history border-b border-[var(--surface-border)] bg-[var(--site-header)]">
    <div role="group" aria-label="Site history" className="mx-auto flex max-w-7xl items-center gap-0.5 px-3 py-0.5 sm:px-6">
      <button type="button" className={button} aria-label="Back" title="Back within ElevateU" disabled={!(state&1)} onClick={()=>traverse(-1)}><ArrowLeft aria-hidden="true" className="size-4"/> Back</button>
      <button type="button" className={button} aria-label="Forward" title="Forward within ElevateU" disabled={!(state&2)} onClick={()=>traverse(1)}>Forward <ArrowRight aria-hidden="true" className="size-4"/></button>
    </div>
  </div>;
}
