// The site-wide study timer: one session at a time, kept in localStorage so it
// survives page changes and reloads. Pure helpers only; see
// components/studyTimer/studyTimerStore.ts for storage and React hooks.

import {cleanPlanting,plantingReceipt,validSpecies,type Planting,type PlantReceipt} from "./focusPlant";
import {speciesFor} from "./forest";
import { dayKey, type HubActivity } from "./hubActivity";
import {focusResourceHref} from "./focusResource";
import {addInterval,cleanIntervals,type FocusInterval} from "./focusTracking";

export type TimerMode = "stopwatch" | "countdown" | "pomodoro";
export type TimerTab = "timer" | "groups" | "boards" | "insights";
export type TimerSubject = { key: string; name: string; detail?: string };
export type PomodoroPhase = "focus" | "break";

export type TimerSession = {
  id: string;
  subject: TimerSubject;
  startedAt: number;
  /** When the clock last started running, or null while paused. */
  runningSince: number | null;
  /** Focus time banked before runningSince. */
  accumulatedMs: number;
  /** Questions marked today when the session began. */
  questionsAtStart: number;
  /** Optional actual task selected at the focus launchpad. */
  activity?: string;
  resourceHref?:string;
  taskId?:string;
  intervals?:FocusInterval[];
  planting?:Planting;
  /** Countdown and Pomodoro: the focus time this run is aiming for. */
  targetMs?: number;
  phase?: PomodoroPhase;
  /** Pomodoro break end, while on a break. */
  breakEndsAt?: number;
  rounds?: number;
};

export type TimerState = {
  mode: TimerMode;
  countdownMinutes: number;
  focusMinutes: number;
  breakMinutes: number;
  longBreakMinutes?:number;
  longBreakEvery?:number;
  session: TimerSession | null;
  recent: TimerSubject[];
};

export type TimerUi = { open: boolean; tab: TimerTab; docked: boolean; x: number; y: number };

export const defaultTimer: TimerState = { mode: "stopwatch", countdownMinutes: 30, focusMinutes: 25, breakMinutes: 5, longBreakMinutes:15,longBreakEvery:4, session: null, recent: [] };
export const defaultTimerUi: TimerUi = { open: false, tab: "timer", docked: false, x: -1, y: -1 };

const minute = 60_000;
const subjectKeyPattern = /^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$|^custom:[a-z0-9-]{1,60}$/;

function cleanText(value: unknown, max = 72) {
  return typeof value === "string" ? value.replace(/[\p{Cc}\p{Cf}]/gu, "").trim().replace(/\s+/g, " ").slice(0, max) : "";
}

export function cleanSubject(value: unknown): TimerSubject | undefined {
  if (!value || typeof value !== "object") return;
  const row = value as Partial<TimerSubject>;
  const name = cleanText(row.name);
  if (!name || typeof row.key !== "string" || !subjectKeyPattern.test(row.key)) return;
  const detail = cleanText(row.detail, 90);
  return { key: row.key, name, ...(detail ? { detail } : {}) };
}

