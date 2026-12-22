import { bankStorageKey } from "./questionBankStorage";
import type { BankQuestionScore } from "./questionBankMarks";

export type PracticeMarks = Record<string, BankQuestionScore | undefined>;
export type PracticeMode = "practice" | "exam";
export const confidenceLabels = { confident: "Confident", unsure: "Unsure", guessed: "Guessed" } as const;
export type QuestionConfidence = keyof typeof confidenceLabels;
type QuestionTiming = { byId: Record<string, number>; partial?: boolean; focusStartedAt?: number };
export type PracticeSession = {
  attemptId: string;
  ids: string[];
  maxMarks?: Record<string, number>;
  at: number;
  mode: PracticeMode;
  startedAt: number;
  savedAt: number;
  elapsedMs: number;
  runStartedAt?: number;
  deadline?: number;
  allowedMinutes?: number;
  extraPercent?: number;
  marks: PracticeMarks;
  prior: PracticeMarks;
  retry?: boolean;
  visited: string[];
  flagged?: string[];
  answered?: string[];
  submittedAt?: number;
  /** Approximate foreground time on each question, independent of the exam clock. */
  questionTiming?: QuestionTiming;
  /** Optional pre-reveal confidence; never inferred from post-marking behaviour. */
  confidence?: Record<string, QuestionConfidence>;
  confidenceLocked?: string[];
};
export type PracticeStorage = Pick<Storage, "getItem" | "setItem" | "length" | "key">;
const idPattern = /^[a-z0-9_.:-]{1,240}$/i;
const integer = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
function stringIds(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.filter((id): id is string => typeof id === "string" && idPattern.test(id)))] : [];
}
function markMap(v: unknown, ids: ReadonlySet<string>): PracticeMarks {
  const out: PracticeMarks = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const [k, score] of Object.entries(v)) {
    if (!ids.has(k) || !score || typeof score !== "object" || !Number.isInteger(score.max) || !Number.isInteger(score.awarded) ||
      score.max < 1 || score.max > 150 || score.awarded < 0 || score.awarded > score.max ||
      (score.method !== "checked" && score.method !== "self")) continue;
    out[k] = { awarded: score.awarded, max: score.max, method: score.method, ...(integer(score.at) ? { at: score.at } : {}) };
  }
  return out;
}
function isConfidence(value: unknown): value is QuestionConfidence {
  return value === "confident" || value === "unsure" || value === "guessed";
}
export function parsePracticeSession(raw: string | null): PracticeSession | undefined {
  try {
    const p = JSON.parse(raw ?? "null");
    const ids = stringIds(p?.ids), known = new Set(ids);
    if (!p || !ids.length || typeof p.attemptId !== "string" || !/^try-[a-z0-9-]{1,80}$/i.test(p.attemptId) ||
      !Number.isInteger(p.at) || p.at < 0 || p.at >= ids.length ||
      (p.mode !== "practice" && p.mode !== "exam") || !integer(p.startedAt) || !integer(p.savedAt) ||
      !integer(p.elapsedMs) || (p.mode === "exam" && (!integer(p.deadline) || p.deadline < p.startedAt))) return;
    return {
      attemptId: p.attemptId, ids, at: p.at, mode: p.mode,
      ...(p.maxMarks && typeof p.maxMarks === "object" ? { maxMarks: Object.fromEntries(ids.filter(id=>Number.isInteger(p.maxMarks[id]) && p.maxMarks[id] > 0 && p.maxMarks[id] <= 150).map(id=>[id,p.maxMarks[id]])) } : {}),
      startedAt: p.startedAt, savedAt: p.savedAt, elapsedMs: p.elapsedMs,
      ...(integer(p.runStartedAt) ? { runStartedAt: p.runStartedAt } : {}),
      ...(integer(p.deadline) ? { deadline: p.deadline } : {}),
      ...(integer(p.allowedMinutes) ? { allowedMinutes: p.allowedMinutes } : {}),
      ...(integer(p.extraPercent) ? { extraPercent: p.extraPercent } : {}),
      ...(integer(p.submittedAt) ? { submittedAt: p.submittedAt } : {}),
      ...(p.retry ? { retry: true } : {}),
      marks: markMap(p.marks, known), prior: markMap(p.prior, known),
      visited: stringIds(p.visited).filter(id => known.has(id)),
      ...(Array.isArray(p.flagged) ? { flagged: stringIds(p.flagged).filter(id => known.has(id)) } : {}),
      ...(Array.isArray(p.answered) ? { answered: stringIds(p.answered).filter(id => known.has(id)) } : {}),
      // Never restore a live focus anchor from storage: it cannot account for time spent away.
      ...(p.questionTiming?.byId && typeof p.questionTiming.byId === "object" ? { questionTiming: {
        byId: Object.fromEntries(ids.filter(id => integer(p.questionTiming.byId[id])).map(id => [id, p.questionTiming.byId[id]])),
        ...(p.questionTiming.partial === true ? { partial: true } : {}),
      } } : {}),
      ...(p.confidence && typeof p.confidence === "object" ? { confidence: Object.fromEntries(ids.filter(id => isConfidence(p.confidence[id])).map(id => [id, p.confidence[id]])) } : {}),
      ...(Array.isArray(p.confidenceLocked) ? { confidenceLocked: stringIds(p.confidenceLocked).filter(id => known.has(id)) } : {}),
    };
  } catch { return; }
}
export function practicePrefix(owner: string, subjectPath: string) {
  return bankStorageKey(owner, "practice-session", subjectPath) + ":";
}
function sessionKey(owner: string, subjectPath: string, attemptId: string) {
  return practicePrefix(owner, subjectPath) + attemptId;
}
export function readPracticeSessions(storage: PracticeStorage, owner: string, subjectPath: string) {
  const prefix = practicePrefix(owner, subjectPath);
  const sessions: PracticeSession[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const session = parsePracticeSession(storage.getItem(key));
    if (session && key === prefix + session.attemptId) sessions.push(session);
  }
  return sessions.sort((a, b) => b.savedAt - a.savedAt || a.attemptId.localeCompare(b.attemptId));
}
/** One session per key: neither creating a new session nor submitting it deletes another session. An older active tab cannot reopen a submitted test. */
export function writePracticeSession(storage: PracticeStorage, owner: string, subjectPath: string, session: PracticeSession) {
  try {
    const key = sessionKey(owner, subjectPath, session.attemptId);
    const existing = parsePracticeSession(storage.getItem(key));
    if (existing?.submittedAt !== undefined && existing.submittedAt !== session.submittedAt) return false;
    if (existing && existing.savedAt > session.savedAt) return false;
    storage.setItem(key, JSON.stringify(session));
    return true;
  } catch { return false; }
}
export function practiceElapsed(session: PracticeSession, now: number) {
  if (session.submittedAt !== undefined) return session.elapsedMs;
  if (session.mode === "exam") return Math.max(0, Math.min(now, session.deadline ?? now) - session.startedAt);
  return Math.max(0, session.elapsedMs + (session.runStartedAt === undefined ? 0 : Math.max(0, now - session.runStartedAt)));
}
/** Keep a separate active question clock. A large unobserved gap (sleep or tab freeze)
 * is deliberately not extrapolated: active time is an approximate lower bound. */
