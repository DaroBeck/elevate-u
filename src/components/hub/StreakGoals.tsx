"use client";

import { Check, Flame, Target } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { formatStudyTime } from "@/lib/hubActivity";
import { defaultWeeklyGoal, weeklyGoals } from "@/lib/revisionGuide";

/** What the hub's weekly stats give this card. */
export type WeekStats = {
  streak: number; bestStreak: number; studiedToday: boolean;
  weekSeconds: number; weekDays: number; weekQuestions: number; weekPapers: number;
  days: { key: string; date: Date }[]; studiedKeys: Set<string>; todayKey: string;
};

type Targets = { minutes: number; days: number; questions: number; papers: number };
const options = {
  minutes: weeklyGoals as readonly number[],
  days: [0, 2, 3, 4, 5, 6, 7],
  questions: [0, 10, 25, 50, 100, 200],
  papers: [0, 1, 2, 3, 5],
} as const;
const defaults: Targets = { minutes: defaultWeeklyGoal, days: 4, questions: 0, papers: 0 };
const event = "elevateu:weekly-goal-change";
// Study time keeps its original key so existing goals carry over.
const minutesKey = (id: string) => "elevateu:weekly-goal:v1:" + id;
const targetsKey = (id: string) => "elevateu:weekly-targets:v1:" + id;

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(event, callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener(event, callback); };
}
function read(id: string) {
  try {
    const minutes = Number(localStorage.getItem(minutesKey(id)));
    return JSON.stringify([minutes, localStorage.getItem(targetsKey(id))]);
  } catch { return "[]"; }
}
function parse(raw: string): Targets {
  const targets = { ...defaults };
  try {
    const [minutes, rest] = JSON.parse(raw) as [unknown, string | null];
    if (options.minutes.includes(Number(minutes))) targets.minutes = Number(minutes);
    const saved: unknown = rest ? JSON.parse(rest) : {};
    if (saved && typeof saved === "object") for (const key of ["days", "questions", "papers"] as const) {
      const value = (saved as Record<string, unknown>)[key];
      if (typeof value === "number" && (options[key] as readonly number[]).includes(value)) targets[key] = value;
    }
  } catch { /* defaults */ }
  return targets;
}

export function StreakCard({ stats }: { stats: WeekStats }) {
  const { streak, bestStreak, studiedToday } = stats;
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="streak-heading">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 id="streak-heading" className="flex items-center gap-2 text-sm font-bold"><Flame className={"size-5 " + (streak ? "text-orange-400" : "text-secondary")} aria-hidden="true" />
          {streak ? `${streak}-day streak` : "No streak yet"}</h2>
        <p className="mt-1 text-xs text-secondary">{studiedToday ? "Today counts. Come back tomorrow to keep it going."
          : streak ? "Study today to keep your streak going." : "Any study today starts one: a focus session, a paper or a few questions."}</p>
      </div>
      {bestStreak > 0 && <p className="shrink-0 text-right text-xs text-secondary">Best<strong className="block text-base text-foreground tabular-nums">{bestStreak}</strong></p>}
    </div>
    <ol className="mt-3 grid grid-cols-7 gap-1" aria-label="Study days this week">
      {stats.days.map(day => {
        const studied = stats.studiedKeys.has(day.key);
        const today = day.key === stats.todayKey;
        const name = day.date.toLocaleDateString("en-GB", { weekday: "long" });
        return <li key={day.key} className="grid justify-items-center gap-1 text-[10px] font-semibold uppercase text-secondary">
          {day.date.toLocaleDateString("en-GB", { weekday: "narrow" })}
          <span className={"grid size-7 place-items-center rounded-full border-2 " + (studied ? "border-orange-400 bg-orange-400 text-white" : today ? "border-dashed border-orange-400/70" : "border-[var(--surface-border)]")}
            aria-label={`${name}: ${studied ? "studied" : today ? "not yet" : "no study"}`}>
            {studied && <Check className="size-3.5" aria-hidden="true" />}
          </span>
        </li>;
      })}
    </ol>
  </section>;
}

export function WeeklyGoals({ userId, stats }: { userId: string; stats: WeekStats }) {
  const raw = useSyncExternalStore(subscribe, () => read(userId), () => "[]");
  const targets = parse(raw);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(false);
  function save(next: Targets) {
    try {
      localStorage.setItem(minutesKey(userId), String(next.minutes));
      localStorage.setItem(targetsKey(userId), JSON.stringify({ days: next.days, questions: next.questions, papers: next.papers }));
      setError(false);
      window.dispatchEvent(new Event(event));
    } catch { setError(true); }
  }
  const goals = [
    { key: "minutes", label: "Study time", done: stats.weekSeconds / 60, target: targets.minutes, show: (n: number) => n % 60 ? formatStudyTime(n * 60) : `${n / 60}h` },
    { key: "days", label: "Study days", done: stats.weekDays, target: targets.days, show: (n: number) => `${n} ${n === 1 ? "day" : "days"}` },
    { key: "questions", label: "Questions", done: stats.weekQuestions, target: targets.questions, show: (n: number) => String(n) },
    { key: "papers", label: "Past papers", done: stats.weekPapers, target: targets.papers, show: (n: number) => `${n} ${n === 1 ? "paper" : "papers"}` },
  ] as const;
  const active = goals.filter(goal => goal.target > 0);
  const met = active.filter(goal => goal.done >= goal.target).length;
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="weekly-goals-heading">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="weekly-goals-heading" className="flex items-center gap-2 text-sm font-bold"><Target className="size-4 text-accent" aria-hidden="true" /> Weekly goals</h2>
      <button type="button" className="hub-link min-h-9 text-xs" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? "Done" : "Edit goals"}</button>
    </div>
    {editing ? <div className="mt-3 grid gap-2">
      {goals.map(goal => <label key={goal.key} className="flex items-center justify-between gap-3 text-sm">{goal.label}
        <select value={goal.target} onChange={e => save({ ...targets, [goal.key]: Number(e.target.value) })}
          className="min-h-10 rounded-lg border border-[var(--surface-border)] bg-primary px-2 text-sm">
          {(options[goal.key] as readonly number[]).map(n => <option key={n} value={n}>{n ? goal.show(n) : "Off"}</option>)}
        </select>
      </label>)}
      <p className="text-xs text-secondary">Goals reset every Monday. Pick targets you can actually hit.</p>
      {error && <p role="alert" className="text-xs">This browser couldn’t save your goals.</p>}
    </div> : <>
      <ul className="mt-3 grid gap-2.5">
        {active.map(goal => {
          const percent = Math.min(100, Math.floor(goal.done / goal.target * 100));
          const reached = goal.done >= goal.target;
          return <li key={goal.key}>
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold">{goal.label}</span>
              <span className={reached ? "font-semibold text-emerald-500" : "text-secondary"}>{goal.key === "minutes" ? formatStudyTime(stats.weekSeconds) : goal.done} / {goal.show(goal.target)}{reached && " ✓"}</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]" role="progressbar" aria-label={goal.label + " goal"} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <div className={"h-full rounded-full " + (reached ? "bg-emerald-500" : "bg-accent")} style={{ width: `${percent}%` }} />
            </div>
          </li>;
        })}
      </ul>
      <p className="mt-3 text-xs text-secondary" aria-live="polite">{active.length === 0 ? "No goals set. Choose Edit goals to add some."
        : met === active.length ? <strong className="text-emerald-500">Week complete: every goal hit. Nice work.</strong>
          : `${met} of ${active.length} ${active.length === 1 ? "goal" : "goals"} met this week.`}</p>
    </>}
  </section>;
}