const int = (value: unknown, min: number, max: number, fallback: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max ? value as number : fallback;
const time = (value: unknown) => Number.isSafeInteger(value) && (value as number) > 0 ? value as number : undefined;

export function parseTimer(raw: string | null): TimerState {
  if (!raw || raw.length > 20_000) return defaultTimer;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object") return defaultTimer;
    const mode: TimerMode = value.mode === "countdown" || value.mode === "pomodoro" ? value.mode : "stopwatch";
    const recent = Array.isArray(value.recent) ? value.recent.map(cleanSubject).filter(Boolean).slice(0, 64) as TimerSubject[] : [];
    let session: TimerSession | null = null;
    const s = value.session;
    const subject = cleanSubject(s?.subject);
    if (s && subject && typeof s.id === "string" && /^timer:[a-zA-Z0-9-]{1,100}$/.test(s.id) && time(s.startedAt)) {
      session = {
        id: s.id, subject, startedAt: s.startedAt,
        runningSince: time(s.runningSince) ?? null,
        accumulatedMs: int(s.accumulatedMs, 0, 24 * 60 * minute, 0),
        questionsAtStart: int(s.questionsAtStart, 0, 10_000, 0),
        ...(cleanText(s.activity) ? {activity:cleanText(s.activity)} : {}),
        ...(focusResourceHref(s.resourceHref)?{resourceHref:focusResourceHref(s.resourceHref)}:{}),
        ...(typeof s.taskId==="string"&&/^[a-zA-Z0-9:_-]{1,100}$/.test(s.taskId)?{taskId:s.taskId}:{}),
        ...(cleanPlanting(s.planting)?{planting:cleanPlanting(s.planting)}:{}),
        ...(cleanIntervals(s.intervals)?{intervals:cleanIntervals(s.intervals)}:{}),
        ...(time(s.targetMs) && s.targetMs <= 12 * 60 * minute ? { targetMs: s.targetMs } : {}),
        ...(s.phase === "focus" || s.phase === "break" ? { phase: s.phase } : {}),
        ...(time(s.breakEndsAt) ? { breakEndsAt: s.breakEndsAt } : {}),
        ...(Number.isInteger(s.rounds) && s.rounds >= 0 && s.rounds < 100 ? { rounds: s.rounds } : {}),
      };
    }
    return {
      mode,
      countdownMinutes: int(value.countdownMinutes, 1, 600, 30),
      focusMinutes: int(value.focusMinutes, 5, 120, 25),
      breakMinutes: int(value.breakMinutes, 1, 60, 5),
      longBreakMinutes:int(value.longBreakMinutes,1,60,15),longBreakEvery:int(value.longBreakEvery,2,8,4),
      session, recent,
    };
  } catch { return defaultTimer; }
}

export function parseTimerUi(raw: string | null): TimerUi {
  try {
    const value = raw ? JSON.parse(raw) : null;
    if (!value || typeof value !== "object") return defaultTimerUi;
    const tab: TimerTab = ["timer", "groups", "boards", "insights"].includes(value.tab) ? value.tab : "timer";
    return { open: value.open === true, tab, docked: value.docked === true,
      x: Number.isFinite(value.x) ? value.x : -1, y: Number.isFinite(value.y) ? value.y : -1 };
  } catch { return defaultTimerUi; }
}

export function elapsedMs(session: TimerSession, now: number) {
  return session.accumulatedMs + (session.runningSince ? Math.max(0, now - session.runningSince) : 0);
}

export function remainingMs(session: TimerSession, now: number) {
  return session.targetMs === undefined ? undefined : Math.max(0, session.targetMs - elapsedMs(session, now));
}

export function isRunning(state: TimerState) { return Boolean(state.session?.runningSince); }

function remember(recent: TimerSubject[], subject: TimerSubject) {
  return [subject, ...recent.filter(item => item.key !== subject.key)].slice(0, 64);
}

export function startSession(state: TimerState, subject: TimerSubject, now: number, questionsToday: number, id: string, activity?:string, resourceHref?:string, taskId?:string, plantChoice?:{species?:number;goalMinutes?:number}): TimerState {
  if (state.session) return state;
  const targetMs = state.mode === "countdown" ? state.countdownMinutes * minute : state.mode === "pomodoro" ? state.focusMinutes * minute : undefined;
  const chosen=validSpecies(plantChoice?.species)?plantChoice.species:speciesFor(subject.name);
  const goal=targetMs??(Number.isInteger(plantChoice?.goalMinutes)&&plantChoice!.goalMinutes!>=5&&plantChoice!.goalMinutes!<=120?plantChoice!.goalMinutes!*minute:10*minute);
  const planting=cleanPlanting({species:chosen,goalMs:goal});
  return {
    ...state, recent: remember(state.recent, subject),
    session: { id, subject, startedAt: now, runningSince: now, accumulatedMs: 0, questionsAtStart: questionsToday, intervals:[],...(planting?{planting}:{}),
      ...(taskId&&/^[a-zA-Z0-9:_-]{1,100}$/.test(taskId)?{taskId}:{}),
      ...(cleanText(activity)?{activity:cleanText(activity)}:{}),
      ...(focusResourceHref(resourceHref)?{resourceHref:focusResourceHref(resourceHref)}:{}),
      ...(targetMs ? { targetMs } : {}), ...(state.mode === "pomodoro" ? { phase: "focus" as const, rounds: 0 } : {}) },
  };
}