export function checkpointQuestionFocus(session: PracticeSession, now: number, focused: boolean): PracticeSession {
  if (!session.questionTiming || session.submittedAt !== undefined) return session;
  const timing = session.questionTiming;
  const id = session.ids[session.at];
  const until = Math.min(now, session.deadline ?? now);
  const from = timing.focusStartedAt;
  const delta = from === undefined ? 0 : Math.max(0, until - from);
  const elapsed = delta <= 20_000 ? delta : 0;
  return { ...session, questionTiming: {
    ...timing,
    byId: from === undefined ? timing.byId : { ...timing.byId, [id]: (timing.byId[id] ?? 0) + elapsed },
    ...(delta > 20_000 ? { partial: true } : {}),
    focusStartedAt: focused && now < (session.deadline ?? Infinity) ? now : undefined,
  } };
}
export function beginQuestionFocus(session: PracticeSession, now: number, focused: boolean): PracticeSession {
  // An earlier session lacks its historic per-question data; retain it as a partial breakdown.
  const prepared = { ...session, questionTiming: session.questionTiming ?? { byId: {}, partial: true } };
  return checkpointQuestionFocus(prepared, now, focused);
}
export function lockQuestionConfidence(session: PracticeSession, ids: readonly string[]): PracticeSession {
  const locked = new Set(session.confidenceLocked);
  for (const id of ids) if (session.ids.includes(id)) locked.add(id);
  return { ...session, confidenceLocked: [...locked] };
}
export function setQuestionConfidence(session: PracticeSession, id: string, value: QuestionConfidence | undefined, now: number): PracticeSession {
  if (session.submittedAt !== undefined || now >= (session.deadline ?? Infinity) || !session.ids.includes(id) || session.marks[id] || session.confidenceLocked?.includes(id)) return session;
  const confidence = { ...session.confidence };
  if (value === undefined) delete confidence[id];
  else if (isConfidence(value)) confidence[id] = value;
  return { ...session, confidence, savedAt: now };
}
export function pausePractice(session: PracticeSession, now: number): PracticeSession {
  return { ...checkpointQuestionFocus(session, now, false), elapsedMs: practiceElapsed(session, now), runStartedAt: undefined, savedAt: now };
}
export function resumePractice(session: PracticeSession, now: number): PracticeSession {
  // An interrupted mark-as-you-go session counts time only until its last durable checkpoint, not the time it spent closed.
  const paused = pausePractice(session, session.savedAt);
  return { ...paused, savedAt: now, runStartedAt: now };
}
export function movePractice(session: PracticeSession, index: number, now: number): PracticeSession {
  const at = Math.max(0, Math.min(session.ids.length - 1, index));
  return { ...checkpointQuestionFocus(session, now, false), at, savedAt: now, visited: [...new Set([...session.visited, session.ids[at]])] };
}
export function submitPractice(session: PracticeSession, now: number, answered: string[], marks: PracticeMarks): PracticeSession {
  const elapsedMs = practiceElapsed(session, now);
  return { ...checkpointQuestionFocus(session, now, false), marks, answered: answered.filter(id => session.ids.includes(id)), submittedAt: now, savedAt: now, elapsedMs, runStartedAt: undefined };
}
export const practiceModeLabel = (mode: PracticeMode) => mode === "exam" ? "Timed exam" : "Mark-as-you-go practice";
export function practiceTotals(session: Pick<PracticeSession, "ids" | "marks" | "answered" | "visited" | "maxMarks">, marksFor: (id: string) => number | undefined) {
  let allMax = 0, awarded = 0, markedMax = 0, marked = 0, unavailable = 0, unknownMaximum = 0;
  for (const id of session.ids) {
    const sourceMax = marksFor(id);
    const max = session.maxMarks?.[id] ?? sourceMax;
    if (!sourceMax || (max !== undefined && max !== sourceMax)) unavailable++;
    if (!max) { unknownMaximum++; continue; }
    allMax += max;
    const score = session.marks[id];
    if (score?.max === max) { awarded += score.awarded; markedMax += max; marked++; }
  }
  const answered = session.answered ? new Set(session.answered) : undefined;
  return { allMax, awarded, markedMax, marked, unavailable,
    skipped: answered ? session.ids.length - answered.size : undefined,
    unvisited: session.ids.length - new Set(session.visited).size,
    markedPercent: markedMax ? Math.round(100 * awarded / markedMax) : undefined,
    fullPercent: allMax && !unknownMaximum ? Math.round(100 * awarded / allMax) : undefined };
}
