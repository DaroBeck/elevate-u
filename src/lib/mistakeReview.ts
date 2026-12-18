import { recordableBankScore, type BankQuestionScore } from "./questionBankMarks";

export const pilotReviewHref = "/mistake-bank/review";
export const pilotCoursePath = "/gcse/biology/aqa";
export type ReviewMark = { awarded: number; max: number; at: number };
export type MistakeReviewHistory = { original?: ReviewMark; attempts: ReviewMark[] };
const dayMs = 86_400_000;
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" });

export function pilotQuestionId(id: string) { return /^gcse-biology-aqa-[a-z0-9-]{1,125}$/.test(id); }

function safeMark(input: unknown): ReviewMark | undefined {
  if (!input || typeof input !== "object") return;
  const { awarded, max, at } = input as ReviewMark;
  if (typeof awarded !== "number" || max > 100 || !recordableBankScore(String(awarded), max) || !Number.isSafeInteger(at) || at < 0 || at > 8.64e15) return;
  return { awarded, max, at };
}

export function cleanMistakeReview(input: unknown): MistakeReviewHistory | undefined {
  if (!input || typeof input !== "object") return;
  const { original, attempts } = input as MistakeReviewHistory;
  if (!Array.isArray(attempts)) return;
  const cleaned = attempts.slice(-8).map(safeMark).filter((x): x is ReviewMark => !!x).sort((a,b)=>a.at-b.at);
  return cleaned.length ? { original: safeMark(original), attempts: cleaned } : undefined;
}

export function masteredReview(history?: MistakeReviewHistory) {
  const recent = history?.attempts.slice(-2);
  return !!recent && recent.length === 2 && recent.every(mark => mark.awarded === mark.max) &&
    recent[0].max === recent[1].max && dayKey.format(recent[0].at) !== dayKey.format(recent[1].at);
}

export function gradeRetry(history: MistakeReviewHistory | undefined, previous: BankQuestionScore | undefined, score: BankQuestionScore, now: number) {
  const mark = safeMark({ ...score, at: now });
  if (!mark || masteredReview(history)) return;
  const latest = history?.attempts.at(-1);
  if (latest && (latest.at >= now || dayKey.format(latest.at) === dayKey.format(now))) return;
  const next = {
    original: history ? history.original : (previous && previous.max === mark.max ? safeMark({...previous, at: previous.at ?? now}) : undefined),
    attempts: [...(history?.attempts ?? []), mark].slice(-8),
  };
  return { history: next, dueAt: now + (mark.awarded === mark.max ? 3 : 1) * dayMs, mastered: masteredReview(next) };
}
