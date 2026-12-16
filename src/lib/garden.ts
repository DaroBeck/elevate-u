// The Student Hub garden: one plant that grows with every study day, a flower
// bed with a flower for each recent week, and a grove of trees grown with
// friends in Canopy. All of it is worked out from study history on this
// browser (or the account, once synced); nothing is awarded for signing in.
import { dayKey, type HubActivity } from "./hubActivity";

export const plantStages = [
  { label: "Seed", days: 0 },
  { label: "Sprout", days: 1 },
  { label: "Seedling", days: 3 },
  { label: "Leafy", days: 7 },
  { label: "Bud", days: 14 },
  { label: "Bloom", days: 21 },
  { label: "Sapling", days: 35 },
  { label: "Tree", days: 60 },
] as const;

export function plantStage(studiedDays: number) {
  let index = 0;
  plantStages.forEach((stage, i) => { if (studiedDays >= stage.days) index = i; });
  const next = plantStages[index + 1];
  return { index, label: plantStages[index].label, next: next ? { label: next.label, daysToGo: next.days - studiedDays } : undefined };
}

/** How many days had study in each of the last `weeks` Monday-to-Sunday weeks, oldest first. */
export function weeklyBed(rows: HubActivity[], now: number, weeks = 8) {
  const studied = new Set<string>();
  for (const row of rows) {
    if (row.endedAt > now) continue;
    if (row.seconds > 0 || row.questions || row.kind === "paper") studied.add(dayKey(row.endedAt));
  }
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return Array.from({ length: weeks }, (_, i) => {
    const start = new Date(monday);
    start.setDate(monday.getDate() - (weeks - 1 - i) * 7);
    let days = 0;
    for (let d = 0; d < 7; d++) {
      const day = new Date(start);
      day.setDate(start.getDate() + d);
      if (studied.has(dayKey(+day))) days++;
    }
    return { start, days, current: i === weeks - 1 };
  });
}

/** 0 = bare soil, 1 = bud (1–2 days), 2 = flower (3–4), 3 = full bloom (5+). */
export function flowerSize(days: number) {
  return days >= 5 ? 3 : days >= 3 ? 2 : days >= 1 ? 1 : 0;
}

export type GroveTree = { id: string; room: string; name: string; at: number };

export function parseGrove(raw: string | null): GroveTree[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((t): t is GroveTree => Boolean(t) && typeof t.id === "string" && typeof t.room === "string"
      && typeof t.name === "string" && typeof t.at === "number").slice(0, 500);
  } catch { return []; }
}

export const gardenSeeds = [
  { id: "blossom", name: "Cherry blossom", days: 0, leaf: "#26956e", edge: "#54bc91", light: "#8dd7aa", bloom: "#ff99bd", shade: "#e9628b", centre: "#ffdf83" },
  { id: "amber", name: "Amber maple", days: 0, leaf: "#be6035", edge: "#df8656", light: "#f7b66f", bloom: "#ffd879", shade: "#ea9d48", centre: "#fff2bd" },
  { id: "lavender", name: "Lavender tree", days: 0, leaf: "#3c8876", edge: "#72b8a6", light: "#a2dec9", bloom: "#c5a5f0", shade: "#a079cc", centre: "#fff1be" },
  { id: "moon", name: "Moonflower", days: 14, leaf: "#407e9f", edge: "#72acbf", light: "#a4cdd8", bloom: "#ede4ff", shade: "#a9a0ef", centre: "#ffdc93" },
  { id: "gold", name: "Golden wattle", days: 35, leaf: "#4c8262", edge: "#72ae72", light: "#a5cc8c", bloom: "#ffd677", shade: "#ebac35", centre: "#fff19a" },
] as const;

export type SeedId = typeof gardenSeeds[number]["id"];

export function gardenSeed(id: string | null, studiedDays: number) {
  return gardenSeeds.find(seed => seed.id === id && studiedDays >= seed.days) ?? gardenSeeds[0];
}

export function gardenGrowth(studiedDays: number) {
  const days = Number.isFinite(studiedDays) ? Math.max(0, Math.trunc(studiedDays)) : 0;
  const stage = plantStage(days);
  const from = plantStages[stage.index].days;
  const next = plantStages[stage.index + 1];
  const interval = next ? next.days - from : 0;
  return { ...stage, days, progress: interval ? (days - from) / interval : 1 };
}

/** Marks each day as complete, not yet studied, or in the future, without changing the historical totals. */
export function gardenWeekDays(rows: HubActivity[], start: Date, now: number) {
  const today = dayKey(now);
  const studied = new Set(rows.filter(row => row.endedAt <= now && (row.seconds > 0 || (row.questions ?? 0) > 0 || row.kind === "paper")).map(row => dayKey(row.endedAt)));
  return Array.from({length: 7}, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = dayKey(+date);
    return { key, date, complete: studied.has(key), future: key > today };
  });
}