export function pauseSession(state: TimerState, now: number): TimerState {
  const s = state.session;
  if (!s?.runningSince) return state;
  const banked=Math.min(elapsedMs(s,now),s.targetMs??108_000_000);
  const end=s.runningSince+Math.max(0,banked-s.accumulatedMs);
  return { ...state, session: { ...s, runningSince: null, accumulatedMs: banked, intervals:addInterval(s.intervals,s.runningSince,end) } };
}

export function resumeSession(state: TimerState, now: number): TimerState {
  const s = state.session;
  if (!s || s.runningSince) return state;
  // Resuming from a Pomodoro break starts the next focus block.
  if (s.phase === "break") return { ...state, session: { ...s, phase: "focus", breakEndsAt: undefined, runningSince: now,
    targetMs: s.accumulatedMs + state.focusMinutes * minute } };
  return { ...state, session: { ...s, runningSince: now } };
}

/** Switch the running session to another subject: the time so far stays with the old one. */
export function switchSubject(state: TimerState, subject: TimerSubject, now: number, questionsToday: number, id: string) {
  const finished = finishSession(state, now);
  return { finished, state: startSession(finished.state, subject, now, questionsToday, id) };
}

/**
 * Advance a countdown or Pomodoro past its target. A countdown finishes; a
 * Pomodoro focus block pauses into a break. Returns the same state when nothing is due.
 */
export function tick(state: TimerState, now: number): { state: TimerState; due?: "finish" | "break" | "break-over" } {
  const s = state.session;
  if (!s) return { state };
  if (s.phase === "break" && s.breakEndsAt && now >= s.breakEndsAt) {
    return { state: { ...state, session: { ...s, breakEndsAt: undefined } }, due: "break-over" };
  }
  if (!s.runningSince || s.targetMs === undefined || elapsedMs(s, now) < s.targetMs) return { state };
  const banked = { ...s, runningSince: null, accumulatedMs: s.targetMs, intervals:addInterval(s.intervals,s.runningSince,s.runningSince+Math.max(0,s.targetMs-s.accumulatedMs)) };
  if (state.mode === "pomodoro") {
    return { state: { ...state, session: { ...banked, phase: "break", rounds: (s.rounds ?? 0) + 1, breakEndsAt: now + (((s.rounds??0)+1)%(state.longBreakEvery??4)===0?(state.longBreakMinutes??15):state.breakMinutes) * minute } }, due: "break" };
  }
  return { state: { ...state, session: banked }, due: "finish" };
}

export type SessionSummary = { id: string; subject: TimerSubject; activity?:string; seconds: number; questions: number; rounds?:number; taskId?:string; planting?:PlantReceipt; startedAt: number; endedAt: number };

