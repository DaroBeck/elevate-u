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
