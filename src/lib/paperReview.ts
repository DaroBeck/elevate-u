import { dateKey, dayAt } from "./studyPlanner";
import { mistakeIsDue, type Mistake } from "./studyWorkspace";

export function parsePaperRetryDate(value: string, now = new Date()): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < dateKey(now)) return;
  const date = dayAt(value);
  if (!Number.isFinite(+date) || dateKey(date) !== value) return;
  date.setHours(0, 0, 0, 0);
  return +date;
}

export function paperReviewDocument(value: string | undefined): string | undefined {
  try {
    const url = new URL(value ?? "");
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* A missing link does not prevent saving a review. */ }
}

export function paperRetryHref(id?: string) {
  return "/hub?view=mistakes" + (id ? "&review=" + encodeURIComponent(id) : "");
}

export function listPaperRetries(mistakes: readonly Mistake[], now: number) {
  // Include scheduled paper reviews saved before the explicit flag was introduced.
  const entries = mistakes.filter(m => m.paperRetry || (m.paperUrl && m.dueAt > m.createdAt))
    .sort((a, b) => a.dueAt - b.dueAt || b.createdAt - a.createdAt);
  return { entries, due: entries.filter(m => mistakeIsDue(m, now)).length };
}

export function paperReviewRecommendation(schemeUrl: string | undefined) {
  return paperReviewDocument(schemeUrl)
    ? { instruction:"Open this paper’s mark scheme, pick one question where you dropped marks, then save it and set a retry date.", action:"mistake" as const }
    : { instruction:"Use your marked work to pick one question to try again. If you don’t have marked work, schedule a fresh attempt instead.", action:"retry" as const };
}
