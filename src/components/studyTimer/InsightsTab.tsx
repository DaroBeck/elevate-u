"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import type { HubActivity } from "@/lib/hubActivity";
import { addDays, dailyStudy, formatDuration, startOfDay, startOfWeek, subjectColour, subjectTotals, type DayStudy } from "@/lib/studyTimer";
import { useInsightRows, useMarks } from "./insightsData";
import { InsightsModal } from "./InsightsModal";
import { setSampleInsights } from "./studyTimerStore";
import { useNow } from "./useStudyTimer";

const dayName = (ms: number, style: "short" | "long" = "short") => new Intl.DateTimeFormat("en-GB", { weekday: style }).format(ms);
const dateName = (ms: number) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" }).format(ms);

export function streakOf(days: DayStudy[]) {
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].seconds > 0 || days[i].questions > 0) streak++;
    else if (i === days.length - 1) continue;
    else break;
  }
  return streak;
}

export function useSubjectOrder(rows: HubActivity[], now: number) {
  return useMemo(() => subjectTotals(rows, addDays(startOfDay(now), -84), addDays(startOfDay(now), 1)).map(t => t.key), [rows, now]);
}

export function WeekBars({ days, order, selected, onSelect, height = 96 }: { days: DayStudy[]; order: string[]; selected?: number; onSelect?: (i: number) => void; height?: number }) {
  const top = Math.max(3600, ...days.map(d => d.seconds));
  return <div className="flex items-end gap-1.5" style={{ height: height + 18 }}>
    {days.map((d, i) => <button key={d.key} type="button" onClick={() => onSelect?.(i)} aria-pressed={selected === i}
      aria-label={`${dateName(d.start)}: ${formatDuration(d.seconds)}`} className="flex flex-1 flex-col items-center gap-1">
      <span className={`flex w-full flex-col-reverse overflow-hidden rounded-md ${selected === i ? "ring-2 ring-accent ring-offset-1 ring-offset-[var(--color-primary-light)]" : ""}`}
        style={{ height: Math.max(3, (d.seconds / top) * height), background: d.seconds ? undefined : "var(--surface-strong)" }}>
        {d.subjects.map(s => <span key={s.key} style={{ height: `${(s.seconds / Math.max(1, d.seconds)) * 100}%`, background: subjectColour(s.key, order) }} />)}
      </span>
      <span className={`text-[0.65rem] ${selected === i ? "font-bold text-foreground" : "text-secondary"}`}>{dayName(d.start)}</span>
    </button>)}
  </div>;
}

export function Heatmap({ days, onSelect, selected }: { days: DayStudy[]; onSelect: (i: number) => void; selected?: number }) {
  const top = Math.max(1, ...days.map(d => d.seconds));
  const weeks = Math.ceil(days.length / 7);
  const level = (s: number) => !s ? 0 : s / top < 0.25 ? 1 : s / top < 0.5 ? 2 : s / top < 0.75 ? 3 : 4;
  const shades = ["var(--surface-strong)", "#2bb67340", "#2bb67380", "#2bb673c0", "#2bb673"];
  return <div>
    <div className="grid grid-flow-col gap-[3px]" style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))", gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
      {days.map((d, i) => <button key={d.key} type="button" onClick={() => onSelect(i)} aria-label={`${dateName(d.start)}: ${formatDuration(d.seconds)}`}
        className={`aspect-square rounded-[3px] ${selected === i ? "ring-2 ring-accent" : ""}`} style={{ background: shades[level(d.seconds)] }} />)}
    </div>
    <p className="mt-1.5 flex items-center justify-end gap-1 text-[0.65rem] text-secondary">Less {shades.map(s => <span key={s} className="size-2.5 rounded-[2px]" style={{ background: s }} />)} More</p>
  </div>;
}

export function DayDetail({ day, order }: { day: DayStudy; order: string[] }) {
  return <div className="rounded-xl bg-[var(--surface)] p-3 text-sm">
    <p className="flex justify-between font-bold"><span>{dateName(day.start)}</span><span>{formatDuration(day.seconds)}</span></p>
    {day.seconds > 0 && <div className="mt-2 flex h-2 overflow-hidden rounded-full">{day.subjects.map(s => <span key={s.key} style={{ width: `${(s.seconds / day.seconds) * 100}%`, background: subjectColour(s.key, order) }} />)}</div>}
    <p className="mt-1.5 text-xs text-secondary">{day.subjects.length ? day.subjects.map(s => `${s.name} ${formatDuration(s.seconds)}`).join(" · ") : "No study logged"}{day.questions ? ` · ${day.questions} questions` : ""}</p>
  </div>;
}

