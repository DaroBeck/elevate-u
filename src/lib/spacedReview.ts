import { dateKey, dayAt, type PlannerEntry } from "./studyPlanner";

// Practical defaults, not a prediction of an individual student's memory.
// For evidence on spacing rather than these specific intervals: PMID 19076480.
const intervals = [1, 3, 7, 14, 30] as const;
const reviewMinutes = 10;
const open = (entry: PlannerEntry) => entry.status !== "done" && entry.status !== "skipped";
const start = (date: string, time: string) => +new Date(`${date}T${time}:00`);
const shift = (day: string, by: number) => {
  const date = dayAt(day);
  date.setDate(date.getDate() + by);
  return dateKey(date);
};

export function nextSpacedReview({
  entry, existing, now, id, enabled, needsPractice = false, busy = false, paused = false, examDates = [],
}: {
  entry: PlannerEntry; existing: readonly PlannerEntry[]; now: Date; id: string; enabled: boolean;
  needsPractice?: boolean; busy?: boolean; paused?: boolean; examDates?: readonly string[];
}): { status: "added"; entry: PlannerEntry } | { status: "off" | "complete" | "full" | "pending" } {
  if (!enabled || entry.noReview || entry.reviewHandled || !open(entry)) return { status: "off" };
  const stage = needsPractice && entry.reviewStage !== undefined ? entry.reviewStage : (entry.reviewStage ?? -1) + 1;
  if (stage >= intervals.length) return { status: "complete" };

  const today = dateKey(now);
  const monday = shift(today, 7 - ((now.getDay() + 6) % 7));
  const due = shift(today, needsPractice ? 1 : intervals[stage]);
  const preferred = entry.time;
  const times = [...new Set([preferred, "17:00", "17:30", "18:00", "18:30", "19:00"])];
  const title = (entry.reviewStage === undefined ? `Recall: ${entry.title}` : entry.title).slice(0, 100);
  const sameTopic = (a:string,b:string) => a.trim().replace(/\s+/g," ").toLowerCase() === b.trim().replace(/\s+/g," ").toLowerCase();
  if (existing.some(e => e.id !== entry.id && e.reviewStage !== undefined && e.subjectKey === entry.subjectKey && open(e) && sameTopic(e.title,title))) return { status: "pending" };
  const occupied = existing.filter(e => e.status !== "skipped");
  const examDays = new Set(examDates);

  for (let i = 0; i <= 14; i++) {
    const date = shift(due, i);
    if (examDays.has(date) || (paused && date < monday)) continue;
    if (occupied.filter(e => e.date === date && e.reviewStage !== undefined).length >= (busy && date < monday ? 1 : 2)) continue;
    for (const time of times) {
      // Avoid blocks that spill into tomorrow (including into an exam day).
      if (time > "23:50") continue;
      const at = start(date, time);
      const end = at + reviewMinutes * 60_000;
      if (occupied.some(e => {
        const from = start(e.date, e.time);
        return at < from + e.duration * 60_000 && from < end;
      })) continue;
      return { status: "added", entry: {id, title, date, time, duration: reviewMinutes, subjectKey: entry.subjectKey, reviewStage: stage} };
    }
  }
  return { status: "full" };
}

export function openSpacedReviews(entries: readonly PlannerEntry[], today: string) {
  const pending = entries.filter(e => e.reviewStage !== undefined && open(e));
  return {
    due: pending.filter(e => e.date <= today),
    next: pending.find(e => e.date > today),
  };
}
