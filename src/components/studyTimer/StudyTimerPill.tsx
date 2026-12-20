"use client";

import { Pause, Play, Square } from "lucide-react";
import { useHubActivity } from "@/components/hub/hubActivityStorage";
import { elapsedMs, formatClock, questionsOn, remainingMs, subjectColour } from "@/lib/studyTimer";
import { setTimerUi, useTimer, useTimerUi } from "./studyTimerStore";
import { useNow, usePageSubject, useTimerActions } from "./useStudyTimer";

/** The study timer in the site header: play, the subject, the clock and questions done. */
export function StudyTimerPill() {
  const timer = useTimer();
  const ui = useTimerUi();
  const page = usePageSubject();
  const rows = useHubActivity();
  const actions = useTimerActions();
  const session = timer.session;
  const running = Boolean(session?.runningSince);
  const now = useNow(running);
  const subject = session?.subject ?? page ?? timer.recent[0];
  const shown = session ? (remainingMs(session, now) ?? elapsedMs(session, now)) : 0;
  const done = session ? Math.max(0, questionsOn(rows, now) - session.questionsAtStart) : 0;
  const onBreak = session?.phase === "break";

  const toggle = () => {
    if (running) actions.pause();
    else if (session) actions.resume();
    else if (subject) actions.start(subject);
    else setTimerUi({ open: true, tab: "timer" });
  };

  return (
    <div className={`flex h-10 items-center gap-1 rounded-full border border-[var(--surface-border-strong)] bg-[var(--surface)] pl-1 text-sm ${session ? "pr-1.5" : "pr-1 2xl:pr-1.5"}`}>
      <button type="button" onClick={toggle} aria-label={running ? "Pause study timer" : session ? "Resume study timer" : subject ? `Start studying ${subject.name}` : "Open the study timer"}
        className="grid size-8 shrink-0 place-items-center rounded-full text-white transition hover:opacity-90"
        style={{ background: subject ? subjectColour(subject.key) : "var(--site-action)" }}>
        {running ? <Pause className="size-3.5" aria-hidden="true" /> : <Play className="ml-0.5 size-3.5" aria-hidden="true" />}
      </button>
      <button type="button" onClick={() => setTimerUi({ open: !ui.open })} aria-expanded={ui.open} aria-controls="study-drawer"
        className={`min-h-8 items-center gap-1.5 rounded-full px-1.5 hover:bg-[var(--surface-strong)] ${session ? "flex" : "hidden sm:flex lg:hidden 2xl:flex"}`}>
        <span className="hidden max-w-28 truncate text-xs font-medium text-secondary 2xl:inline">{onBreak ? "Break" : subject ? (session ? subject.name : `Study ${subject.name}`) : "Study timer"}</span>
        <span className="font-semibold tabular-nums">{formatClock(shown)}</span>
        {session && done > 0 && <span className="hidden rounded-full bg-[var(--surface-strong)] px-1.5 py-0.5 text-[0.7rem] font-semibold sm:inline lg:hidden xl:inline">{done} done</span>}
      </button>
      {session && <button type="button" onClick={() => actions.finish()} aria-label="Stop and see what you got done"
        className="hidden size-7 shrink-0 place-items-center rounded-full text-secondary sm:grid lg:max-[1399px]:hidden hover:bg-[var(--surface-strong)] hover:text-foreground">
        <Square className="size-3 fill-current" aria-hidden="true" />
      </button>}
    </div>
  );
}