export function InsightsTab() {
  const now = useNow(true, 60_000);
  const { rows, samples } = useInsightRows(now);
  const marks = useMarks(samples);
  const order = useSubjectOrder(rows, now);
  const [weekOffset, setWeekOffset] = useState(0);
  const weekStart = addDays(startOfWeek(now), weekOffset * 7);
  const week = dailyStudy(rows, weekStart, 7);
  const todayIndex = week.findIndex(d => d.start === startOfDay(now));
  const [picked, setPicked] = useState<number>();
  const selected = picked ?? (todayIndex >= 0 ? todayIndex : 6);
  const heat = dailyStudy(rows, addDays(startOfWeek(now), -77), 84);
  const [heatPick, setHeatPick] = useState<number>();
  const subjects = subjectTotals(rows, weekStart, addDays(weekStart, 7));
  const weekTotal = subjects.reduce((n, s) => n + s.seconds, 0);
  const studiedDays = heat.filter(d => d.seconds > 0);
  const avg = studiedDays.length ? studiedDays.reduce((n, d) => n + d.seconds, 0) / studiedDays.length : 0;
  const hours = rows.filter(r => r.kind === "focus").map(r => new Date(r.endedAt).getHours());
  const usual = hours.length ? Math.round(hours.reduce((a, b) => a + b, 0) / hours.length) : undefined;
  const [all, setAll] = useState(false);

  return <div className="space-y-4">
    <section className="rounded-2xl bg-[var(--surface)] p-3">
      <div className="mb-2 flex items-center justify-between text-xs">
        <button type="button" aria-label="Previous week" onClick={() => { setWeekOffset(w => w - 1); setPicked(undefined); }} className="grid size-7 place-items-center rounded-full hover:bg-[var(--surface-strong)]"><ChevronLeft className="size-4" aria-hidden="true" /></button>
        <span className="font-semibold">{weekOffset === 0 ? "This week" : weekOffset === -1 ? "Last week" : `Week of ${dateName(weekStart)}`} · {formatDuration(weekTotal)}</span>
        <button type="button" aria-label="Next week" disabled={weekOffset >= 0} onClick={() => { setWeekOffset(w => w + 1); setPicked(undefined); }} className="grid size-7 place-items-center rounded-full hover:bg-[var(--surface-strong)] disabled:opacity-30"><ChevronRight className="size-4" aria-hidden="true" /></button>
      </div>
      <WeekBars days={week} order={order} selected={selected} onSelect={setPicked} />
      <div className="mt-2"><DayDetail day={week[selected]} order={order} /></div>
    </section>

    <section>
      <h3 className="text-sm font-bold">Subjects</h3>
      <ul className="mt-2 space-y-2.5">
        {subjects.slice(0, 5).map(s => <li key={s.key} className="text-sm">
          <p className="flex justify-between gap-2"><span className="flex items-center gap-1.5 truncate font-semibold"><span className="size-2.5 rounded-sm" style={{ background: subjectColour(s.key, order) }} />{s.name}</span>
            <span className="text-secondary tabular-nums">{formatDuration(s.seconds)} · {Math.round(s.seconds / Math.max(1, weekTotal) * 100)}%</span></p>
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[var(--surface-strong)]"><span className="block h-full rounded-full" style={{ width: `${s.seconds / Math.max(1, weekTotal) * 100}%`, background: subjectColour(s.key, order) }} /></span>
        </li>)}
        {!subjects.length && <li className="text-sm text-secondary">Start the timer and your subjects show up here.</li>}
      </ul>
    </section>

    <section className="grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--surface-border)]">
      {[
        [String(marks.count), "questions done", `${marks.awarded} of ${marks.max} marks`],
        [`${marks.pct}%`, "of marks", "all tries"],
        [formatDuration(Math.round(avg)), "a day", usual !== undefined ? `mostly around ${usual % 12 || 12}${usual < 12 ? "am" : "pm"}` : "on days you study"],
        [String(streakOf(heat)), "days in a row", "with study logged"],
      ].map(([value, label, note], i) => <div key={label} className={`p-3 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t" : ""} border-[var(--surface-border)]`}>
        <p className="text-2xl font-extrabold tabular-nums">{value}</p>
        <p className="text-xs font-semibold">{label}</p>
        <p className="text-[0.7rem] text-secondary">{note}</p>
      </div>)}
    </section>

    <section>
      <h3 className="text-sm font-bold">Where you’re losing marks</h3>
      {marks.weak.length ? <ul className="mt-2 space-y-1.5">
        {marks.weak.slice(0, 3).map(w => <li key={w.topic} className="flex items-center gap-3 rounded-xl border border-[var(--surface-border)] px-3 py-2">
          <Ring value={1 - w.lost / w.of} />
          <span className="min-w-0 flex-1"><strong className="block truncate text-sm">{w.topic}</strong><span className="text-xs text-secondary">{w.subject} · {w.of - w.lost} of {w.of} marks</span></span>
          <Link href="/hub?view=mistakes" className="text-xs font-semibold text-accent">Practise</Link>
        </li>)}
      </ul> : <p className="mt-1 text-sm text-secondary">{marks.wrong ? <>{marks.wrong} questions are waiting in your <Link href="/hub?view=mistakes" className="font-semibold text-accent underline">Mistake Bank</Link>.</> : "Mark some Question Bank questions to see your weakest topics."}</p>}
    </section>

    <section>
      <h3 className="text-sm font-bold">Last 12 weeks</h3>
      <div className="mt-2"><Heatmap days={heat} selected={heatPick} onSelect={setHeatPick} /></div>
      {heatPick !== undefined && <div className="mt-2"><DayDetail day={heat[heatPick]} order={order} /></div>}
    </section>

    <button type="button" onClick={() => setAll(true)} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-foreground text-sm font-bold text-primary hover:opacity-90">See all insights</button>
    <label className="flex items-center gap-2 text-xs text-secondary"><input type="checkbox" checked={samples} onChange={e => setSampleInsights(e.target.checked)} className="size-4 accent-[var(--color-accent)]" />Add sample study and marks</label>
    {all && <InsightsModal onClose={() => setAll(false)} />}
  </div>;
}

export function Ring({ value, size = 30 }: { value: number; size?: number }) {
  const r = 12, c = 2 * Math.PI * r;
  const colour = value < 0.5 ? "#e05252" : value < 0.7 ? "#f0793a" : "#2bb673";
  return <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true" className="shrink-0 -rotate-90">
    <circle cx="15" cy="15" r={r} fill="none" stroke="var(--surface-strong)" strokeWidth="4" />
    <circle cx="15" cy="15" r={r} fill="none" stroke={colour} strokeWidth="4" strokeDasharray={`${c * value} ${c}`} strokeLinecap="round" />
  </svg>;
}

export { dayName, dateName };
