import { Clock3, Pause } from "lucide-react";
import { formatClock } from "@/lib/paperPractice";

type ClockState = "ready" | "running" | "paused" | "finished";

export function PracticeClock({ remaining, total, state, detail }: {
  remaining: number; total: number; state: ClockState; detail?: string;
}) {
  const progress = total > 0 ? Math.max(0, Math.min(100, remaining * 100 / total)) : 0;
  const label = state === "ready" ? "Exam timer" : state === "paused" ? "Timer paused" : state === "finished" ? "Attempt ended" : "Time remaining";
  const low = state === "running" && remaining <= 120;
  return (
    <div className={`relative isolate flex min-h-24 items-center gap-3 overflow-hidden rounded-xl border px-3 py-3.5 sm:gap-4 ${low ? "border-amber-400/35 bg-amber-400/10" : "border-accent/25 bg-linear-to-br from-accent/18 via-accent/7 to-primary"}`}>
      <div aria-hidden="true" className={`relative grid size-14 shrink-0 place-items-center ${low ? "text-amber-400" : "text-accent"}`}>
        <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" fill="none">
          <circle cx="24" cy="24" r="20" className="stroke-current opacity-20" strokeWidth="2.5"/>
          <circle cx="24" cy="24" r="20" className="stroke-current" strokeWidth="2.5" pathLength="100" strokeDasharray={progress+" 100"} strokeLinecap="round"/>
        </svg>
        {state === "paused" ? <Pause className="size-5" /> : <Clock3 className="size-5" />}
      </div>
      <div className="min-w-0">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.17em] text-secondary">{label}</p>
        <p role="timer" aria-label="Time remaining" className="text-[clamp(1.4rem,4vw,2rem)] font-semibold tracking-tight tabular-nums leading-tight">{total > 0 || state !== "ready" ? formatClock(remaining) : "–:–:–"}</p>
        {detail && <p className="mt-1 text-xs leading-snug text-secondary">{detail}</p>}
      </div>
    </div>
  );
}
