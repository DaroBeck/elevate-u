"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { addDays, dailyStudy, formatDuration, startOfDay, startOfWeek, subjectColour, subjectTotals } from "@/lib/studyTimer";
import { DayDetail, Heatmap, Ring, dateName, streakOf, useSubjectOrder } from "./InsightsTab";
import { useInsightRows, useMarks } from "./insightsData";
import { setSampleInsights } from "./studyTimerStore";
import { useNow } from "./useStudyTimer";

type Range = "day" | "week" | "month";
const card = "rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4";
const seg = (on: boolean) => `min-h-8 rounded-md px-2.5 text-xs font-semibold ${on ? "bg-primary-light shadow-sm" : "text-secondary"}`;

function rangeStart(range: Range, now: number, offset: number) {
  if (range === "day") return addDays(startOfDay(now), offset);
  if (range === "week") return addDays(startOfWeek(now), offset * 7);
  const d = new Date(now); return +new Date(d.getFullYear(), d.getMonth() + offset, 1);
}
function rangeEnd(range: Range, start: number) {
  if (range === "day") return addDays(start, 1);
  if (range === "week") return addDays(start, 7);
  const d = new Date(start); return +new Date(d.getFullYear(), d.getMonth() + 1, 1);
}
function rangeLabel(range: Range, start: number, offset: number) {
  if (range === "day") return offset === 0 ? "Today" : dateName(start);
  if (range === "week") return offset === 0 ? "This week" : offset === -1 ? "Last week" : `w/c ${dateName(start)}`;
  return new Intl.DateTimeFormat("en-GB", { month: "long" }).format(start);
}

function Stepper({ label, onPrev, onNext, canNext }: { label: string; onPrev: () => void; onNext: () => void; canNext: boolean }) {
  return <span className="inline-flex items-center gap-1 text-xs text-secondary">
    <button type="button" onClick={onPrev} aria-label="Earlier" className="grid size-7 place-items-center rounded-full hover:bg-[var(--surface-strong)]"><ChevronLeft className="size-4" aria-hidden="true" /></button>
    <span className="min-w-20 text-center font-semibold">{label}</span>
    <button type="button" onClick={onNext} disabled={!canNext} aria-label="Later" className="grid size-7 place-items-center rounded-full hover:bg-[var(--surface-strong)] disabled:opacity-30"><ChevronRight className="size-4" aria-hidden="true" /></button>
  </span>;
}