export function finishSession(state: TimerState, now: number, questionsToday?: number): { state: TimerState; summary?: SessionSummary; activity?: HubActivity } {
  const s = state.session;
  if (!s) return { state };
  const ms=Math.min(108_000_000,elapsedMs(s,now),s.targetMs??Infinity);
  const seconds=Math.round(ms/1000);
  const intervals=s.runningSince?addInterval(s.intervals,s.runningSince,s.runningSince+Math.max(0,ms-s.accumulatedMs)):s.intervals;
  const planting=s.planting?plantingReceipt(s.planting,ms):undefined;
  const summary: SessionSummary = { id: s.id, subject: s.subject, ...(s.activity?{activity:s.activity}:{}), seconds, startedAt: s.startedAt, endedAt: now, rounds:s.rounds,taskId:s.taskId,...(planting?{planting}:{}),
    questions: questionsToday === undefined ? 0 : Math.max(0, questionsToday - s.questionsAtStart) };
  const activity: HubActivity | undefined = seconds >= 30 ? {
    id: s.id, kind: "focus", endedAt: now, seconds,
    details: { subject: s.subject.name, activity: s.activity || "Study timer", subjectKey:s.subject.key, ...(s.taskId?{taskId:s.taskId}:{}), ...(intervals?{intervals}:{}),rounds:s.rounds??0,mode:state.mode,...(planting?{planting}:{}) },
  } : undefined;
  return { state: { ...state, session: null }, summary, activity };
}

// --- Subjects ----------------------------------------------------------------

export const subjectPalette = ["#4f7df3", "#f0793a", "#2bb673", "#e2589b", "#9b6cf0", "#e0b12e", "#22b5b0", "#e05252"];

export function subjectColour(key: string, order?: string[]) {
  const index = order?.indexOf(key) ?? -1;
  if (index >= 0) return subjectPalette[index % subjectPalette.length];
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return subjectPalette[hash % subjectPalette.length];
}

export function customSubject(name: string): TimerSubject | undefined {
  const clean = cleanText(name, 40);
  const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return clean && slug ? { key: "custom:" + slug, name: clean } : undefined;
}

// --- Activity summaries ------------------------------------------------------

export type SubjectTotal = { key: string; name: string; seconds: number };

function subjectOf(row: HubActivity): { key: string; name: string } {
  const details = row.details ?? row.paperDetails;
  const name = details?.subject || (row.kind === "paper" ? "Past papers" : "Other study");
  return { key: details?.subjectKey ?? "name:" + name.toLowerCase(), name };
}

/** Study seconds per subject between from (inclusive) and to (exclusive). */
export function subjectTotals(rows: HubActivity[], from: number, to: number): SubjectTotal[] {
  const totals = new Map<string, SubjectTotal>();
  for (const row of rows) {
    if (row.endedAt < from || row.endedAt >= to || row.seconds <= 0) continue;
    const { key, name } = subjectOf(row);
    const total = totals.get(key) ?? { key, name, seconds: 0 };
    total.seconds += row.seconds;
    totals.set(key, total);
  }
  return [...totals.values()].sort((a, b) => b.seconds - a.seconds);
}

export function startOfDay(ms: number) { const d = new Date(ms); d.setHours(0, 0, 0, 0); return +d; }
export function startOfWeek(ms: number) { const d = new Date(startOfDay(ms)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return +d; }
export function addDays(ms: number, days: number) { const d = new Date(ms); d.setDate(d.getDate() + days); return +d; }

export type DayStudy = { start: number; key: string; seconds: number; subjects: SubjectTotal[]; questions: number };

export function dailyStudy(rows: HubActivity[], from: number, days: number): DayStudy[] {
  return Array.from({ length: days }, (_, i) => {
    const start = addDays(from, i), end = addDays(from, i + 1);
    const subjects = subjectTotals(rows, start, end);
    const questions = rows.filter(r => r.endedAt >= start && r.endedAt < end).reduce((n, r) => n + (r.questions ?? 0), 0);
    return { start, key: dayKey(start), seconds: subjects.reduce((n, s) => n + s.seconds, 0), subjects, questions };
  });
}

export function questionsOn(rows: HubActivity[], day: number) {
  const start = startOfDay(day), end = addDays(start, 1);
  return rows.filter(r => r.endedAt >= start && r.endedAt < end).reduce((n, r) => n + (r.questions ?? 0), 0);
}

export function formatClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor(total % 3600 / 60), s = total % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}

