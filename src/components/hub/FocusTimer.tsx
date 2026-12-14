"use client";

import { CircleCheck, Play, Square, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { saveHubActivity } from "./hubActivityStorage";

type Session = { id: string; start: number; end: number };
function load(key: string): Session | null {
  try {
    const x = JSON.parse(localStorage.getItem(key) ?? "null");
    if (x && typeof x.id === "string" && Number.isFinite(x.start) && Number.isFinite(x.end) && x.end > x.start && x.end - x.start <= 3_600_000) return x;
  } catch { /* No saved session. */ }
  return null;
}

export function FocusTimer({ userId }: { userId: string }) {
  const key = "elevateu:focus:v1:" + userId;
  const [duration, setDuration] = useState(25);
  const [active, setActive] = useState<Session | null>(null);
  const [now, setNow] = useState(0);
  const [note, setNote] = useState("");
  function finish(session: Session, at: number) {
    const endedAt = Math.min(at, session.end);
    const seconds = Math.floor((endedAt - session.start) / 1000);
    const saved = seconds <= 0 || saveHubActivity({ id: session.id, endedAt, seconds, kind: "focus" });
    try { localStorage.removeItem(key); } catch { /* In-memory timer can still close. */ }
    setActive(null);
    setNote(!saved ? "This browser couldn’t save the session." : seconds <= 0 ? "Timer stopped." : "Focus time added to Progress.");
  }
  useEffect(() => {
    const hydrate = () => { setActive(load(key)); setNow(Date.now()); };
    const frame = requestAnimationFrame(hydrate);
    const sync = (e: StorageEvent) => { if (e.key === key || e.key === null) hydrate(); };
    window.addEventListener("storage", sync);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("storage", sync); };
  }, [key]);
  useEffect(() => {
    if (!active) return;
    const update = () => {
      const next = Date.now();
      setNow(next);
      if (next >= active.end) finish(active, next);
    };
    const clock = window.setInterval(update, 500);
    window.addEventListener("focus", update);
    return () => { window.clearInterval(clock); window.removeEventListener("focus", update); };
    // The session and account key fully identify this clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, key]);
  function start() {
    if (load(key)) { setActive(load(key)); return; }
    const time = Date.now();
    const session = { id: "focus:" + crypto.randomUUID(), start: time, end: time + duration * 60_000 };
    try { localStorage.setItem(key, JSON.stringify(session)); } catch { /* Timer still works for this visit. */ }
    setNow(time);
    setActive(session);
    setNote("");
  }
  const left = active ? Math.max(0, Math.ceil((active.end - now) / 1000)) : duration * 60;
  return <section id="focus-sprint" className="hub-card scroll-mt-32 p-4 sm:p-5" aria-labelledby="focus-heading">
    <div className="flex items-center gap-2"><Timer className="size-4 text-accent" aria-hidden="true" /><h2 id="focus-heading" className="text-sm font-bold">Focus sprint</h2></div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      {active ? <>
        <span className="text-xl font-bold tabular-nums" aria-label="Focus time remaining">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>
        <button type="button" className="hub-soft" onClick={() => finish(active, Date.now())}><Square className="size-3.5" aria-hidden="true" /> Stop</button>
      </> : <>
        <select className="min-h-10 rounded-xl border border-[var(--surface-border)] bg-primary px-2 text-sm" aria-label="Focus duration" value={duration} onChange={e => setDuration(Number(e.target.value))}>
          {[10,15,25,45,60].map(minutes => <option value={minutes} key={minutes}>{minutes} min</option>)}
        </select>
        <button type="button" className="hub-soft" onClick={start}><Play className="size-3.5" aria-hidden="true" /> Start focus</button>
      </>}
    </div>
    <p role="status" className={note ? "mt-3 flex items-center gap-1.5 text-xs text-secondary" : "sr-only"}>{note && <CircleCheck className="size-3.5 text-accent" aria-hidden="true" />}{note}</p>
  </section>;
}
