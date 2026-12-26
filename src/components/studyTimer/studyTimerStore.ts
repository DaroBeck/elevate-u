"use client";

import { useSyncExternalStore } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import {
  defaultTimer, defaultTimerUi, parseTimer, parseTimerUi, sampleGroups,
  type SessionSummary, type StudyGroup, type TimerState, type TimerUi,
} from "@/lib/studyTimer";

// Student data under elevateu: keys, announced on a "storage"-style event so
// every widget (header pill, drawer, hub) stays in step across tabs.
const timerKey = "elevateu:study-timer:v1";
const uiKey = "elevateu:study-timer-ui:v1";
const groupsKey = "elevateu:study-groups:v1";
const sampleKey = "elevateu:study-insights-sample:v1";
const changed = "elevateu:study-timer-change";

function subscribe(callback: () => void) {
  const onStorage = (e: StorageEvent) => { if (!e.key || e.key.startsWith("elevateu:study-timer") || e.key === groupsKey || e.key === sampleKey) callback(); };
  window.addEventListener("storage", onStorage);
  window.addEventListener(changed, callback);
  return () => { window.removeEventListener("storage", onStorage); window.removeEventListener(changed, callback); };
}

function cached<T>(key: string, parse: (raw: string | null) => T, fallback: T) {
  let lastRaw: string | null | undefined, last = fallback;
  return () => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== lastRaw) { lastRaw = raw; last = parse(raw); }
      return last;
    } catch { return fallback; }
  };
}

function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: this tab only */ }
  window.dispatchEvent(new Event(changed));
}

const timerReaders = new Map<string, ReturnType<typeof cached<TimerState>>>();
const timerKeyFor = (owner: string) => owner === "visitor" ? timerKey : timerKey + ":" + encodeURIComponent(owner);
function readTimer(owner: string | null) {
  if (!owner) return defaultTimer;
  const key = timerKeyFor(owner);
  let reader = timerReaders.get(key);
  if (!reader) { reader = cached(key, parseTimer, defaultTimer); timerReaders.set(key, reader); }
  return reader();
}
const readUi = cached(uiKey, parseTimerUi, defaultTimerUi);

export function useTimer() { const owner = useAccountOwner(); return useSyncExternalStore(subscribe, () => readTimer(owner), () => defaultTimer); }
export function getTimer(owner: string | null) { return readTimer(owner); }
export function setTimer(next: TimerState, owner: string | null) { if (owner) save(timerKeyFor(owner), next); }

export function useTimerUi() { return useSyncExternalStore(subscribe, readUi, () => defaultTimerUi); }
export function setTimerUi(patch: Partial<TimerUi>) { save(uiKey, { ...readUi(), ...patch }); }

// --- Groups -------------------------------------------------------------------

export type GroupsState = { joined: string[]; created: StudyGroup[]; active?: string };
const emptyGroups: GroupsState = { joined: ["sample-y13-grind"], created: [], active: "sample-y13-grind" };

function parseGroups(raw: string | null): GroupsState {
  if (!raw) return emptyGroups;
  try {
    const value = JSON.parse(raw);
    const created = Array.isArray(value?.created) ? value.created.filter((g: StudyGroup) =>
      g && typeof g.id === "string" && /^mine-[a-z0-9-]{1,60}$/.test(g.id) && typeof g.name === "string" && g.name.length <= 60 && typeof g.code === "string").slice(0, 20) : [];
    const ids = new Set([...sampleGroups.map(g => g.id), ...created.map((g: StudyGroup) => g.id)]);
    const joined = Array.isArray(value?.joined) ? value.joined.filter((id: unknown) => typeof id === "string" && ids.has(id)).slice(0, 20) : [];
    const active = typeof value?.active === "string" && joined.includes(value.active) ? value.active : joined[0];
    return { joined, created, active };
  } catch { return emptyGroups; }
}
const readGroups = cached(groupsKey, parseGroups, emptyGroups);
export function useGroups() { return useSyncExternalStore(subscribe, readGroups, () => emptyGroups); }
export function setGroups(next: GroupsState) { save(groupsKey, next); }
export function allGroups(state: GroupsState) { return [...state.created, ...sampleGroups]; }

// --- Sample study ---------------------------------------------------------------

// null until the student chooses: then samples show only while they have no study of their own.
const readSample = cached<boolean | null>(sampleKey, raw => raw === "true" ? true : raw === "false" ? false : null, null);
export function useSampleInsights() { return useSyncExternalStore(subscribe, readSample, () => null); }
export function setSampleInsights(on: boolean) { save(sampleKey, on); }

// --- Session summary (this tab only) ----------------------------------------

let summary: SessionSummary | undefined;
let summaryOwner: string | null = null;
const summaryListeners = new Set<() => void>();
export function showSummary(next: SessionSummary | undefined, owner: string | null = null) { summary = next; summaryOwner = next ? owner : null; summaryListeners.forEach(fn => fn()); }
export function useSummary() {
  const owner = useAccountOwner();
  return useSyncExternalStore(fn => { summaryListeners.add(fn); return () => summaryListeners.delete(fn); }, () => owner && summaryOwner === owner ? summary : undefined, () => undefined);
}
