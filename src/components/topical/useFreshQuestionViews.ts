"use client";

import { useEffect, useRef, type RefObject } from "react";
import { recentRetryViews } from "@/lib/freshQuestionRetry";

const storageKey = (course: string, owner: string) => `eu-qbank-recent:${owner}:${course.replace(/^\/as-level\//, "/a-level/")}`;

export function markFreshQuestionViews(course: string, owner: string, ids: readonly string[]) {
  const now = Date.now();
  const key = storageKey(course, owner);
  const saved = recentRetryViews(localStorage.getItem(key), now);
  const recent = new Set(Object.keys(saved));
  if (ids.length) localStorage.setItem(key, JSON.stringify({ ...saved, ...Object.fromEntries(ids.map(id => [id, now])) }));
  return recent;
}

export function useFreshQuestionViews(root: RefObject<HTMLElement | null>, course: string, owner: string | null, layout: string) {
  const viewed = useRef(new Map<string, number>());
  useEffect(() => { viewed.current.clear(); }, [course, owner]);
  useEffect(() => {
    if (!owner || !root.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      const ids = entries.flatMap(entry => entry.isIntersecting
        ? entry.target.closest<HTMLElement>("[data-qbank-question]")?.dataset.qbankQuestion?.split(" ") ?? []
        : []);
      const now = Date.now();
      const newIds = ids.filter(id => now - (viewed.current.get(id) ?? 0) > 60_000);
      if (!newIds.length) return;
      for (const id of newIds) viewed.current.set(id, now);
      try { markFreshQuestionViews(course, owner, newIds); } catch { /* Keep in-memory fallback for this visit. */ }
    }, { rootMargin: "-72px 0px 0px", threshold: 0.5 });
    root.current.querySelectorAll("[data-qbank-question] h3").forEach(heading => observer.observe(heading));
    return () => observer.disconnect();
  }, [course, owner, layout, root]);
  return viewed;
}
