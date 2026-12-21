"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { resourceUsagePath } from "@/lib/resourceUsagePath";

const cooldown = 30 * 60_000;
const prefix = "elevateu:resource-view:";
const incomplete = new Set<string>();

export function ResourceUsageObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const path = resourceUsagePath(pathname);
    if (!path || navigator.doNotTrack === "1" || incomplete.has(path)) return;
    const storageKey = prefix + path;
    const record = () => {
      if (document.visibilityState !== "visible" || incomplete.has(path)) return;
      try {
        if (Date.now() - Number(sessionStorage.getItem(storageKey)) < cooldown) return;
        sessionStorage.setItem(storageKey, String(Date.now()));
      } catch { /* Requests remain free of identifiers if storage is blocked. */ }
      incomplete.add(path);
      void fetch("/api/resource-usage", {
        method: "POST", headers: { "X-ElevateU-Resource-Path": path },
        credentials: "omit", cache: "no-store", keepalive: true,
      }).catch(() => undefined).finally(() => incomplete.delete(path));
    };
    const timer = window.setTimeout(record, 850);
    document.addEventListener("visibilitychange", record);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", record); };
  }, [pathname]);
  return null;
}
