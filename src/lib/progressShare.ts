// "Share your progress with a parent or tutor": a read-only snapshot of a
// student's progress, carried entirely in the link's #fragment. Browsers never
// send the fragment to a server, so nothing is stored or uploaded, and the
// link can't be used to change anything.

export type SharedSubject = {
  name: string; level: string; board: string; path: string;
  papers: number;
  scores: { label: string; value: string; max?: number }[];
  checklist?: { confident: number; learning: number; practice: number };
};
export type ProgressSnapshot = {
  v: 1;
  name?: string;
  at: number;
  streak: number; bestStreak: number;
  weekSeconds: number; weekDays: number; weekQuestions: number; weekPapers: number;
  studiedDays: number;
  subjects: SharedSubject[];
};

const MAX = 8000;
const text = (value: unknown, max: number) => typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max) : "";
const count = (value: unknown, max = 1_000_000) => typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(max, Math.round(value))) : 0;

function toBase64Url(raw: string) {
  const bytes = new TextEncoder().encode(raw);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(value: string) {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, c => c.charCodeAt(0)));
}

export function encodeSnapshot(snapshot: ProgressSnapshot) {
  return toBase64Url(JSON.stringify(cleanSnapshot(snapshot)));
}

/** Reads a snapshot back, keeping only well-formed fields. */
export function decodeSnapshot(fragment: string): ProgressSnapshot | undefined {
  if (!fragment || fragment.length > MAX * 2 || !/^[A-Za-z0-9_-]+$/.test(fragment)) return undefined;
  try {
    const value: unknown = JSON.parse(fromBase64Url(fragment));
    if (!value || typeof value !== "object" || (value as { v?: unknown }).v !== 1) return undefined;
    return cleanSnapshot(value as ProgressSnapshot);
  } catch { return undefined; }
}

function cleanSnapshot(raw: ProgressSnapshot): ProgressSnapshot {
  const subjects = Array.isArray(raw.subjects) ? raw.subjects.slice(0, 12) : [];
  return {
    v: 1,
    name: text(raw.name, 40) || undefined,
    at: count(raw.at, 8.64e15),
    streak: count(raw.streak, 10_000), bestStreak: count(raw.bestStreak, 10_000),
    weekSeconds: count(raw.weekSeconds, 7 * 86400), weekDays: count(raw.weekDays, 7),
    weekQuestions: count(raw.weekQuestions, 100_000), weekPapers: count(raw.weekPapers, 1000),
    studiedDays: count(raw.studiedDays, 100_000),
    subjects: subjects.filter(s => s && typeof s === "object").map(s => ({
      name: text(s.name, 80), level: text(s.level, 40), board: text(s.board, 40),
      path: /^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(String(s.path)) ? String(s.path) : "",
      papers: count(s.papers, 10_000),
      scores: (Array.isArray(s.scores) ? s.scores.slice(0, 6) : []).map(score => ({
        label: text(score?.label, 80), value: text(score?.value, 20),
        ...(typeof score?.max === "number" ? { max: count(score.max, 10_000) } : {}),
      })),
      ...(s.checklist ? { checklist: { confident: count(s.checklist.confident), learning: count(s.checklist.learning), practice: count(s.checklist.practice) } } : {}),
    })).filter(s => s.name),
  };
}
