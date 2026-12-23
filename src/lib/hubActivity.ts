import { cleanFocusDetails, type FocusDetails } from "./focusDetails";

/** kind "questions": a day's question-bank marking (one row per day, `questions` counted up). */
export type HubActivity = { id: string; endedAt: number; seconds: number; kind: "focus" | "paper" | "questions"; questions?: number; details?: FocusDetails; paperDetails?: FocusDetails };

export function dayKey(ms: number) {
  const date = new Date(ms);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n, i) => i ? String(n).padStart(2, "0") : n).join("-");
}

export function parseActivities(raw: string | null): HubActivity[] {
  if (!raw || raw.length > 2_000_000) return [];
  try {
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows)) return [];
    return rows.slice(0, 2500).filter((row): row is HubActivity => row &&
      typeof row.id === "string" && row.id.length > 0 && row.id.length <= 300 &&
      Number.isFinite(row.endedAt) && row.endedAt > 0 &&
      Number.isInteger(row.seconds) && row.seconds >= 0 && row.seconds <= 108000 &&
      (row.kind === "paper" || row.kind === "focus" || row.kind === "questions") &&
      (row.questions === undefined || Number.isInteger(row.questions) && row.questions >= 0 && row.questions <= 500))
      .map(row => {
        const { details: focus, paperDetails: paper, ...rest } = row;
        const details = row.kind === "focus" ? cleanFocusDetails(focus) : undefined;
        const paperDetails = row.kind === "paper" ? cleanFocusDetails(paper) : undefined;
        return details ? { ...rest, details } : paperDetails ? { ...rest, paperDetails } : rest;
      });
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
  let todayQuestions = 0, weekPapers = 0, todaySessions = 0, weekQuestions = 0;
  for (const row of rows) {
    if (row.endedAt > now) continue;
    const day = dayKey(row.endedAt);
    if (row.seconds > 0 || row.questions || row.kind === "paper") totals.set(day, (totals.get(day) ?? 0) + row.seconds);
    if (row.endedAt >= +today) { todayQuestions += row.questions ?? 0; todaySessions++; }
    if (row.endedAt >= +weekStart && row.kind === "paper") weekPapers++;
    if (row.endedAt >= +weekStart) weekQuestions += row.questions ?? 0;
  }
  let streak = 0;
  const cursor = new Date(today);
  if (!totals.has(dayKey(+cursor))) cursor.setDate(cursor.getDate() - 1);
  while (totals.has(dayKey(+cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
  for (const day of days) day.seconds = totals.get(day.key) ?? 0;
  // The longest run of consecutive study days on record.
  let bestStreak = 0, run = 0, previous = "";
  for (const key of [...totals.keys()].sort()) {
    const [y, m, d] = previous.split("-").map(Number);
    const expected = previous && dayKey(+new Date(y, m - 1, d + 1));
    run = key === expected ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previous = key;
  }
  return {days, streak, bestStreak: Math.max(bestStreak, streak), studiedToday: totals.has(dayKey(now)), todayQuestions, weekPapers, weekQuestions,
    weekDays: days.filter(day => totals.has(day.key)).length, studiedKeys: new Set(days.filter(day => totals.has(day.key)).map(day => day.key)), todaySessions, studiedDays: totals.size,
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


export function weeklyFocusBreakdown(rows: readonly HubActivity[], now: number) {
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const subjects = new Map<string, { subject: string; seconds: number }>();
  const tasks = new Map<string, { activity: string; seconds: number }>();
  const ids = new Set<string>();
  let total = 0;
  for (const row of rows) {
    if (row.kind !== "focus" || row.seconds <= 0 || row.endedAt < +monday || row.endedAt > now || ids.has(row.id)) continue;
    ids.add(row.id);
    total += row.seconds;
    const subject = row.details?.subject || "No subject";
    const key = row.details?.subjectKey || subject.toLowerCase();
    const item = subjects.get(key);
    if (item) item.seconds += row.seconds;
    else subjects.set(key, { subject, seconds: row.seconds });
    const activity = row.details?.activity || "No activity";
    const taskKey = activity.toLowerCase();
    const task = tasks.get(taskKey);
    if (task) task.seconds += row.seconds;
    else tasks.set(taskKey, { activity, seconds: row.seconds });
  }
  return {
    total,
    subjects: [...subjects.values()].sort((a,b)=>b.seconds-a.seconds || a.subject.localeCompare(b.subject)),
    tasks: [...tasks.values()].sort((a,b)=>b.seconds-a.seconds || a.activity.localeCompare(b.activity)),
  };
}
