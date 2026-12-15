/** kind "questions": a day's question-bank marking (one row per day, `questions` counted up). */
export type HubActivity = { id: string; endedAt: number; seconds: number; kind: "focus" | "paper" | "questions"; questions?: number };

export function dayKey(ms: number) {
  const date = new Date(ms);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n, i) => i ? String(n).padStart(2, "0") : n).join("-");
}

export function parseActivities(raw: string | null): HubActivity[] {
  if (!raw || raw.length > 300_000) return [];
  try {
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows)) return [];
    return rows.slice(0, 1000).filter((row): row is HubActivity => row &&
      typeof row.id === "string" && row.id.length > 0 && row.id.length <= 300 &&
      Number.isFinite(row.endedAt) && row.endedAt > 0 &&
      Number.isInteger(row.seconds) && row.seconds >= 0 && row.seconds <= 108000 &&
      (row.kind === "paper" || row.kind === "focus" || row.kind === "questions") &&
      (row.questions === undefined || Number.isInteger(row.questions) && row.questions >= 0 && row.questions <= 500));
  } catch { return []; }
}

export function activityOverview(rows: HubActivity[], now: number) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - (today.getDay() + 6) % 7);
  const days = Array.from({length: 7}, (_, i) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + i);
    return { key: dayKey(+date), date, seconds: 0 };
  });
  const totals = new Map<string, number>();
  let todayQuestions = 0, weekPapers = 0, todaySessions = 0;
  for (const row of rows) {
    if (row.endedAt > now) continue;
    const day = dayKey(row.endedAt);
    if (row.seconds > 0 || row.questions || row.kind === "paper") totals.set(day, (totals.get(day) ?? 0) + row.seconds);
    if (row.endedAt >= +today) { todayQuestions += row.questions ?? 0; todaySessions++; }
    if (row.endedAt >= +weekStart && row.kind === "paper") weekPapers++;
  }
  let streak = 0;
  const cursor = new Date(today);
  if (!totals.has(dayKey(+cursor))) cursor.setDate(cursor.getDate() - 1);
  while (totals.has(dayKey(+cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
  for (const day of days) day.seconds = totals.get(day.key) ?? 0;
  return {days, streak, todayQuestions, weekPapers, todaySessions, studiedDays: totals.size,
    todaySeconds: totals.get(dayKey(now)) ?? 0, weekSeconds: days.reduce((total, day) => total + day.seconds, 0)};
}

export function activityYear(rows: HubActivity[], now: number) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const lastMonday = new Date(today);
  lastMonday.setDate(today.getDate() - (today.getDay() + 6) % 7);
  const totals = new Map<string, number>();
  for (const row of rows) {
    if (row.endedAt > now) continue;
    const key = dayKey(row.endedAt);
    totals.set(key, (totals.get(key) ?? 0) + row.seconds);
  }
  const firstMonday = new Date(lastMonday);
  firstMonday.setDate(lastMonday.getDate() - 51 * 7);
  return Array.from({ length: 52 * 7 }, (_, index) => {
    const date = new Date(firstMonday);
    date.setDate(firstMonday.getDate() + index);
    const key = dayKey(+date);
    return { key, date, future: +date > +today, seconds: totals.get(key) ?? 0 };
  });
}

export function formatStudyTime(seconds: number) {
  if (seconds > 0 && seconds < 60) return "<1 min";
  const minutes = Math.floor(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes} min`;
}

export function examActiveSeconds(total: number, remaining: number) {
  return Math.max(0, Math.min(108000, Math.floor(total - remaining)));
}