export function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600), m = Math.round(seconds % 3600 / 60);
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

// --- Sample data ---------------------------------------------------------------
// Invented people, groups and study history so the social and insight views can
// be tried before friends join. Always labelled as samples in the UI.

function seeded(seed: number) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10_000) / 10_000; };
}

export const sampleSubjects: TimerSubject[] = [
  { key: "/a-level/biology/ocr-a", name: "Biology A", detail: "OCR A Level" },
  { key: "/a-level/mathematics/edexcel", name: "Maths", detail: "Edexcel A Level" },
  { key: "/a-level/chemistry/aqa", name: "Chemistry", detail: "AQA A Level" },
];

/** Twelve weeks of invented study up to yesterday, for the "Add sample study" switch. */
export function sampleActivity(now: number): HubActivity[] {
  const today = startOfDay(now), rows: HubActivity[] = [], rand = seeded(Math.floor(today / 864e5));
  for (let d = 84; d >= 1; d--) {
    const day = addDays(today, -d);
    if (rand() < 0.18) continue;
    sampleSubjects.forEach((subject, i) => {
      if (rand() < 0.35) return;
      const seconds = Math.round((20 + rand() * (i === 0 ? 70 : 50)) * 60);
      rows.push({ id: `sample:${d}:${i}`, kind: "focus", endedAt: day + (16 + i) * 3600_000, seconds,
        details: { subject: subject.name, subjectKey: subject.key, activity: "Study timer" } });
    });
    const questions = Math.floor(rand() * 9);
    if (questions) rows.push({ id: `sample:q:${d}`, kind: "questions", endedAt: day + 20 * 3600_000, seconds: 0, questions });
  }
  return rows;
}

export const sampleWeakTopics = [
  { topic: "Gene expression", subject: "Biology A", lost: 88, of: 165 },
  { topic: "Equilibria", subject: "Chemistry", lost: 61, of: 114 },
  { topic: "Respiration", subject: "Biology A", lost: 7, of: 15 },
  { topic: "Trigonometric identities", subject: "Maths", lost: 4, of: 8 },
];

export type GroupMember = { id: string; name: string; subject?: string; secondsToday: number; weekSeconds: number; monthSeconds: number; studyingSince?: number; you?: boolean };
export type StudyGroup = {
  id: string; name: string; description: string; subject: string; year: string; board: string;
  visibility: "public" | "private"; capacity: number; code: string; dailyTargetMinutes: number; sample?: boolean; createdAt?: number;
};

const firstNames = ["Maya", "Priya", "Ife", "Sam", "Leo", "Noor", "Aisha", "Tom", "Zara", "Ben", "Chloe", "Omar", "Ella", "Jay", "Ruby", "Kofi", "Hana", "Max", "Lily", "Dev", "Isla", "Theo", "Amara", "Finn", "Sofia", "Rayan", "Grace", "Luca", "Mei", "Adam"];
const sampleSubjectNames = ["Biology", "Chemistry", "Maths", "Physics", "English", "History", "Geography", "Psychology", "Economics", "Computer Science"];

