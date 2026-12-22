import { cleanMistakeReview, masteredReview, type MistakeReviewHistory } from "./mistakeReview";
import { legacyFsmqPdfPath } from "./legacyFsmqPdf";
import { cleanSubjectDefaults, type StudySubjectDefaults } from "./studySubjectDefaults";
import { cleanRecentSubjectRemovals, type SubjectRemoval } from "./subjectLimits";
import mirrorBase from "./paperArchives/mirror/base.json";

export type StudySubject = { path: string; name: string; level: string; board: string; defaults?: StudySubjectDefaults };
export type StudyVisit = { subject: StudySubject; href: string; label: string; at: number };
export type Mistake = {
  id: string; title: string; subject: string; question: string; notes: string;
  href?: string; paperUrl?: string; createdAt: number; dueAt: number; reviewedAt?: number; reviewOutcome?: "not-yet" | "got-it"; paperRetry?: boolean; guidedReview?: MistakeReviewHistory;
};
export type StudyWorkspace = { subjects: StudySubject[]; recent: StudyVisit[]; mistakes: Mistake[]; subjectRemovals?: SubjectRemoval[] };
export const EMPTY_STUDY: StudyWorkspace = { subjects: [], recent: [], mistakes: [] };
export const DAY = 86_400_000;

const levelPath = "(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)";
const subjectCore = "/" + levelPath + "/[a-z0-9-]+/[a-z0-9-]+";
const subjectPattern = new RegExp("^" + subjectCore + "$");
const resourcePattern = new RegExp("^(" + subjectCore + ")(?:/[a-z0-9-]+)?$");
const allowedParams = new Set(["spec", "tier", "paper", "session", "year", "variant", "qualification", "format", "sort", "view", "by", "group", "modified", "attempt", "item", "retryPaper"]);
const field = (input: unknown, length: number) => typeof input === "string" ? input.trim().slice(0, length) : "";
function positiveDate(input: unknown): input is number {
  return typeof input === "number" && Number.isFinite(input) && input >= 0;
}

export function studyLink(value: unknown, subjectPath?: string): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.length > 3000 || value.includes("\\")) return;
  try {
    const url = new URL(value, "https://study.local");
    const match = resourcePattern.exec(url.pathname);
    if (url.origin !== "https://study.local" || !match || (subjectPath && match[1] !== subjectPath)) return;
    const query = new URLSearchParams();
    for (const [key, val] of url.searchParams) {
      if (allowedParams.has(key) && val.length <= (key === "attempt" || key === "retryPaper" ? 1300 : 180)) query.set(key, val);
    }
    return url.pathname + (query.size ? "?" + query.toString() : "");
  } catch { return undefined; }
}

// ElevateU's hosted copies of official papers (see src/lib/paperMirror.ts).
const mirrorHost = (() => {
  try { return mirrorBase.base ? new URL(mirrorBase.base).hostname : ""; } catch { return ""; }
})();

export function officialPaperLink(value: unknown): string | undefined {
  const local = legacyFsmqPdfPath(value);
  if (local) return local;
  if (typeof value !== "string" || value.length > 1600) return;
  try {
    const u = new URL(value);
    const official = ["aqa.org.uk", "ocr.org.uk", "pearson.com", "cambridgeinternational.org",
      "wjec.co.uk", "eduqas.co.uk", "cbac.co.uk", "ccea.org.uk", "oxfordaqa.com", "ibo.org",
      "collegeboard.org", "healthandcarelearning.wales", "sqa.org.uk"];
    const host = official.some(domain => u.hostname === domain || u.hostname.endsWith("." + domain))
      || (mirrorHost !== "" && u.hostname === mirrorHost);
    if (u.protocol === "https:" && host && !u.username && !u.password && !u.search) return u.href;
  } catch { /* malformed URL */ }
}

function cleanSubject(value: unknown): StudySubject | undefined {
  if (!value || typeof value !== "object") return;
  const row = value as Record<string, unknown>;
  const path = field(row.path, 210), name = field(row.name, 110);
  if (!subjectPattern.test(path) || !name) return;
  const defaults = cleanSubjectDefaults(row.defaults);
  return { path, name, level: field(row.level, 40), board: field(row.board, 70), ...(defaults && { defaults }) };
}

export function parseStudy(raw: string | null): StudyWorkspace {
  if (!raw || raw.length > 700_000) return EMPTY_STUDY;
  try {
    const value = JSON.parse(raw);
    const subjects = (Array.isArray(value?.subjects) ? value.subjects.slice(0, 48) : [])
      .map(cleanSubject).filter((x: StudySubject | undefined): x is StudySubject => Boolean(x));
    const distinctSubjects = [...new Map<string, StudySubject>(subjects.map((item: StudySubject) => [item.path,item])).values()];
    const recent: StudyVisit[] = [];
    for (const v of Array.isArray(value?.recent) ? value.recent.slice(0, 32) : []) {
      const subject = cleanSubject(v?.subject);
      const href = subject && studyLink(v?.href, subject.path);
      if (subject && href && positiveDate(v?.at)) recent.push({ subject, href, label: field(v.label, 128) || subject.name, at: v.at });
    }
    const mistakes: Mistake[] = [];
    for (const x of Array.isArray(value?.mistakes) ? value.mistakes.slice(0, 250) : []) {
      const id = field(x?.id, 80), title = field(x?.title, 150);
      if (!id || !title || !positiveDate(x?.createdAt) || !positiveDate(x?.dueAt)) continue;
      mistakes.push({ id, title, subject: field(x.subject, 120), question: field(x.question, 40), notes: field(x.notes, 800),
        href: studyLink(x.href), paperUrl: officialPaperLink(x.paperUrl), createdAt: x.createdAt, dueAt: x.dueAt,
        reviewedAt: positiveDate(x.reviewedAt) ? x.reviewedAt : undefined,
        reviewOutcome: x.reviewOutcome === "not-yet" || x.reviewOutcome === "got-it" ? x.reviewOutcome : undefined, paperRetry: x.paperRetry === true ? true : undefined, guidedReview: cleanMistakeReview(x.guidedReview) });
    }
    const subjectRemovals = cleanRecentSubjectRemovals(value?.subjectRemovals);
    return { subjects:distinctSubjects, recent, mistakes, ...(subjectRemovals.length > 0 && {subjectRemovals}) };
  } catch { return EMPTY_STUDY; }
}

export function studyResumeHref(subject: StudySubject, visit?: StudyVisit): string {
  return studyLink(visit?.href, subject.path) ?? subject.path;
}
export function mistakeIsDue(item: Mistake, now: number): boolean { return !masteredReview(item.guidedReview) && item.dueAt <= now; }
export function nextReview(item: Mistake, now: number, days: number, reviewed: boolean): Mistake {
  return { ...item, dueAt: now + days * DAY, reviewedAt: reviewed ? now : item.reviewedAt };
}