export function InsightsModal({ onClose }: { onClose: () => void }) {
  const now = useNow(true, 60_000);
  const { rows, samples } = useInsightRows(now);
  const marks = useMarks(samples);
  const order = useSubjectOrder(rows, now);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey); ref.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const today = startOfDay(now);
  const yesterday = dailyStudy(rows, addDays(today, -1), 2);
  const all = dailyStudy(rows, addDays(startOfWeek(now), -77), 84);
  const sessionsToday = rows.filter(r => r.endedAt >= today && r.kind !== "questions").length;
  const sessionsYesterday = rows.filter(r => r.endedAt >= addDays(today, -1) && r.endedAt < today && r.kind !== "questions").length;
  const allSeconds = rows.reduce((n, r) => n + r.seconds, 0);
  const allSessions = rows.filter(r => r.kind !== "questions").length;
  const delta = (a: number, b: number, fmt: (n: number) => string) => a === b ? "same as yesterday" : `${a > b ? "▲" : "▼"} ${fmt(Math.abs(a - b))} on yesterday`;

  const [range, setRange] = useState<Range>("month"), [offset, setOffset] = useState(0);
  const start = rangeStart(range, now, offset), end = rangeEnd(range, start);
  const breakdown = subjectTotals(rows, start, end);
  const breakdownTotal = breakdown.reduce((n, s) => n + s.seconds, 0);

  const [pRange, setPRange] = useState<"week" | "month">("week"), [pOffset, setPOffset] = useState(0);
  const pStart = rangeStart(pRange, now, pOffset);
  const pDays = dailyStudy(rows, pStart, Math.round((rangeEnd(pRange, pStart) - pStart) / 864e5));
  const [qRange, setQRange] = useState<"week" | "month">("week"), [qOffset, setQOffset] = useState(0);
  const qStart = rangeStart(qRange, now, qOffset);
  const qDays = dailyStudy(rows, qStart, Math.round((rangeEnd(qRange, qStart) - qStart) / 864e5));
  const [heatPick, setHeatPick] = useState<number>();

  const stats = [
    [formatDuration(yesterday[1].seconds), "Time today", delta(yesterday[1].seconds, yesterday[0].seconds, n => formatDuration(n))],
    [String(sessionsToday), "Sessions today", delta(sessionsToday, sessionsYesterday, n => String(n))],
    [String(yesterday[1].questions), "Questions today", delta(yesterday[1].questions, yesterday[0].questions, n => String(n))],
    [formatDuration(allSeconds), "All-time study", `${allSessions} sessions`],
    [String(marks.count), "All-time questions", `${streakOf(all)} day streak`],
    [`${marks.pct}%`, "Marks, latest tries", `${marks.awarded} of ${marks.max}`],
  ];

  return createPortal(<div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm" onClick={onClose}>
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="insights-title" onClick={e => e.stopPropagation()}
      className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-[var(--surface-border)] bg-primary-light p-5 text-foreground shadow-2xl focus:outline-none sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="insights-title" className="text-2xl font-extrabold tracking-tight">Your insights</h2>
          {samples && <p className="mt-1 text-xs text-secondary">Includes an invented term of study and marks, up to yesterday. Untick to see only your own.</p>}
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={samples} onChange={e => setSampleInsights(e.target.checked)} className="size-4 accent-[var(--color-accent)]" />Add sample study and marks</label>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-full hover:bg-[var(--surface-strong)]"><X className="size-4" aria-hidden="true" /></button>
        </div>
      </header>

      <dl className="mt-5 grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([value, label, note]) => <div key={label} className="border-b border-r border-[var(--surface-border)] p-4">
          <dd className="text-2xl font-extrabold tabular-nums">{value}</dd>
          <dt className="text-xs font-semibold">{label}</dt>
          <dd className="text-[0.7rem] text-secondary">{note}</dd>
        </div>)}
      </dl>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Breakdown</h3>
            <div className="flex items-center gap-2">
              <span className="flex rounded-lg bg-[var(--surface-strong)] p-0.5">{(["day", "week", "month"] as Range[]).map(r => <button key={r} type="button" aria-pressed={range === r} onClick={() => { setRange(r); setOffset(0); }} className={seg(range === r)}>{r[0].toUpperCase() + r.slice(1)}</button>)}</span>
              <Stepper label={rangeLabel(range, start, offset)} onPrev={() => setOffset(o => o - 1)} onNext={() => setOffset(o => o + 1)} canNext={offset < 0} />
            </div>
          </div>
          <div className="mt-4 grid items-center gap-4 sm:grid-cols-[10rem_1fr]">
            <Donut parts={breakdown.map(s => ({ value: s.seconds, colour: subjectColour(s.key, order) }))} label={formatDuration(breakdownTotal)} />
            <ul className="space-y-2.5">
              {breakdown.slice(0, 6).map(s => <li key={s.key} className="text-sm">
                <p className="flex justify-between gap-2"><span className="flex items-center gap-1.5 truncate font-semibold"><span className="size-2.5 rounded-sm" style={{ background: subjectColour(s.key, order) }} />{s.name}</span>
                  <span className="text-xs text-secondary tabular-nums">{formatDuration(s.seconds)} · {Math.round(s.seconds / Math.max(1, breakdownTotal) * 100)}%</span></p>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[var(--surface-strong)]"><span className="block h-full rounded-full" style={{ width: `${s.seconds / Math.max(1, breakdownTotal) * 100}%`, background: subjectColour(s.key, order) }} /></span>
              </li>)}
              {!breakdown.length && <li className="text-sm text-secondary">No study logged in this period.</li>}
            </ul>
          </div>
        </section>

        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Progress</h3>
            <div className="flex items-center gap-2">
              <span className="flex rounded-lg bg-[var(--surface-strong)] p-0.5">{(["week", "month"] as const).map(r => <button key={r} type="button" aria-pressed={pRange === r} onClick={() => { setPRange(r); setPOffset(0); }} className={seg(pRange === r)}>{r[0].toUpperCase() + r.slice(1)}</button>)}</span>
              <Stepper label={rangeLabel(pRange, pStart, pOffset)} onPrev={() => setPOffset(o => o - 1)} onNext={() => setPOffset(o => o + 1)} canNext={pOffset < 0} />
            </div>
          </div>
          <p className="mt-1 text-xs text-secondary">Daily average: {formatDuration(Math.round(pDays.reduce((n, d) => n + d.seconds, 0) / Math.max(1, pDays.filter(d => d.start <= now).length)))}</p>
          <LineChart values={pDays.map(d => d.start > now ? null : d.seconds / 3600)} labels={pDays.map(d => pRange === "week" ? new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(d.start) : String(new Date(d.start).getDate()))} />
        </section>

        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Questions done</h3>
            <div className="flex items-center gap-2">
              <span className="flex rounded-lg bg-[var(--surface-strong)] p-0.5">{(["week", "month"] as const).map(r => <button key={r} type="button" aria-pressed={qRange === r} onClick={() => { setQRange(r); setQOffset(0); }} className={seg(qRange === r)}>{r[0].toUpperCase() + r.slice(1)}</button>)}</span>
              <Stepper label={rangeLabel(qRange, qStart, qOffset)} onPrev={() => setQOffset(o => o - 1)} onNext={() => setQOffset(o => o + 1)} canNext={qOffset < 0} />
            </div>
          </div>
          <Bars values={qDays.map(d => d.questions)} labels={qDays.map(d => qRange === "week" ? new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(d.start) : String(new Date(d.start).getDate()))} />
        </section>

        <section className={card}>
          <h3 className="font-bold">Where you’re losing marks</h3>
          {marks.weak.length ? <ul className="mt-3 space-y-3">
            {marks.weak.map(w => <li key={w.topic} className="text-sm">
              <p className="flex items-center justify-between gap-2"><span className="font-semibold">{w.topic} · <span className="font-normal text-secondary">{w.subject}</span></span>
                <span className="flex items-center gap-2 text-xs text-secondary">{w.lost} lost of {w.of}<Link href="/hub?view=mistakes" className="rounded-full border border-[var(--surface-border-strong)] px-2 py-0.5 font-semibold text-foreground">Practise</Link></span></p>
              <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--surface-strong)]"><span className="block h-full rounded-full bg-[#f0793a]" style={{ width: `${w.lost / w.of * 100}%` }} /></span>
            </li>)}
          </ul> : <div className="mt-3 flex items-center gap-3 text-sm text-secondary"><Ring value={marks.max ? marks.awarded / marks.max : 0} size={40} />
            {marks.wrong ? <span>{marks.wrong} questions to retry in your <Link href="/hub?view=mistakes" className="font-semibold text-accent underline">Mistake Bank</Link>.</span> : "Mark Question Bank questions to see your weakest topics here."}</div>}
        </section>

        <section className={`${card} lg:col-span-2`}>
          <h3 className="font-bold">Last 12 weeks</h3>
          <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,36rem)_1fr]">
            <div className="max-w-xl"><Heatmap days={all} selected={heatPick} onSelect={setHeatPick} /></div>
            {heatPick !== undefined ? <DayDetail day={all[heatPick]} order={order} /> : <p className="text-sm text-secondary">Tap a day to see what you studied.</p>}
          </div>
        </section>
      </div>
    </div>
  </div>, document.body);
}

