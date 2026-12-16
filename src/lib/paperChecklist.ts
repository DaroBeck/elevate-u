import { getStudyAccountScope, scopedStudyKey } from "./accountStudyScope";
import { examDeskEditionForPaper } from "./examDesk";
import { pastPaperKey, type PastPaper } from "./pastPapers";
import { hasRecordedScore } from "./paperPractice";

type StorageReader = Pick<Storage, "getItem">;
type Evidence = { finishedAt?: number; deadline?: number };
type PaperStatus = { automaticAt?: number; manual?: { done: boolean; at: number } };
type Records = Record<string, PaperStatus>;
export const checklistChange = "elevateu:paper-checklist-change";
export const checklistKey = (archive: string) => `elevateu:paper-checklist:v1:${archive}`;
const deskKey = (edition: string) => `elevateu:paper-checklist-desk:v1:${edition}`;
export const paperAttemptKey = (archive: string, paperKey: string) => `elevateu:paper-attempt:${archive}:${paperKey}`;

function timestamp(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

function stored(storage: StorageReader, key: string): unknown {
  try { return JSON.parse(storage.getItem(key) ?? "null"); } catch { return null; }
}

function records(storage: StorageReader, archive: string): Records {
  const value = stored(storage, scopedStudyKey(checklistKey(archive)));
  return value && typeof value === "object" && !Array.isArray(value) ? value as Records : {};
}

export function isPaperDone(history: PaperStatus | undefined, automaticAt: number, hasScore: boolean): boolean {
  const manual = history?.manual;
  const latest = Math.max(automaticAt, timestamp(history?.automaticAt) ?? 0);
  if (manual && typeof manual.done === "boolean" && timestamp(manual.at) && manual.at >= latest) return manual.done;
  return latest > 0 || hasScore;
}

function attemptEvidence(value: unknown, now: number): Evidence {
  if (!value || typeof value !== "object") return {};
  const attempt = value as { endsAt?: unknown; finishedAt?: unknown; pausedMs?: unknown; answers?: unknown };
  const deadline = timestamp(attempt.endsAt);
  if (typeof attempt.answers !== "string") return {};
  const finishedAt = timestamp(attempt.finishedAt);
  if (finishedAt && finishedAt <= now) return { finishedAt };
  if (!deadline) return {};
  // A paused attempt still retains its old deadline. It must not auto-complete.
  if (typeof attempt.pausedMs === "number" && Number.isFinite(attempt.pausedMs)) return {};
  return deadline <= now ? { finishedAt: deadline } : { deadline };
}

function readDesk(storage: StorageReader, edition: string): Evidence {
  const raw = stored(storage, deskKey(edition));
  return raw && typeof raw === "object" ? raw as Evidence : {};
}

export function checklistSnapshot(storage: StorageReader, archive: string, papers: readonly PastPaper[], scores: Record<string, string>, now: number) {
  const history = records(storage, archive);
  const done = new Set<string>();
  const finishedSessions = new Set<string>();
  const automatic: Record<string, number> = Object.create(null);
  let nextDeadline: number | undefined;
  for (const paper of papers) {
    const key = pastPaperKey(paper);
    const attempt = stored(storage, paperAttemptKey(archive, key)) as Record<string, unknown> | null;
    const timed = attemptEvidence(attempt, now);
    const edition = examDeskEditionForPaper(archive, paper.questionPaper);
    const interactive = edition ? readDesk(storage, edition.id) : {};
    const interactiveDeadline = timestamp(interactive.deadline);
    const candidates = [timed.deadline, interactiveDeadline].filter((d): d is number => typeof d === "number" && d > now);
    for (const d of candidates) nextDeadline = nextDeadline === undefined ? d : Math.min(nextDeadline, d);
    const finished = Math.max(timed.finishedAt ?? 0,
      timestamp(interactive.finishedAt) ?? 0, interactiveDeadline && interactiveDeadline <= now ? interactiveDeadline : 0);
    // Signed-in sync records are written on actual timer completion, not imported from old browser history.
    if (!getStudyAccountScope() && finished > (timestamp(history[key]?.automaticAt) ?? 0)) automatic[key] = finished;
    const activeSession = typeof attempt?.answers === "string" && !timed.finishedAt &&
      Boolean(timestamp(attempt.startedAt) || timestamp(attempt.endsAt));
    if (!activeSession && (!interactiveDeadline || interactiveDeadline <= now)) {
      if (finished > 0 || (timestamp(history[key]?.automaticAt) ?? 0) > 0) finishedSessions.add(key);
    }
    if (isPaperDone(history[key], finished, hasRecordedScore(scores[key]))) done.add(key);
  }
  return { done, nextDeadline, automatic, finishedSessions };
}

function saveRecords(archive: string, value: Records) {
  try { window.localStorage.setItem(scopedStudyKey(checklistKey(archive)), JSON.stringify(value)); return true; }
  catch { return false; }
}

export function storeAutomaticCompletions(archive: string, automatic: Record<string, number>) {
  if (!Object.keys(automatic).length) return;
  const history = records(window.localStorage, archive);
  const next = { ...history };
  for (const [key, at] of Object.entries(automatic)) {
    if (at > (timestamp(history[key]?.automaticAt) ?? 0)) {
      Object.defineProperty(next, key, { value: { ...history[key], automaticAt: at }, enumerable: true, configurable: true });
    }
  }
  if (!Object.keys(automatic).some(key => next[key] !== history[key])) return;
  if (saveRecords(archive, next) && getStudyAccountScope()) notifyChecklistChanged();
}

export function markPaperManually(archive: string, key: string, done: boolean): boolean {
  const history = records(window.localStorage, archive);
  const ok = saveRecords(archive, { ...history, [key]: { ...history[key], manual: { done, at: Date.now() } } });
  if (ok) notifyChecklistChanged();
  return ok;
}

export function storeDeskProgress(edition: string, signal: Evidence) {
  const previous = readDesk(window.localStorage, edition);
  const finishedAt = Math.max(timestamp(previous.finishedAt) ?? 0, timestamp(signal.finishedAt) ?? 0);
  const next = { finishedAt: finishedAt || undefined, deadline: signal.deadline };
  if (previous.finishedAt === next.finishedAt && previous.deadline === next.deadline) return;
  try { window.localStorage.setItem(deskKey(edition), JSON.stringify(next)); notifyChecklistChanged(); } catch { /* Device storage is optional. */ }
}

export function notifyChecklistChanged() { window.dispatchEvent(new Event(checklistChange)); }

export const paperScoresKey = (archive: string) => `elevateu:pastpapers:${archive}`;
const paperScoreLabelsKey = (archive: string) => `elevateu:paper-score-labels:v1:${archive}`;
const deskPapersKey = (archive: string) => `elevateu:paper-checklist-editions:v1:${archive}`;
export type SavedPaperScore = { key: string; label: string; value: string; max?: number; at?: number; mode?: import("./paperScoreHistory").PaperMode };
export type SubjectPaperProgress = { completed: number; scores: SavedPaperScore[] };
type StorageIndex = Pick<Storage, "getItem" | "key" | "length">;

function storedObject(storage: StorageReader, key: string): Record<string, unknown> {
  const raw = stored(storage, key);
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
}

export function storePaperScoreLabel(archive: string, paper: PastPaper, hasScore: boolean) {
  try {
    const storage = window.localStorage;
    const labels = storedObject(storage, paperScoreLabelsKey(archive));
    const key = pastPaperKey(paper);
    if (hasScore) {
      Object.defineProperty(labels, key, { value: {
        label: [paper.session, paper.title, paper.code].filter(Boolean).join(" · "),
        max: paper.maxMarks, at: Date.now(),
      }, enumerable: true, configurable: true });
    } else delete labels[key];
    storage.setItem(paperScoreLabelsKey(archive), JSON.stringify(labels));
  } catch { /* The score itself is stored separately. */ }
}

/** Fill in display names for scores saved before the Hub showed paper details. */
export function rememberPaperScoreLabels(archive: string, papers: readonly PastPaper[], scores: Record<string, string>) {
  if (!Object.keys(scores).length) return;
  try {
    const storage = window.localStorage;
    const labels = storedObject(storage, paperScoreLabelsKey(archive));
    let changed = false;
    for (const paper of papers) {
      const key = pastPaperKey(paper);
      if (!hasRecordedScore(scores[key]) || Object.hasOwn(labels, key)) continue;
      Object.defineProperty(labels, key, { value: {
        label: [paper.session, paper.title, paper.code].filter(Boolean).join(" · "), max: paper.maxMarks,
      }, enumerable: true, configurable: true });
      changed = true;
    }
    if (changed) storage.setItem(paperScoreLabelsKey(archive), JSON.stringify(labels));
  } catch { /* Older scores remain visible without the paper label. */ }
}

/** Remember only the small set of interactive editions, not the full paper catalogue. */
/** Record only a completed desk marker for a paper matched by its exact archive edition. */
export function storeSyncedDeskCompletion(edition: string, at: number) {
  if (!getStudyAccountScope() || !timestamp(at)) return;
  const archive = "igcse/biology/cambridge";
  const rows = storedObject(window.localStorage, deskPapersKey(archive));
  const match = Object.entries(rows).find(([, id]) => id === edition);
  if (match) storeAutomaticCompletions(archive, { [match[0]]: at });
}

export function rememberDeskPapers(archive: string, papers: readonly PastPaper[]) {
  if (archive !== "igcse/biology/cambridge") return;
  try {
    const storage = window.localStorage;
    const editionMap = Object.fromEntries(papers.flatMap(p => {
      const edition = examDeskEditionForPaper(archive, p.questionPaper);
      return edition ? [[pastPaperKey(p), edition.id]] : [];
    }));
    if (Object.keys(editionMap).length) storage.setItem(deskPapersKey(archive), JSON.stringify(editionMap));
  } catch { /* Optional local index. */ }
}

/** Reuse the archive's evidence rules without fetching every saved subject's archive. */
export function subjectPaperProgress(storage: StorageIndex, archives: readonly string[], now: number): Record<string, SubjectPaperProgress> {
  const requested = new Set(archives);
  const attempts = new Map<string, Set<string>>();
  for (let i = 0; i < storage.length; i++) {
    const match = /^elevateu:paper-attempt:([^:]+):(.+)$/.exec(storage.key(i) ?? "");
    if (!match || !requested.has(match[1])) continue;
    const k = match[2];
    // Document layouts share the prefix but are not attempts.
    if (k.endsWith(":layout")) continue;
    if (!attempts.has(match[1])) attempts.set(match[1], new Set());
    attempts.get(match[1])!.add(k);
  }
  return Object.fromEntries([...requested].map(archive => {
    const history = records(storage, archive);
    const rawScores = storedObject(storage, paperScoresKey(archive));
    const labels = storedObject(storage, paperScoreLabelsKey(archive));
    const desk = storedObject(storage, deskPapersKey(archive));
    const keys = new Set([...Object.keys(history), ...Object.keys(rawScores), ...Object.keys(desk), ...(attempts.get(archive) ?? [])]);
    const result: SubjectPaperProgress = { completed: 0, scores: [] };
    for (const key of keys) {
      const score = rawScores[key];
      const scored = typeof score === "string" && hasRecordedScore(score) && Number(score) >= 0;
      const timed = attemptEvidence(stored(storage, paperAttemptKey(archive, key)), now);
      const deskId = desk[key];
      const interactive = typeof deskId === "string" ? readDesk(storage, deskId) : {};
      const due = timestamp(interactive.deadline);
      const finished = Math.max(timed.finishedAt ?? 0, timestamp(interactive.finishedAt) ?? 0, due && due <= now ? due : 0);
      if (isPaperDone(history[key], finished, scored)) result.completed++;
      if (scored) {
        const info = labels[key] as { label?: unknown; max?: unknown; at?: unknown } | undefined;
        const [year, sitting, , title, code] = key.split("|");
        const fallback = [sitting || year, title, code].filter(Boolean).join(" · ");
        result.scores.push({
          key, value: score,
          label: typeof info?.label === "string" && info.label ? info.label : title ? fallback : "Saved paper",
          max: timestamp(info?.max), at: timestamp(info?.at),
        });
      }
    }
    result.scores.sort((a, b) => (b.at ?? 0) - (a.at ?? 0) || a.label.localeCompare(b.label));
    return [archive, result];
  }));
}
