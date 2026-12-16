"use client";

import { useSyncExternalStore } from "react";

export type TableDensity = "compact" | "comfortable";
const key = "elevateu:table-density:v1";
const changed = "elevateu:table-density";
const defaultDensity = ():TableDensity => "comfortable";

function subscribe(listener:()=>void) {
  window.addEventListener("storage",listener);
  window.addEventListener(changed,listener);
  return () => {
    window.removeEventListener("storage",listener);
    window.removeEventListener(changed,listener);
  };
}
function snapshot():TableDensity {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "compact" || saved === "comfortable") return saved;
    return JSON.parse(localStorage.getItem("elevateu:paper-view:v1") ?? "{}").density === "compact" ? "compact" : "comfortable";
  } catch { return "comfortable"; }
}
let temporary:TableDensity|undefined;
export function useTableDensity() {
  return useSyncExternalStore(subscribe,()=>temporary ?? snapshot(),defaultDensity);
}
export function TableDensityControl({ value }:{value:TableDensity}) {
  return <label className="inline-flex min-h-11 max-w-full flex-wrap items-center gap-x-2 gap-y-1 text-sm text-secondary">
    Table density
    <select value={value} className="min-h-11 max-w-full rounded-md border border-[var(--surface-border)] bg-primary px-2 text-sm text-foreground" onChange={event=>{
      const next = event.target.value === "compact" ? "compact" : "comfortable";
      try { localStorage.setItem(key,next); temporary = undefined; } catch { temporary = next; }
      window.dispatchEvent(new Event(changed));
    }}>
      <option value="comfortable">Comfortable</option>
      <option value="compact">Compact</option>
    </select>
  </label>;
}