export const sampleGroups: StudyGroup[] = [
  { id: "sample-edexcel-maths", name: "Edexcel Maths grind", description: "Aiming for A*. Most of us do an hour after school.", subject: "Maths", year: "Year 13", board: "Edexcel", visibility: "public", capacity: 50, code: "MATHS7", dailyTargetMinutes: 60, sample: true },
  { id: "sample-late-night", name: "Late night library", description: "Evenings. Any subject. Done by ten.", subject: "Any subject", year: "Any year", board: "Any board", visibility: "public", capacity: 50, code: "LIBRARY", dailyTargetMinutes: 90, sample: true },
  { id: "sample-y13-chem", name: "Year 13 Chemistry", description: "Organic every Tuesday, past papers at the weekend.", subject: "Chemistry", year: "Year 13", board: "AQA", visibility: "public", capacity: 50, code: "CHEM13", dailyTargetMinutes: 75, sample: true },
  { id: "sample-gcse-maths", name: "GCSE Maths 7 to 9", description: "Higher tier. Grade 7 topics and up.", subject: "Maths", year: "Year 11", board: "Any board", visibility: "public", capacity: 50, code: "GCSE79", dailyTargetMinutes: 45, sample: true },
  { id: "sample-gcse-any", name: "GCSE all-rounders", description: "Ten subjects, one group. Keep each other going.", subject: "Any subject", year: "Year 11", board: "Any board", visibility: "public", capacity: 50, code: "ALLGCSE", dailyTargetMinutes: 120, sample: true },
  { id: "sample-physics-12", name: "Physics problem solvers", description: "Year 12 OCR A. Mechanics first, then fields.", subject: "Physics", year: "Year 12", board: "OCR A", visibility: "public", capacity: 40, code: "PHYS12", dailyTargetMinutes: 60, sample: true },
  { id: "sample-bio-mocks", name: "Biology mock season", description: "Mocks in January. Two papers a week until then.", subject: "Biology", year: "Year 13", board: "OCR A", visibility: "public", capacity: 50, code: "BIOMOCK", dailyTargetMinutes: 60, sample: true },
  { id: "sample-english-lit", name: "English Lit essays", description: "One timed essay a day, swap and mark on Sundays.", subject: "English", year: "Year 11", board: "AQA", visibility: "public", capacity: 30, code: "ENGLIT", dailyTargetMinutes: 40, sample: true },
  { id: "sample-early-birds", name: "Early birds", description: "Before school, 6:30 to 7:30. Cameras off, focus on.", subject: "Any subject", year: "Any year", board: "Any board", visibility: "public", capacity: 50, code: "EARLY", dailyTargetMinutes: 60, sample: true },
  { id: "sample-y13-grind", name: "Year 13 grind", description: "Private group for our sixth form. Two hours a day minimum.", subject: "Any subject", year: "Year 13", board: "Any board", visibility: "private", capacity: 20, code: "Y13GRIND", dailyTargetMinutes: 120, sample: true },
];

function hashText(text: string) { let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; }

/** The invented members of a sample group, for today. */
export function sampleMembers(group: StudyGroup, now: number): GroupMember[] {
  const day = Math.floor(startOfDay(now) / 864e5);
  const rand = seeded(hashText(group.id) + day);
  const size = group.id === "sample-y13-grind" ? 6 : 6 + Math.floor(rand() * 10);
  const used = new Set<string>();
  const hours = new Date(now).getHours() + new Date(now).getMinutes() / 60;
  return Array.from({ length: size }, (_, i) => {
    let name = firstNames[Math.floor(rand() * firstNames.length)];
    while (used.has(name)) name = firstNames[(firstNames.indexOf(name) + 1) % firstNames.length];
    used.add(name);
    const subject = group.subject === "Any subject" ? sampleSubjectNames[Math.floor(rand() * sampleSubjectNames.length)] : group.subject;
    const pace = 0.2 + rand();
    const secondsToday = Math.round(Math.min(hours, 16) * pace * 600 * (0.6 + rand() * 0.6));
    const studying = rand() < (hours > 7 && hours < 23 ? 0.5 : 0.1) && i < size - 1;
    return { id: `${group.id}:${i}`, name, subject, secondsToday,
      weekSeconds: secondsToday + Math.round(pace * 5 * 3600 * (0.5 + rand())), monthSeconds: secondsToday + Math.round(pace * 22 * 3600 * (0.5 + rand())),
      ...(studying ? { studyingSince: now - Math.round(rand() * 50) * 60_000 } : {}) };
  });
}

export function liveSeconds(member: GroupMember, now: number) {
  return member.secondsToday + (member.studyingSince ? Math.max(0, Math.round((now - member.studyingSince) / 1000)) : 0);
}

export function groupCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
}
