import { paperScoresKey } from "./paperChecklist";

export const paperModes = { timed: "Timed", untimed: "Untimed", "open-book": "Open book" } as const;
export type PaperMode = keyof typeof paperModes;
export function isPaperMode(value: unknown): value is PaperMode {
  return typeof value === "string" && Object.hasOwn(paperModes, value);
}
export type PaperScoreAttempt = { id: string; value: string; mode?: PaperMode; at: number };
export type PaperScoreHistory = Record<string, PaperScoreAttempt[]>;
type BrowserStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export const paperScoreHistoryKey = (archive: string) => `elevateu:pastpaper-score-history:v1:${archive}`;
function object(storage: Pick<Storage, "getItem">, key: string): Record<string, unknown> {
  try {
    const value = JSON.parse(storage.getItem(key) ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
function scoreIsValid(value: unknown): value is string {
  return typeof value === "string" && value.length <= 32 && value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;
}
function bounded(list: PaperScoreAttempt[]) {
  if (list.length <= 40) return list;
  const firstByMode = new Map<PaperMode | undefined, PaperScoreAttempt>();
  for (const attempt of list) if (!firstByMode.has(attempt.mode)) firstByMode.set(attempt.mode, attempt);
  return [...new Set([...firstByMode.values(), ...list.slice(-40 + firstByMode.size)])]
    .sort((a, b) => list.indexOf(a) - list.indexOf(b));
}

/** Compare the first and latest recorded scores within each explicitly labelled mode. */
export function comparablePaperScores(history: readonly PaperScoreAttempt[]) {
  return (Object.keys(paperModes) as PaperMode[]).flatMap(mode => {
    const attempts = history.filter(attempt => attempt.mode === mode);
    if (attempts.length < 2) return [];
    const first = attempts[0], latest = attempts[attempts.length - 1];
    return [{ mode, first, latest, change: Math.round((Number(latest.value) - Number(first.value)) * 100) / 100 }];
  });
}
export function readPaperScoreHistory(storage: Pick<Storage, "getItem">, archive: string): PaperScoreHistory {
  const history = Object.fromEntries(Object.entries(object(storage, paperScoreHistoryKey(archive))).flatMap(([paper, rows]) => {
    if (!Array.isArray(rows)) return [];
    const valid = rows.filter((row): row is PaperScoreAttempt => row && typeof row.id === "string" && row.id.length <= 100 &&
      typeof row.at === "number" && Number.isFinite(row.at) && row.at >= 0 && scoreIsValid(row.value))
      .map(row => ({ id: row.id, value: row.value, at: row.at, mode: isPaperMode(row.mode) ? row.mode : undefined }));
    return valid.length ? [[paper, bounded(valid)]] : [];
  })) as PaperScoreHistory;
  for (const [paper, value] of Object.entries(object(storage, paperScoresKey(archive)))) {
    if (!scoreIsValid(value)) continue;
    const attempts = Object.hasOwn(history, paper) ? history[paper] : [];
    if (attempts.at(-1)?.value !== value) Object.defineProperty(history, paper, {
      value: bounded([...attempts, { id: `previous:${attempts.length}:${value}`, value, at: 0 }]),
      writable: true, configurable: true, enumerable: true,
    });
  }
  return history;
}

function write(storage: BrowserStore, archive: string, paper: string, history: PaperScoreHistory) {
  // Keep the existing latest-score key readable by Hub, checkmarks and grade boundaries.
  const key = paperScoreHistoryKey(archive);
  const prior = storage.getItem(key);
  const scores = object(storage, paperScoresKey(archive));
  const latest = history[paper]?.at(-1)?.value;
  if (latest === undefined) delete scores[paper];
  else Object.defineProperty(scores, paper, { value: latest, configurable: true, enumerable: true });
  storage.setItem(key, JSON.stringify(history));
  try { storage.setItem(paperScoresKey(archive), JSON.stringify(scores)); }
  catch (error) {
    try { if (prior === null) storage.removeItem(key); else storage.setItem(key, prior); } catch { /* best effort */ }
    throw error;
  }
  return { history, latest };
}

export function recordPaperScore(storage: BrowserStore, archive: string, paper: string, value: string, mode: PaperMode, id: string, at = Date.now()) {
  if (!scoreIsValid(value)) throw Error("Invalid paper score");
  const history = readPaperScoreHistory(storage, archive);
  const attempts = Object.hasOwn(history, paper) ? history[paper] : [];
  const recorded = { id, mode, at, value };
  const index = attempts.findIndex(attempt => attempt.id === id);
  const updated = index < 0 ? [...attempts, recorded] : attempts.map((attempt, i) => i === index ? { ...recorded, at: attempt.at } : attempt);
  return write(storage, archive, paper, { ...history, [paper]: bounded(updated) });
}

export function removeLatestPaperScore(storage: BrowserStore, archive: string, paper: string) {
  const history = readPaperScoreHistory(storage, archive);
  const remaining = (history[paper] ?? []).slice(0, -1);
  if (remaining.length > 0) return write(storage, archive, paper, { ...history, [paper]: remaining });
  delete history[paper];
  return write(storage, archive, paper, history);
}
