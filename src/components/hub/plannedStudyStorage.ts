"use client";

import { useCallback, useSyncExternalStore } from "react";
import { cleanFocusDetails } from "@/lib/focusDetails";
import { weekStart } from "@/lib/hubWeek";
import {
  parsePlannedRun, plannerChanged, plannerStorageKey, plannedPaperKey, plannedRunKey,
  plannedStudyChanged, type PlannedReceipt, type PlannedRun,
} from "@/lib/plannedStudy";
import { seriesDays } from "@/lib/plannerCalendar";
import { nextSpacedReview } from "@/lib/spacedReview";
import { dateKey, parsePlanner, type PlannerEntry } from "@/lib/studyPlanner";
import { projectUsualWeek } from "@/lib/usualWeek";
import { saveHubActivity } from "./hubActivityStorage";
import { readUsualWeek } from "./usualWeekStorage";
import { readWeekPreferences } from "./WeekPreferences";

const cache = new Map<string, {raw: string | null; run: PlannedRun | undefined}>();
export function readPlannedStudy(owner: string) {
  try {
    const key = plannedRunKey(owner), raw = localStorage.getItem(key), old = cache.get(key);
    if (old && old.raw === raw) return old.run;
    const run = parsePlannedRun(raw);
    cache.set(key, {raw, run});
    return run;
  } catch { return; }
}

function subscribe(listener: () => void) {
  const changed = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith("elevateu:planned-study:")) listener();
  };
  window.addEventListener("storage", changed);
  window.addEventListener(plannedStudyChanged, listener);
  return () => { window.removeEventListener("storage", changed); window.removeEventListener(plannedStudyChanged, listener); };
}
const serverSnapshot = () => undefined;
export function usePlannedStudy(owner: string) {
  return useSyncExternalStore(subscribe, useCallback(() => readPlannedStudy(owner), [owner]), serverSnapshot);
}

function writeRun(owner: string, run?: PlannedRun) {
  try {
    if (run) localStorage.setItem(plannedRunKey(owner), JSON.stringify(run));
    else localStorage.removeItem(plannedRunKey(owner));
    window.dispatchEvent(new Event(plannedStudyChanged));
    return true;
  } catch { return false; }
}

export function preparePlannedStudy(owner: string, block: PlannerEntry, subject: string, examDates: readonly string[], now = Date.now()) {
  const existing = readPlannedStudy(owner);
  if (existing) return existing.block.id === block.id && !existing.receipt ? {ok:true as const, run:existing} : {ok:false as const, reason:"busy" as const};
  if (block.status === "done" || block.status === "skipped") return {ok:false as const, reason:"unavailable" as const};
  try {
    const remainingMs = block.duration * 60_000;
    const run: PlannedRun = {
      id: crypto.randomUUID(), block, examDates: [...new Set(examDates)].slice(0, 360), remainingMs,
      deadline: plannedPaperKey(block) ? null : now + remainingMs,
      details: cleanFocusDetails({subject, subjectKey:block.subjectKey, activity:plannedPaperKey(block) ? "Past paper" : block.title}),
    };
    if (writeRun(owner, run)) return {ok:true as const, run};
  } catch { /* Device storage or crypto may be unavailable. */ }
  return {ok:false as const, reason:"unavailable" as const};
}

export function changePlannedClock(owner: string, id: string, change: (run: PlannedRun) => PlannedRun) {
  const run = readPlannedStudy(owner);
  return Boolean(run?.id === id && !run.receipt && !plannedPaperKey(run.block) && writeRun(owner, change(run)));
}

export function discardPlannedStudy(owner: string, id: string) {
  const run = readPlannedStudy(owner);
  if (run?.id !== id || run.receipt) return false;
  if (plannedPaperKey(run.block)) {
    try { localStorage.removeItem("elevateu:planned-paper:v1:" + owner + ":" + id); }
    catch { return false; }
  }
  return writeRun(owner);
}

export type PlannedResult = "done" | "log-only" | "storage" | "obsolete";
export function finishPlannedStudy(owner: string, id: string, receipt: PlannedReceipt): PlannedResult {
  const run = readPlannedStudy(owner);
  if (run?.id !== id) return "obsolete";
  // Freeze the result before making writes. A retry after a storage interruption
  // uses the same duration/end time and same Progress row ID.
  const savedReceipt = run.receipt ?? receipt;
  if (!run.receipt && !writeRun(owner, {...run, receipt: savedReceipt})) return "storage";
  const paper = Boolean(plannedPaperKey(run.block));
  if (savedReceipt.seconds > 0 && !saveHubActivity({
    ...savedReceipt, id: "plan:" + id, kind: paper ? "paper" : "focus",
    ...(paper ? {paperDetails: run.details} : {details: run.details}),
  })) return "storage";

  try {
    const key = plannerStorageKey(owner), existing = parsePlanner(localStorage.getItem(key) ?? "[]");
    const current = existing.find(entry => entry.id === run.block.id);
    if (current?.status === "done") return writeRun(owner) ? "done" : "storage";
    if (!current || current.status === "skipped") return writeRun(owner) ? "log-only" : "storage";
    const completed = new Date(savedReceipt.endedAt), completedOn = dateKey(completed);
    const preferences = readWeekPreferences(owner, weekStart(completedOn));
    const routine = projectUsualWeek(readUsualWeek(owner), seriesDays(completedOn, 46))
      .filter(slot => slot.kind !== "free").map(slot => ({...slot, time: slot.start}));
    const review = nextSpacedReview({
      entry: current, existing:[...existing, ...routine], now:completed, id:crypto.randomUUID(),
      enabled:localStorage.getItem(key + ":auto-review") !== "off",
      busy:preferences.busy, paused:preferences.paused.includes(current.subjectKey ?? ""),
      examDates:run.examDates,
    });
    const handled = review.status === "added" || review.status === "complete" || review.status === "pending";
    const changed: PlannerEntry = {...current,status:"done",completedOn,...(handled ? {reviewHandled:true} : {})};
    const updated = existing.map(entry => entry.id === current.id ? changed : entry);
    if (review.status === "added") {
      // A 10-minute recall review should return to the topic or deck, but
      // should never start a full past-paper timer from the initial block.
      const resource = current.resourceKind==="topic" || current.resourceKind==="cards" ?
        {sourceHref:current.sourceHref,resourceKind:current.resourceKind} : {};
      updated.push({...review.entry,...resource});
    }
    localStorage.setItem(key, JSON.stringify(updated));
    window.dispatchEvent(new Event(plannerChanged));
    return writeRun(owner) ? "done" : "storage";
  } catch { return "storage"; }
}
