"use client";
import { useEffect, useState } from "react";
import type { StudySubject } from "@/lib/studyWorkspace";
import { recordStudyVisit } from "./studyStorage";

type Item = { id: string; title: string; available?: boolean };
export function useStudyItem(items: Item[], subject?: StudySubject, defaultIndex = 0) {
  const [index, setIndex] = useState(defaultIndex);
  useEffect(() => {
    function restore() {
      const key = new URLSearchParams(window.location.search).get("item");
      const at = key ? items.findIndex(entry => entry.id === key && entry.available !== false) : -1;
      setIndex(at >= 0 ? at : defaultIndex);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [items,defaultIndex]);
  function select(next: number) {
    const entry = items[next];
    if (!entry) return;
    setIndex(next);
    if (!subject || entry.available === false) return;
    const url = new URL(window.location.href);
    url.searchParams.set("item", entry.id);
    window.history.replaceState(null, "", url);
    recordStudyVisit(subject, url.pathname + url.search, entry.title);
  }
  return [index < items.length ? index : 0, select] as const;
}
