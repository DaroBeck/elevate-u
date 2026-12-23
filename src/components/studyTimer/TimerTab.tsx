"use client";

import { Pause, Play, Plus, Square } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import {useAccountOwner} from "@/components/auth/AccountStatus";
import {useLegacyFocusRun} from "@/components/hub/FocusTimer";
import {usePlannedStudy} from "@/components/hub/plannedStudyStorage";
import { useHubActivity } from "@/components/hub/hubActivityStorage";
import {
  addDays, customSubject, elapsedMs, formatClock, formatDuration, questionsOn, remainingMs, startOfDay, subjectColour, subjectTotals,
  type TimerMode, type TimerSubject,
} from "@/lib/studyTimer";
import { useTimer } from "./studyTimerStore";
import { useNow, useSubjectChoices, useTimerActions } from "./useStudyTimer";

const modes: { id: TimerMode; label: string; note: string }[] = [
  { id: "stopwatch", label: "Stopwatch", note: "Counts up until you finish" },
  { id: "countdown", label: "Countdown", note: "Counts down, then stops" },
  { id: "pomodoro", label: "Pomodoro", note: "Focus blocks with short breaks" },
];

export function TimerTab() {
  const timer = useTimer();
  const owner=useAccountOwner(),legacy=useLegacyFocusRun(owner??""),planned=usePlannedStudy(owner??"");
  const busy=Boolean(legacy||planned);
  const rows = useHubActivity();
  const choices = useSubjectChoices();
  const actions = useTimerActions();
  const session = timer.session;
  const running = Boolean(session?.runningSince);
  const now = useNow(Boolean(session));
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const subject = session?.subject ?? choices[0];
  const mode = modes.find(m => m.id === timer.mode)!;
  const remaining = session ? remainingMs(session, now) : undefined;
  const big = session ? remaining ?? elapsedMs(session, now) : timer.mode === "countdown" ? timer.countdownMinutes * 60_000 : timer.mode === "pomodoro" ? timer.focusMinutes * 60_000 : 0;
  const done = session ? Math.max(0, questionsOn(rows, now) - session.questionsAtStart) : 0;
  const onBreak = session?.phase === "break";
  const breakLeft = onBreak && session?.breakEndsAt ? Math.max(0, session.breakEndsAt - now) : 0;

  // Today, including the session that's running.
  const dayStart = startOfDay(now);
  const totals = subjectTotals(rows, dayStart, addDays(dayStart, 1));
  if (session) {
    const live = Math.round(elapsedMs(session, now) / 1000);
    const known = totals.find(t => t.key === session.subject.key);
    if (known) known.seconds += live; else totals.push({ key: session.subject.key, name: session.subject.name, seconds: live });
  }
  const todaySeconds = totals.reduce((n, t) => n + t.seconds, 0);
  const order = totals.map(t => t.key);
  const list: (TimerSubject & { seconds: number })[] = [
    ...choices.map(c => ({ ...c, seconds: totals.find(t => t.key === c.key)?.seconds ?? 0 })),
    ...totals.filter(t => !choices.some(c => c.key === t.key) && t.key.startsWith("/")).map(t => ({ key: t.key, name: t.name, seconds: t.seconds })),
  ];

  return <div className="space-y-4">
    <section className="rounded-2xl bg-[var(--surface)] p-4 text-center">
      {!session && <div role="group" aria-label="Timer type" className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-strong)] p-1">
        {modes.map(m => <button key={m.id} type="button" aria-pressed={timer.mode === m.id} onClick={() => actions.setMode(m.id)}
          className={`min-h-9 rounded-lg text-xs font-semibold transition ${timer.mode === m.id ? "bg-primary-light text-foreground shadow-sm" : "text-secondary hover:text-foreground"}`}>{m.label}</button>)}
      </div>}
      {session && <p className="flex items-center justify-center gap-1.5 text-sm font-semibold">
        <span className="size-2 rounded-full" style={{ background: subjectColour(session.subject.key, order) }} />{onBreak ? "Break time" : session.subject.name}
      </p>}
      <p className="mt-2 text-5xl font-extrabold tabular-nums tracking-tight" aria-live="off">{formatClock(onBreak ? breakLeft : big)}</p>
      <p className="mt-1 text-xs text-secondary">{onBreak ? (breakLeft ? "Stretch, drink some water, then back to it" : "Break’s over") : session && done ? `${done} question${done === 1 ? "" : "s"} done` : mode.note}</p>
      {!session && timer.mode !== "stopwatch" && <label className="mt-2 inline-flex items-center gap-2 text-xs text-secondary">
        {timer.mode === "countdown" ? "Minutes" : "Focus minutes"}
        <select className="min-h-8 rounded-lg border border-[var(--surface-border)] bg-primary px-2 text-foreground"
          value={timer.mode === "countdown" ? timer.countdownMinutes : timer.focusMinutes}
          onChange={e => actions.setMinutes(timer.mode === "countdown" ? { countdownMinutes: Number(e.target.value) } : { focusMinutes: Number(e.target.value) })}>
          {(timer.mode === "countdown" ? [10, 15, 20, 30, 45, 60, 90, 120] : [15, 20, 25, 30, 45, 50]).map(n => <option key={n} value={n}>{n}</option>)}
        </select>
        {timer.mode === "pomodoro" && <>Break<select className="min-h-8 rounded-lg border border-[var(--surface-border)] bg-primary px-2 text-foreground" value={timer.breakMinutes}
          onChange={e => actions.setMinutes({ breakMinutes: Number(e.target.value) })}>{[3, 5, 10, 15].map(n => <option key={n} value={n}>{n}</option>)}</select></>}
      </label>}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {session ? <>
          <button type="button" onClick={() => running ? actions.pause() : actions.resume()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-foreground text-sm font-bold text-primary hover:opacity-90">
            {running ? <><Pause className="size-4" aria-hidden="true" />Pause</> : <><Play className="size-4" aria-hidden="true" />{onBreak ? "Start next block" : "Resume"}</>}
          </button>
          <button type="button" onClick={() => actions.finish()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--surface-border-strong)] text-sm font-bold hover:bg-[var(--surface-strong)]">
            <Square className="size-3.5 fill-current" aria-hidden="true" />Finish
          </button>
        </> : <button type="button" disabled={!subject||busy} onClick={() => subject && actions.start(subject)}
          className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-foreground text-sm font-bold text-primary hover:opacity-90 disabled:opacity-50">
          <Play className="size-4" aria-hidden="true" />{busy?"Another focus session is active":subject ? `Start ${subject.name}` : "Pick a subject below"}
        </button>}
      </div>
      {busy&&!session&&<p className="mt-2 text-xs text-secondary">Finish your current session first. <Link href="/hub?view=focus" className="text-accent underline">Open focus controls</Link></p>}
    </section>

    <section>
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-bold">Today <span className="ml-1 text-lg">{formatDuration(todaySeconds)}</span></h3>
        <p className="text-xs text-secondary">{questionsOn(rows, now)} questions</p>
      </div>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-[var(--surface-strong)]" aria-hidden="true">
        {totals.filter(t => t.seconds > 0).map(t => <span key={t.key} style={{ width: `${(t.seconds / Math.max(1, todaySeconds)) * 100}%`, background: subjectColour(t.key, order) }} />)}
      </div>
      <ul className="mt-3 space-y-1.5">
        {list.map(item => {
          const current = session?.subject.key === item.key;
          const live = current && running;
          const colour = subjectColour(item.key, order);
          return <li key={item.key} className={`flex items-center gap-3 rounded-xl px-2 py-2 ${current ? "bg-[var(--surface-strong)]" : "hover:bg-[var(--surface)]"}`}>
            <button type="button" disabled={busy&&!live} onClick={() => live ? actions.pause() : actions.start(item)} aria-label={live ? `Pause ${item.name}` : `Study ${item.name}`}
              className="grid size-9 shrink-0 place-items-center rounded-full" style={{ background: colour + (live ? "" : "26"), color: live ? "#fff" : colour }}>
              {live ? <Pause className="size-4" aria-hidden="true" /> : <Play className="ml-0.5 size-4" aria-hidden="true" />}
            </button>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{item.name}</span>
              <span className="block truncate text-xs text-secondary">{item.detail ?? "Your subject"}{current && done ? ` · ${done} done` : ""}</span>
            </span>
            <span className="text-sm font-semibold tabular-nums">{formatClock(item.seconds * 1000)}</span>
          </li>;
        })}
      </ul>
      {adding ? <form className="mt-2 flex gap-2" onSubmit={e => { e.preventDefault(); const s = customSubject(name); if (s&&!busy) { actions.start(s); setName(""); setAdding(false); } }}>
        <label className="sr-only" htmlFor="timer-custom-subject">Subject name</label>
        <input id="timer-custom-subject" autoFocus value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder="e.g. Homework"
          className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-sm" />
        <button className="min-h-10 rounded-xl bg-accent px-3 text-sm font-semibold text-white">Start</button>
      </form> : <button type="button" onClick={() => setAdding(true)} className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-accent hover:bg-[var(--surface)]">
        <Plus className="size-4" aria-hidden="true" />Another subject
      </button>}
    </section>
  </div>;
}
