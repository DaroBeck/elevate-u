"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { emptyHandwriting, handwritingKey, parseHandwriting, type Handwriting } from "@/lib/notebookHandwriting";

/** One page's handwriting, loaded from this device and saved shortly after each change. */
export function useHandwriting(scope: string, noteId: string | undefined) {
  const key = noteId ? handwritingKey(scope, noteId) : undefined;
  const [loaded, setLoaded] = useState<{ key?: string; data: Handwriting }>({ data: emptyHandwriting() });
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<{ key: string; data: Handwriting } | undefined>(undefined);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const job = pending.current;
    if (!job) return;
    pending.current = undefined;
    try {
      if (job.data.strokes.length) localStorage.setItem(job.key, JSON.stringify(job.data));
      else localStorage.removeItem(job.key);
      setError("");
    } catch { setError("This browser is out of space, so your latest writing isn’t saved. Export or delete old pages to free some."); }
  }, []);

  useEffect(() => {
    if (!key) return;
    let raw: string | null = null;
    try { raw = localStorage.getItem(key); } catch { /* storage off: start blank */ }
    const frame = requestAnimationFrame(() => setLoaded({ key, data: parseHandwriting(raw) }));
    const onStorage = (e: StorageEvent) => { if (e.key === key && !pending.current) setLoaded({ key, data: parseHandwriting(e.newValue) }); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pagehide", flush);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("storage", onStorage); window.removeEventListener("pagehide", flush); flush(); };
  }, [key, flush]);

  const change = useCallback((next: Handwriting) => {
    if (!key) return;
    setLoaded({ key, data: next });
    pending.current = { key, data: next };
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 500);
  }, [key, flush]);

  return { data: loaded.key === key ? loaded.data : emptyHandwriting(), ready: loaded.key === key, change, error };
}
