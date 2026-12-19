import { dayKey, type HubActivity } from "./hubActivity";

export const progressPeriods = ["day", "week", "month"] as const;
export type ProgressPeriod = typeof progressPeriods[number];

export function progressDate(key: string) {
  return new Date(key + "T12:00:00");
}
export function changeProgressDate(key: string, days: number, months = 0) {
  const date = progressDate(key);
  if (months) {
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + months);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, lastDay));
  }
  date.setDate(date.getDate() + days);
  return dayKey(+date);
}

export function progressRange(anchor: string, period: ProgressPeriod) {
  const date = progressDate(anchor);
  const first = period === "week" ? changeProgressDate(anchor, -(date.getDay() + 6) % 7)
    : period === "month" ? dayKey(+new Date(date.getFullYear(), date.getMonth(), 1)) : anchor;
  const count = period === "week" ? 7 : period === "month" ? new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate() : 1;
  return Array.from({ length: count }, (_, index) => changeProgressDate(first, index));
}

export function progressCalendar(anchor: string) {
  const first = progressRange(anchor, "month")[0];
  const monday = progressRange(first, "week")[0];
  return Array.from({ length: 42 }, (_, index) => changeProgressDate(monday, index));
}

type SubjectTime = { key: string; label: string; seconds: number };
export function trackedProgress(rows: readonly HubActivity[], now: number, anchor: string, period: ProgressPeriod) {
  const dates = progressRange(anchor, period);
  const today = dayKey(now);
  const totals = new Map<string, number>();
  const indexed = new Set(dates);
  const hours = Array<number>(24).fill(0);
  const subjects = new Map<string, SubjectTime>();
  const seen = new Set<string>();
  let total = 0, sessions = 0;
  for (const row of rows) {
    if (row.endedAt > now || row.seconds <= 0 || row.kind === "questions" || seen.has(row.id)) continue;
    seen.add(row.id);
    const date = dayKey(row.endedAt);
    totals.set(date, (totals.get(date) ?? 0) + row.seconds);
    if (!indexed.has(date)) continue;
    hours[new Date(row.endedAt).getHours()] += row.seconds;
    total += row.seconds;
    sessions++;
    const details = row.kind === "paper" ? row.paperDetails : row.details;
    const subject = details?.subject;
    const label = subject || "No subject";
    const key = details?.subjectKey || (subject ? "label:" + label.toLocaleLowerCase("en-GB") : "none");
    const existing = subjects.get(key);
    if (existing) existing.seconds += row.seconds;
    else subjects.set(key, { key, label, seconds: row.seconds });
  }
  const days = dates.map(key => ({ key, seconds: totals.get(key) ?? 0, future: key > today }));
  const elapsedDays = days.filter(day => !day.future).length;
  return {
    days, totals, total, sessions, hours, studiedDays: days.filter(day => day.seconds > 0).length,
    average: elapsedDays ? Math.floor(total / elapsedDays) : 0,
    subjects: [...subjects.values()].sort((a, b) => b.seconds - a.seconds || a.label.localeCompare(b.label)),
  };
}
