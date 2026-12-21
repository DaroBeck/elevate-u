import type { SavedPaperScore } from "./paperChecklist";
import { paperScorePercent, scoreTier } from "./paperScoreTrends";

export type WeeklyAttempt = SavedPaperScore & { archive: string };
const namedTiers = ["Foundation", "Intermediate", "Higher"] as const;

function countWeek(rows: WeeklyAttempt[]) {
  const tiers = namedTiers.filter(tier => rows.some(row => scoreTier(row) === tier));
  return { attempts: rows.length, timed: rows.filter(row => row.mode === "timed").length, tiers };
}

/** Match exact papers and labelled modes; a different paper or tier isn't a score drop. */
export function weeklyPaperComparison(attempts: readonly WeeklyAttempt[], now: number) {
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const priorMonday = new Date(monday);
  priorMonday.setDate(priorMonday.getDate() - 7);
  const priorNow = new Date(now);
  priorNow.setDate(priorNow.getDate() - 7);
  const thisWeek = attempts.filter(row => (row.at ?? 0) >= +monday && (row.at ?? Infinity) <= now);
  const lastWeek = attempts.filter(row => (row.at ?? 0) >= +priorMonday && (row.at ?? Infinity) <= +priorNow);
  const latest = (rows: WeeklyAttempt[]) => {
    const result = new Map<string, { score: number; at: number }>();
    for (const row of rows) {
      if (!row.mode || !row.at) continue;
      const score = paperScorePercent(row);
      if (score === undefined) continue;
      const key = JSON.stringify([row.archive, row.key, row.mode, row.max]);
      if (row.at >= (result.get(key)?.at ?? -Infinity)) result.set(key, { score, at: row.at });
    }
    return result;
  };
  const previous = latest(lastWeek);
  const pairs = [...latest(thisWeek)].flatMap(([key, current]) => {
    const before = previous.get(key);
    return before ? [current.score - before.score] : [];
  });
  const current = countWeek(thisWeek), prior = countWeek(lastWeek);
  return {
    current, prior, comparable: pairs.length,
    change: pairs.length ? Math.round(pairs.reduce((sum, value) => sum + value, 0) / pairs.length) : undefined,
    differentTiers: Boolean(current.tiers.length && prior.tiers.length && current.tiers.join() !== prior.tiers.join()),
  };
}
