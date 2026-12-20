import type { HubActivity } from "./hubActivity";

/** One tree per finished focus session or timed paper of ten minutes or more. */
export type ForestTree = { id: string; at: number; minutes: number; size: 1 | 2 | 3; subject: string; species: number; together?: boolean };
export type ForestRange = "day" | "week" | "month" | "all";

export const minimumTreeMinutes = 10;
export const forestSpecies = ["Oak", "Cherry", "Pine", "Maple", "Willow", "Birch"] as const;

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Each subject keeps the same species, so a forest shows what you studied at a glance. */
export function speciesFor(subject: string) {
  return subject ? hash(subject.toLowerCase()) % forestSpecies.length : 0;
}

export function treeSize(minutes: number): 1 | 2 | 3 {
  return minutes >= 60 ? 3 : minutes >= 25 ? 2 : 1;
}

export function forestTrees(rows: readonly HubActivity[], now: number): ForestTree[] {
  return rows.filter(row => (row.kind === "focus" || row.kind === "paper") && row.seconds >= minimumTreeMinutes * 60 && row.endedAt <= now)
    .map(row => {
      const minutes = Math.round(row.seconds / 60);
      const subject = (row.details ?? row.paperDetails)?.subject || (row.kind === "paper" ? "Past papers" : "");
      return { id: row.id, at: row.endedAt, minutes, size: treeSize(minutes), subject, species: speciesFor(subject) };
    }).sort((a, b) => a.at - b.at);
}

export function rangeStart(range: ForestRange, now: number) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  if (range === "week") d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  if (range === "month") d.setDate(1);
  return range === "all" ? 0 : +d;
}

export function forestSummary(trees: readonly ForestTree[]) {
  const subjects = new Map<string, { subject: string; species: number; trees: number; minutes: number }>();
  for (const t of trees) {
    const name = t.subject || "Other";
    const row = subjects.get(name) ?? { subject: name, species: t.species, trees: 0, minutes: 0 };
    row.trees++; row.minutes += t.minutes;
    subjects.set(name, row);
  }
  return {
    trees: trees.length,
    minutes: trees.reduce((sum, t) => sum + t.minutes, 0),
    large: trees.filter(t => t.size === 3).length,
    subjects: [...subjects.values()].sort((a, b) => b.minutes - a.minutes),
  };
}
