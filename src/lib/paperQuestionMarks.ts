// Per-question notes a student makes while sitting a past paper: how each
// question went and which ones they bookmarked. Pure helpers; the browser store
// lives in src/components/pastpapers/paperQuestionStore.ts.

export type PaperQuestionStatus = "right" | "unsure" | "wrong";
export type PaperQuestionMark = { s?: PaperQuestionStatus; b?: true; at: number };
export type PaperQuestionSheet = {
  title: string;
  subject: string;
  href?: string;
  paperUrl?: string;
  count: number;
  extra: string[];
  q: Record<string, PaperQuestionMark>;
  at: number;
};
export type PaperQuestionBook = Record<string, PaperQuestionSheet>;

export const paperQuestionKey = "elevateu:paper-questions:v1";
export const defaultQuestionCount = 10;
export const maxQuestionCount = 40;
const maxPapers = 300;
const statuses = new Set<PaperQuestionStatus>(["right", "unsure", "wrong"]);

const text = (value: unknown, length: number) => typeof value === "string" ? value.trim().slice(0, length) : "";

/** A question label such as "3", "3(b)" or "12 (a)(ii)"; undefined when it isn't one. */
export function questionLabel(value: unknown): string | undefined {
  const label = text(value, 16).replace(/\s+/g, "");
  return /^[0-9]{1,2}[a-z0-9()]{0,10}$/i.test(label) ? label.toLowerCase() : undefined;
}

/** Natural order: 2 before 10, 3 before 3(a), 3(a) before 3(b). */
export function compareQuestions(a: string, b: string) {
  const na = parseInt(a, 10), nb = parseInt(b, 10);
  return na - nb || a.length - b.length || a.localeCompare(b);
}

export function parsePaperQuestions(raw: string | null): PaperQuestionBook {
  let stored: unknown;
  try { stored = JSON.parse(raw ?? "{}"); } catch { return {}; }
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return {};
  const book: PaperQuestionBook = {};
  for (const [id, value] of Object.entries(stored as Record<string, unknown>).slice(0, maxPapers)) {
    if (!id || id.length > 400 || !value || typeof value !== "object") continue;
    const sheet = value as Record<string, unknown>;
    const q: Record<string, PaperQuestionMark> = {};
    if (sheet.q && typeof sheet.q === "object") {
      for (const [label, mark] of Object.entries(sheet.q as Record<string, unknown>).slice(0, 120)) {
        const clean = questionLabel(label);
        if (!clean || !mark || typeof mark !== "object") continue;
        const m = mark as Record<string, unknown>;
        const entry: PaperQuestionMark = { at: typeof m.at === "number" && Number.isFinite(m.at) ? m.at : 0 };
        if (statuses.has(m.s as PaperQuestionStatus)) entry.s = m.s as PaperQuestionStatus;
        if (m.b === true) entry.b = true;
        if (entry.s || entry.b) q[clean] = entry;
      }
    }
    const count = typeof sheet.count === "number" && Number.isInteger(sheet.count) ? Math.min(maxQuestionCount, Math.max(1, sheet.count)) : defaultQuestionCount;
    const extra = Array.isArray(sheet.extra) ? [...new Set(sheet.extra.map(questionLabel).filter((x): x is string => Boolean(x)))].slice(0, 60) : [];
    const href = text(sheet.href, 600);
    const paperUrl = text(sheet.paperUrl, 600);
    book[id] = {
      title: text(sheet.title, 200) || "Past paper", subject: text(sheet.subject, 120),
      href: href.startsWith("/") && !href.startsWith("//") ? href : undefined,
      paperUrl: /^https:\/\//.test(paperUrl) ? paperUrl : undefined,
      count, extra, q, at: typeof sheet.at === "number" && Number.isFinite(sheet.at) ? sheet.at : 0,
    };
  }
  return book;
}

/** Every label shown for a paper: 1..count, plus any parts the student added. */
export function sheetLabels(sheet: Pick<PaperQuestionSheet, "count" | "extra" | "q">) {
  const labels = new Set<string>();
  for (let i = 1; i <= sheet.count; i++) labels.add(String(i));
  for (const label of sheet.extra) labels.add(label);
  for (const label of Object.keys(sheet.q)) labels.add(label);
  return [...labels].sort(compareQuestions);
}

export function sheetSummary(sheet: Pick<PaperQuestionSheet, "q">) {
  const marks = Object.values(sheet.q);
  return {
    right: marks.filter(m => m.s === "right").length,
    unsure: marks.filter(m => m.s === "unsure").length,
    wrong: marks.filter(m => m.s === "wrong").length,
    bookmarked: marks.filter(m => m.b).length,
  };
}

export type PaperBookmark = { paperId: string; question: string; title: string; subject: string; href?: string; paperUrl?: string; status?: PaperQuestionStatus; at: number };

/** Bookmarked paper questions, newest first. */
export function paperBookmarks(book: PaperQuestionBook): PaperBookmark[] {
  return Object.entries(book).flatMap(([paperId, sheet]) => Object.entries(sheet.q).filter(([, m]) => m.b).map(([question, m]) => ({
    paperId, question, title: sheet.title, subject: sheet.subject, href: sheet.href, paperUrl: sheet.paperUrl, status: m.s, at: m.at,
  }))).sort((a, b) => b.at - a.at);
}

/** Drops papers with nothing marked and keeps the store under its size limit. */
export function prunePaperQuestions(book: PaperQuestionBook): PaperQuestionBook {
  const kept = Object.entries(book).filter(([, sheet]) => Object.keys(sheet.q).length || sheet.extra.length || sheet.count !== defaultQuestionCount)
    .sort((a, b) => b[1].at - a[1].at).slice(0, maxPapers);
  return Object.fromEntries(kept);
}
