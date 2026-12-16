import type { PreviewAdjustment } from "./realisticPlan";
import { dayKey, type HubActivity } from "./hubActivity";
import { dateKey, dayAt, type PlannerEntry } from "./studyPlanner";

export function shiftWeek(date: string, weeks: number) {
  const day = dayAt(date);
  day.setDate(day.getDate() - (day.getDay() + 6) % 7 + weeks * 7);
  return dateKey(day);
}

export function weekStart(date: string) {
  return shiftWeek(date, 0);
}

export function weeklyTrackedSeconds(activities: readonly HubActivity[], day: string, now: number) {
  const before = weekStart(day), after = shiftWeek(day, 1);
  return activities.reduce((seconds, activity) => {
    const date = dayKey(activity.endedAt);
    return date >= before && date < after && activity.endedAt <= now ? seconds + activity.seconds : seconds;
  }, 0);
}

export function weekReview(entries:readonly PlannerEntry[], day:string, seconds:number, today=day) {
  const from = weekStart(day), end = shiftWeek(day, 1);
  const within = (date:string) => date >= from && date < end;
  const original = entries.filter(e => within(e.movedFrom ?? e.date));
  const actual = entries.filter(e => within(e.date));
  // The initial commitment belongs to its original week. A moved session can
  // count as done or skipped in its destination week without doubling the plan.
  const done = entries.filter(e => e.status === "done" && within(e.completedOn ?? e.date)).length;
  const skipped = actual.filter(e => e.status === "skipped").length;
  const moved = original.filter(e => Boolean(e.movedFrom) || e.status === "moved").length;
  const passed = actual.filter(e => e.status !== "done" && e.status !== "skipped" && e.date < today).length;
  const suggestion = skipped + passed >= 2 ? "Replace two longer sessions with one 15-minute slot you can realistically protect." :
    moved >= 2 ? "Book one session at a time you rarely need to move." :
    done > 0 || seconds > 0 ? "Keep the slot that worked and use it to retry one tricky question." :
    !original.length ? "Put one 15-minute session in your plan to give yourself a starting point." :
    "Make the next session easier to start: pick the exact question or resource beforehand.";
  const adjustment: PreviewAdjustment = skipped + passed >= 2 ? "shorter" : moved >= 2 ? "protect" : done > 0 || seconds > 0 ? "retry" : !original.length ? "starter" : "specific";
  return { adjustment, planned:original.length, plannedMinutes:original.reduce((sum,e)=>sum+(e.originalDuration??e.duration),0), done, skipped, moved, loggedMinutes:Math.floor(Math.max(0,seconds)/60), suggestion };
}

/** Busy weeks end on Sunday. Old sessions aren't rolled forward or replaced. */
export function busyWeekSlots(entries: readonly PlannerEntry[], day: string) {
  const from = weekStart(day), before = shiftWeek(day, 1);
  const used = entries.filter(entry => {
    const wasBooked = entry.movedFrom ?? entry.date;
    return (wasBooked >= from && wasBooked < before) || (entry.date >= from && entry.date < before);
  }).length;
  return { remaining: Math.max(0, 2 - used), before };
}
