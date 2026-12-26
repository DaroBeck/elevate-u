"use client";

import { usePathname } from "next/navigation";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { useEffect, useMemo, useState } from "react";
import { saveHubActivity, useHubActivity } from "@/components/hub/hubActivityStorage";
import { useStudy } from "@/components/study/studyStorage";
import {quickFocus} from "@/components/hub/FocusTimer";
import {readPlannedStudy} from "@/components/hub/plannedStudyStorage";
import { finishSession, pauseSession, questionsOn, resumeSession, startSession, tick, type TimerState, type TimerSubject } from "@/lib/studyTimer";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";
import { getTimer, setTimer, setTimerUi, showSummary, useTimer } from "./studyTimerStore";

/** Re-renders every `ms` while `active`. */
export function useNow(active: boolean, ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const frame = requestAnimationFrame(() => setNow(Date.now()));
    const timer = setInterval(() => setNow(Date.now()), ms);
    return () => { cancelAnimationFrame(frame); clearInterval(timer); };
  }, [active, ms]);
  return now;
}

/** The course this page belongs to, e.g. /gcse/biology/aqa/past-papers → GCSE Biology, AQA. */
export function subjectForPath(path: string | null): TimerSubject | undefined {
  const [level, slug, board] = (path ?? "").split("/").filter(Boolean);
  if (!level || !slug || !board || !Object.hasOwn(levelLabels, level)) return;
  const name = resolveSubjectForLevel(level as Level, slug);
  const boardName = name ? examBoardsFor(level as Level, name).find(b => b.code === board)?.name : undefined;
  if (!name || !boardName) return;
  return { key: `/${level}/${slug}/${board}`, name, detail: `${boardName} ${levelLabels[level as Level]}` };
}

export function usePageSubject() {
  const path = usePathname();
  return useMemo(() => subjectForPath(path), [path]);
}

/** Subjects to offer: this page's, recent ones and those on the student's desk. */
export function useSubjectChoices(): TimerSubject[] {
  const page = usePageSubject();
  const timer = useTimer();
  const { subjects } = useStudy();
  return useMemo(() => {
    const out = new Map<string, TimerSubject>();
    const add = (s?: TimerSubject) => { if (s && !out.has(s.key)) out.set(s.key, s); };
    add(page);
    timer.recent.forEach(add);
    subjects.forEach(s => add({ key: s.path, name: s.name, detail: [s.board, s.level].filter(Boolean).join(" ") }));
    return [...out.values()];
  }, [page, timer.recent, subjects]);
}

function newId() { return "timer:" + (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)); }

export function useTimerActions() {
  const owner = useAccountOwner();
  const rows = useHubActivity();
  const questionsToday = () => questionsOn(rows, Date.now());
  const commit = (next: TimerState) => setTimer(next, owner);
  const finish = (show = true) => {
    const result = finishSession(getTimer(owner), Date.now(), questionsToday());
    if (result.activity&&!saveHubActivity(result.activity, owner)) return false;
    commit(result.state);
    if (show && result.summary) showSummary(result.summary, owner);
    return true;
  };
  return {
    start(subject: TimerSubject, activity?:string, resourceHref?:string,taskId?:string,plantChoice?:{species?:number;goalMinutes?:number}) {
      if(!owner||readPlannedStudy(owner)||quickFocus(owner,25,false)==="busy")return;
      const current = getTimer(owner);
      if (current.session) {
        if (current.session.subject.key === subject.key&&(!taskId||current.session.taskId===taskId)) { commit(resumeSession(current, Date.now())); return; }
        if(!finish(false))return;
      }
      commit(startSession(getTimer(owner), subject, Date.now(), questionsToday(), newId(),activity,resourceHref,taskId,plantChoice));
    },
    pause() { commit(pauseSession(getTimer(owner), Date.now())); },
    resume() { commit(resumeSession(getTimer(owner), Date.now())); },
    finish,
    setMode(mode: TimerState["mode"]) { const t = getTimer(owner); if (!t.session) commit({ ...t, mode }); },
    setMinutes(patch: Partial<Pick<TimerState, "countdownMinutes" | "focusMinutes" | "breakMinutes" | "longBreakMinutes" | "longBreakEvery">>) { commit({ ...getTimer(owner), ...patch }); },
    open(tab?: "timer" | "groups" | "boards" | "insights") { setTimerUi({ open: true, ...(tab ? { tab } : {}) }); },
  };
}

/** Moves countdowns and Pomodoros on when their time is up; mounted once per tab. */
export function useTimerTicker() {
  const owner = useAccountOwner();
  const timer = useTimer();
  const rows = useHubActivity();
  const active = Boolean(timer.session?.runningSince || timer.session?.breakEndsAt);
  const now = useNow(active, 1000);
  useEffect(() => {
    if (!active) return;
    const { state, due } = tick(getTimer(owner), now);
    if (!due) return;
    if (due === "finish") {
      const result = finishSession(state, now, questionsOn(rows, now));
      if (result.activity&&!saveHubActivity(result.activity, owner))return;
      setTimer(result.state, owner);
      if (result.summary) showSummary(result.summary, owner);
      chime();
    } else {
      setTimer(state, owner);
      chime();
    }
  }, [active, now, rows, owner]);
}

function chime() {
  try {
    const AudioContext = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof window.AudioContext }).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.value = 880; gain.gain.setValueAtTime(0.08, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
    osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.8);
  } catch { /* sound is optional */ }
}
