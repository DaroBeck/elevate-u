import {cleanPlanting,type Planting} from "./focusPlant";
import {addInterval,cleanIntervals,type FocusInterval} from "./focusTracking";
import { cleanFocusDetails, type FocusDetails } from "./focusDetails";
import { parsePlanResource } from "./planResourceLinks";
import { dateKey, dayAt, parsePlanner, type PlannerEntry } from "./studyPlanner";

export const planRunParam = "planRun";
export const planRunPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export const plannerStorageKey = (owner: string) => "elevateu:study-planner:v1:" + owner;
export const plannerChanged = "elevateu:study-planner";
export const plannedRunKey = (owner: string) => "elevateu:planned-study:v1:" + owner;
export const plannedStudyChanged = "elevateu:planned-study";
export type PlannedReceipt = { endedAt: number; seconds: number; intervals?:FocusInterval[] };
export type PlannedRun = {
  id: string; block: PlannerEntry; details?: FocusDetails; examDates: string[];
  deadline: number | null; remainingMs: number; receipt?: PlannedReceipt; intervals?:FocusInterval[]; planting?:Planting;
};

export function plannedPaperKey(block: PlannerEntry): string | undefined {
  const paper = parsePlanResource({kind: block.resourceKind, label: block.title, href: block.sourceHref}, block.subjectKey);
  if (paper?.kind === "paper") return new URLSearchParams(paper.href.split("?")[1]).get("focusPaper") || undefined;
}

export function plannedRunHref(run: PlannedRun) {
  if (!plannedPaperKey(run.block)) return run.block.sourceHref;
  return run.block.sourceHref + "&" + planRunParam + "=" + run.id;
}

export function plannedRunPlanHref(run: PlannedRun) {
  return "/hub?view=plan&day=" + encodeURIComponent(run.block.date) + "#plan-entry-" + encodeURIComponent(run.block.id);
}

export function parsePlannedRun(raw: string | null): PlannedRun | undefined {
  if (!raw || raw.length > 32_000) return;
  try {
    const row = JSON.parse(raw);
    if (!row || typeof row.id !== "string" || !planRunPattern.test(row.id)) return;
    const [block] = parsePlanner(JSON.stringify([row.block]));
    if (!block || block.status === "done" || block.status === "skipped") return;
    if (!Number.isSafeInteger(row.remainingMs) || row.remainingMs < 0 || row.remainingMs > block.duration * 60_000 ||
      (row.deadline !== null && (!Number.isSafeInteger(row.deadline) || row.deadline < 1))) return;
    const details = cleanFocusDetails(row.details);
    const examDates = Array.isArray(row.examDates) ? [...new Set<string>(row.examDates.filter((date: unknown): date is string =>
      typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(+dayAt(date)) && dateKey(dayAt(date)) === date).slice(0, 360))] : [];
    const receipt = row.receipt && Number.isSafeInteger(row.receipt.endedAt) && row.receipt.endedAt > 0 &&
      Number.isInteger(row.receipt.seconds) && row.receipt.seconds >= 0 && row.receipt.seconds <= 108_000 ? {
        endedAt: row.receipt.endedAt, seconds: row.receipt.seconds, ...(cleanIntervals(row.receipt.intervals)?{intervals:cleanIntervals(row.receipt.intervals)}:{}),
      } : undefined;
    const planting=cleanPlanting(row.planting);
    return {id: row.id, block, details, examDates, deadline: row.deadline, remainingMs: row.remainingMs, receipt,...(planting&&planting.goalMs===block.duration*60000&&!plannedPaperKey(block)?{planting}:{}),...(cleanIntervals(row.intervals)?{intervals:cleanIntervals(row.intervals)}:{})};
  } catch { return; }
}

export function plannedRemaining(run: PlannedRun, now: number) {
  return run.deadline === null ? run.remainingMs : Math.min(run.remainingMs, Math.max(0, run.deadline - now));
}

export function pausePlannedClock(run: PlannedRun, now: number): PlannedRun {
  return run.deadline === null ? run : {...run, deadline: null, remainingMs: plannedRemaining(run, now),intervals:addInterval(run.intervals,run.deadline-run.remainingMs,Math.max(run.deadline-run.remainingMs,Math.min(now,run.deadline)))};
}

export function resumePlannedClock(run: PlannedRun, now: number): PlannedRun {
  return run.deadline === null && run.remainingMs > 0 ? {...run, deadline: now + run.remainingMs} : run;
}

export function plannedFocusReceipt(run: PlannedRun, now: number): PlannedReceipt {
  const intervals=run.deadline===null?run.intervals:addInterval(run.intervals,run.deadline-run.remainingMs,Math.max(run.deadline-run.remainingMs,Math.min(now,run.deadline)));
  return {endedAt: run.deadline === null ? now : Math.min(now, run.deadline), seconds: Math.floor((run.block.duration * 60_000 - plannedRemaining(run, now)) / 1000),...(intervals?{intervals}:{})};
}

export function matchPlannedPaper(run: PlannedRun | undefined, params: URLSearchParams, coursePath: string) {
  if (!run || params.get(planRunParam) !== run.id || run.block.subjectKey !== coursePath) return;
  const key = plannedPaperKey(run.block);
  return key && key === params.get("focusPaper") ? key : undefined;
}