function Donut({ parts, label }: { parts: { value: number; colour: string }[]; label: string }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  const r = 52, c = 2 * Math.PI * r;
  let offset = 0;
  return <div className="relative mx-auto size-40">
    <svg viewBox="0 0 140 140" className="size-full -rotate-90" aria-hidden="true">
      <circle cx="70" cy="70" r={r} fill="none" stroke="var(--surface-strong)" strokeWidth="18" />
      {total > 0 && parts.map((p, i) => { const len = p.value / total * c; const el = <circle key={i} cx="70" cy="70" r={r} fill="none" stroke={p.colour} strokeWidth="18" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />; offset += len; return el; })}
    </svg>
    <p className="absolute inset-0 flex flex-col items-center justify-center text-center"><strong className="text-xl">{label}</strong><span className="text-xs text-secondary">studied</span></p>
  </div>;
}

function LineChart({ values, labels }: { values: (number | null)[]; labels: string[] }) {
  const w = 420, h = 150, pad = 26;
  const top = Math.max(1, Math.ceil(Math.max(...values.map(v => v ?? 0))));
  const x = (i: number) => pad + i * (w - pad * 1.5) / Math.max(1, values.length - 1);
  const y = (v: number) => h - 18 - v / top * (h - 34);
  const pts = values.map((v, i) => v === null ? null : [x(i), y(v)] as const).filter(Boolean) as (readonly [number, number])[];
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  const step = Math.ceil(labels.length / 8);
  return <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 w-full" role="img" aria-label="Hours studied each day">
    {Array.from({ length: top + 1 }, (_, i) => <g key={i}><line x1={pad} x2={w} y1={y(i)} y2={y(i)} stroke="var(--surface-border)" /><text x={0} y={y(i) + 3} fontSize="9" fill="currentColor" opacity=".6">{i}h</text></g>)}
    {pts.length > 1 && <path d={`${line} L${pts.at(-1)![0]},${h - 18} L${pts[0][0]},${h - 18} Z`} fill="#f0793a" opacity=".15" />}
    <path d={line} fill="none" stroke="#f0793a" strokeWidth="2.5" strokeLinejoin="round" />
    {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="#f0793a" />)}
    {labels.map((l, i) => i % step === 0 && <text key={i} x={x(i)} y={h - 3} fontSize="9" textAnchor="middle" fill="currentColor" opacity=".6">{l}</text>)}
  </svg>;
}

function Bars({ values, labels }: { values: number[]; labels: string[] }) {
  const top = Math.max(4, ...values);
  const step = Math.ceil(labels.length / 8);
  return <div className="mt-3">
    <div className="flex h-32 items-end gap-1">{values.map((v, i) => <span key={i} title={`${labels[i]}: ${v}`} className="flex-1 rounded-t bg-[#d0632e]" style={{ height: `${v / top * 100}%`, minHeight: v ? 3 : 0 }} />)}</div>
    <div className="mt-1 flex gap-1 text-[0.6rem] text-secondary">{labels.map((l, i) => <span key={i} className="flex-1 text-center">{i % step === 0 ? l : ""}</span>)}</div>
  </div>;
}
