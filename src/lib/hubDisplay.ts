import { dayKey, type HubActivity } from "./hubActivity";

export type HubDisplay = { hideStreak: boolean; hidePoints: boolean };
export const defaultHubDisplay = { hideStreak: false, hidePoints: false } as const satisfies HubDisplay;
export function parseHubDisplay(raw: string | null): HubDisplay {
  if (!raw || raw.length > 256) return defaultHubDisplay;
  try {
    const value = JSON.parse(raw);
    return { hideStreak: value?.hideStreak === true, hidePoints: value?.hidePoints === true };
  } catch { return defaultHubDisplay; }
}

export function bestRecordedStudyDay(rows: readonly HubActivity[], now: number) {
  const totals = new Map<string, number>();
  for (const row of rows) {
    if (row.endedAt > now || row.seconds <= 0) continue;
    const date = dayKey(row.endedAt);
    totals.set(date, (totals.get(date) ?? 0) + row.seconds);
  }
  return Math.max(0, ...totals.values());
}
