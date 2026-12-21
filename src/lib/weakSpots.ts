/**
 * Do not pad a session: these are already saved, due, precisely linked questions.
 * Estimates include opening the source and checking the attempt, not just writing.
 */
export const weakSpotsBudget = 15;
export type WeakSpot = {
  id: string;
  key: string;
  subject: string;
  dueAt: number;
  minutes: number;
};

export function weakSpotMinutes(maxMarks?: number) {
  return typeof maxMarks === "number" && Number.isFinite(maxMarks) && maxMarks > 0
    ? Math.max(3, Math.ceil(maxMarks * 1.5) + 1)
    : 7;
}

export function selectWeakSpots<T extends WeakSpot>(candidates: readonly T[], now: number, budget = weakSpotsBudget) {
  const pool: T[] = [];
  const usedKeys = new Set<string>();
  const usedIds = new Set<string>();
  for (const item of [...candidates].sort((a, b) => a.dueAt - b.dueAt || a.id.localeCompare(b.id))) {
    if (!Number.isFinite(item.dueAt) || item.dueAt > now || !Number.isFinite(item.minutes) ||
        item.minutes <= 0 || item.minutes > budget || usedKeys.has(item.key) || usedIds.has(item.id)) continue;
    pool.push(item);
    usedKeys.add(item.key);
    usedIds.add(item.id);
  }
  const selected: T[] = [];
  const counts = new Map<string, number>();
  let minutes = 0;
  // If any two subjects fit together, start with the oldest question that permits a mix.
  const first = pool.find(item => pool.some(other =>
    other.subject !== item.subject && item.minutes + other.minutes <= budget));
  while (pool.length) {
    const fitting = pool.filter(item => item.minutes + minutes <= budget);
    if (!fitting.length) break;
    const item = !selected.length && first ? first
      : fitting.reduce((best, next) => (counts.get(next.subject) ?? 0) < (counts.get(best.subject) ?? 0) ? next : best);
    selected.push(item);
    counts.set(item.subject, (counts.get(item.subject) ?? 0) + 1);
    minutes += item.minutes;
    pool.splice(pool.indexOf(item), 1);
  }
  return { items: selected, minutes };
}
