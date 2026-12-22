export const usualWeekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const usualWeekKinds = {
  lesson: "Lesson", club: "Club or activity", commitment: "Other commitment", free: "Free period",
} as const;
export const usualWeekColors = {
  blue: "Blue", mint: "Green", lavender: "Purple", peach: "Orange", rose: "Pink", slate: "Grey",
} as const;
export type UsualWeekKind = keyof typeof usualWeekKinds;
export type UsualWeekColor = keyof typeof usualWeekColors;
export type UsualWeekSlot = {
  id: string; title: string; day: number; start: string; duration: number;
  kind: UsualWeekKind; color: UsualWeekColor; week: "A" | "B" | "both"; subjectPath?: string;
};
export type UsualWeek = { mode: "weekly" | "alternating"; anchor: string; slots: UsualWeekSlot[] };
export type UsualWeekEvent = Omit<UsualWeekSlot, "day" | "week"> & { date: string; templateId: string };
export const emptyUsualWeek: UsualWeek = { mode: "weekly", anchor: "", slots: [] };
export const usualWeekLimit = 150;

const dayMs = 86_400_000;
function dateNumber(date: string) {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(date)) return NaN;
  const time = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date ? time : NaN;
}
export function usualWeekDayIndex(date: string) {
  return (new Date(dateNumber(date)).getUTCDay() + 6) % 7;
}
export function mondayForUsualDate(date: string) {
  const time = dateNumber(date);
  return Number.isFinite(time) ? new Date(time - usualWeekDayIndex(date) * dayMs).toISOString().slice(0, 10) : "";
}
export function usualWeekLetter(date: string, anchor: string): "A" | "B" | undefined {
  const day = dateNumber(mondayForUsualDate(date));
  const first = dateNumber(mondayForUsualDate(anchor));
  if (!Number.isFinite(day) || !Number.isFinite(first)) return;
  return Math.abs((day - first) / (7 * dayMs) % 2) === 1 ? "B" : "A";
}
export function usualTimeMinutes(time: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(-2));
}
export function usualTimeLabel(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
const coursePattern = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

export function cleanUsualWeekSlot(value: unknown): UsualWeekSlot | undefined {
  if (!isRecord(value)) return;
  const { id, day, start, duration, kind, color, week, subjectPath } = value;
  const title = typeof value.title === "string" ? value.title.trim() : "";
  if (typeof id !== "string" || !/^[a-z0-9_-]{1,72}$/i.test(id) ||
      !title || title.length > 90 || /[\u0000-\u001f]/.test(title) ||
      typeof day !== "number" || !Number.isInteger(day) || day < 0 || day > 6 ||
      typeof start !== "string" || !Number.isFinite(usualTimeMinutes(start)) ||
      typeof duration !== "number" || !Number.isInteger(duration) || duration < 5 || duration > 960 ||
      usualTimeMinutes(start) + duration > 1440 ||
      typeof kind !== "string" || !Object.hasOwn(usualWeekKinds, kind) ||
      typeof color !== "string" || !Object.hasOwn(usualWeekColors, color) ||
      (week !== "A" && week !== "B" && week !== "both")) return;
  return { id, title, day, start, duration, kind: kind as UsualWeekKind, color: color as UsualWeekColor, week,
    ...(typeof subjectPath === "string" && subjectPath.length < 210 && coursePattern.test(subjectPath) && { subjectPath }) };
}

export function parseUsualWeek(raw: string | null): UsualWeek {
  if (!raw || raw.length > 100_000) return emptyUsualWeek;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || !Array.isArray(data.slots)) return emptyUsualWeek;
    const anchor = typeof data.anchor === "string" ? mondayForUsualDate(data.anchor) : "";
    const slots: UsualWeekSlot[] = [];
    const seen = new Set<string>();
    for (const value of data.slots.slice(0, usualWeekLimit)) {
      const slot = cleanUsualWeekSlot(value);
      if (!slot || seen.has(slot.id)) continue;
      slots.push(slot);
      seen.add(slot.id);
    }
    return { mode: data.mode === "alternating" && anchor ? "alternating" : "weekly", anchor, slots };
  } catch {
    return emptyUsualWeek;
  }
}

export function visibleUsualWeekSlots(timetable: UsualWeek, week: "A" | "B") {
  return timetable.slots.filter(slot => slot.week === "both" || slot.week === (timetable.mode === "weekly" ? "A" : week));
}

export function projectUsualWeek(timetable: UsualWeek, dates: readonly string[]): UsualWeekEvent[] {
  const schedule: UsualWeekEvent[] = [];
  for (const date of new Set(dates)) {
    const dayIndex = usualWeekDayIndex(date);
    if (!Number.isFinite(dayIndex)) continue;
    const week = timetable.mode === "alternating" ? usualWeekLetter(date, timetable.anchor) : "A";
    if (!week) continue;
    for (const { id, day, week: slotWeek, ...slot } of timetable.slots) {
      if (day !== dayIndex || (slotWeek !== "both" && slotWeek !== week)) continue;
      schedule.push({ ...slot, date, templateId: id, id: `usual-${id}-${date}` });
    }
  }
  return schedule.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start) || a.title.localeCompare(b.title));
}
