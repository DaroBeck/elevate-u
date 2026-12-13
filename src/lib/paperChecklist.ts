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
  const value = stored(storage, checklistKey(archive));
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
  if (!deadline || typeof attempt.answers !== "string") return {};
  const finishedAt = timestamp(attempt.finishedAt);
  if (finishedAt && finishedAt <= now) return { finishedAt };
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
  const automatic: Record<string, number> = Object.create(null);
  let nextDeadline: number | undefined;
  for (const paper of papers) {
    const key = pastPaperKey(paper);
    const timed = attemptEvidence(stored(storage, paperAttemptKey(archive, key)), now);
    const edition = examDeskEditionForPaper(archive, paper.questionPaper);
    const interactive = edition ? readDesk(storage, edition.id) : {};
    const interactiveDeadline = timestamp(interactive.deadline);
    const candidates = [timed.deadline, interactiveDeadline].filter((d): d is number => typeof d === "number" && d > now);
    for (const d of candidates) nextDeadline = nextDeadline === undefined ? d : Math.min(nextDeadline, d);
    const finished = Math.max(timed.finishedAt ?? 0,
      timestamp(interactive.finishedAt) ?? 0, interactiveDeadline && interactiveDeadline <= now ? interactiveDeadline : 0);
    if (finished > (timestamp(history[key]?.automaticAt) ?? 0)) automatic[key] = finished;
    if (isPaperDone(history[key], finished, hasRecordedScore(scores[key]))) done.add(key);
  }
  return { done, nextDeadline, automatic };
}

function saveRecords(archive: string, value: Records) {
  try { window.localStorage.setItem(checklistKey(archive), JSON.stringify(value)); return true; }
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
  saveRecords(archive, next);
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
