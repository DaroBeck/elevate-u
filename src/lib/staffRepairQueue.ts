import { coursePath, parseReport } from "./resourceInbox";
import type { BankImage, BankQuestionRef } from "./questionBankIndex";

export const repairCategories = {
  crop: "Question crops and answer boxes",
  quality: "Question Bank quality checks",
  topic: "Missing topic tags",
  scheme: "Missing mark-scheme crops",
  tier: "Tier matches",
  insert: "Inserts and supporting documents",
  link: "Source links",
} as const;
export type RepairCategory = keyof typeof repairCategories;
export type RepairFinding = {
  id: string; category: RepairCategory; page: string; item: string; evidence: string;
  status: "confirmed" | "review" | "unavailable"; reportIds: string[]; href?: string;
};

const coursePage = /^\/[a-z0-9-]{1,16}\/[a-z0-9-]{1,120}\/[a-z0-9-]{1,40}\/[a-z0-9-]{1,40}$/;
const reportId = /^[a-zA-Z0-9_-]{1,70}$/;
const questionId = /^[a-z0-9-]{1,240}$/;

export function repairQuestionHref(page: string, id: string) {
  return coursePage.test(page) && questionId.test(id) ? page + "?item=" + id : undefined;
}

export function reportedRepairs(
  rows: readonly { id: string; message: string; status?: string }[],
  validate: (report: ReturnType<typeof parseReport>) => boolean,
): RepairFinding[] {
  const grouped = new Map<string, RepairFinding>();
  for (const row of rows) {
    if (!reportId.test(row.id) || (row.status && !["open", "in-review"].includes(row.status))) continue;
    const report = parseReport(row.message);
    if (!report.route || !validate(report)) continue;
    const section = report.route.section ?? ({
      "Past Papers": "past-papers", "Question Bank": "question-bank", "Specification / syllabus": "specification",
      "Course overview": "overview", "Grade Boundaries": "grade-boundaries",
    } as Record<string, string>)[report.section];
    if (!section) continue;
    const page = coursePath(report.route) + "/" + section;
    if (!coursePage.test(page)) continue;
    const claim = report.item + " " + report.details;
    let category: RepairCategory | undefined;
    if (section === "question-bank" && /\b(?:tier|foundation|higher)\b/i.test(claim) &&
      /\b(?:wrong|mismatch|match|repeat|different|duplicate|twin|suppressed)\b/i.test(claim)) category = "tier";
    else if (section === "question-bank" && /\b(?:topic tags?|topic classification|topic mapping)\b/i.test(claim)) category = "topic";
    else if (section === "question-bank" && /\bmark[ -]scheme\b/i.test(claim) && /\b(?:missing|crop|unavailable)\b/i.test(claim)) category = "scheme";
    else if (section === "question-bank" && /\b(?:crops?|answer box(?:es)?|clipped|cut off)\b/i.test(claim)) category = "crop";
    else if (report.kind === "Missing resource" && /\b(?:inserts?|data booklet|formulae? (?:sheet|booklet)|source (?:pack|booklet)|answer booklet)\b/i.test(claim)) category = "insert";
    else if (report.kind === "Broken resource") category = "link";
    if (!category) continue;
    const exact = report.questionId ?? (report.paperHash && report.document ? [report.paperHash, report.document].join("|") : undefined);
    const id = "report:" + (exact ? [page, category, exact].join("|") : row.id);
    const previous = grouped.get(id);
    if (previous) { if (!previous.reportIds.includes(row.id)) previous.reportIds.push(row.id); continue; }
    grouped.set(id, {
      id, category, page, item: report.item || repairCategories[category],
      status: "review", evidence: "Student report; check the original resource before editing.", reportIds: [row.id],
      href: (report.questionId && repairQuestionHref(page, report.questionId)) || page,
    });
  }
  return [...grouped.values()];
}

function invalidCrop(crop: BankImage) {
  return !crop[0]?.trim() || !Number.isFinite(crop[1]) || !Number.isFinite(crop[2]) || crop[1] <= 0 || crop[2] <= 0;
}
function codeTier(page: string, code: string) {
  const normal = code.replace(/\s/g, "").toUpperCase();
  // Restrict the inference to specific known tiered code families. Never read
  // "H" from an OCR A Level code or "F" from an untiered component.
  const match = page.endsWith("/aqa/question-bank") && page.startsWith("/gcse/")
    ? normal.match(/^\d{4}\/[12][FH]$/)
    : page.endsWith("/edexcel/question-bank") && page.startsWith("/gcse/")
      ? normal.match(/^1[A-Z]{2}\/[123][FH]$/) : null;
  return match ? normal.endsWith("F") ? "foundation" : "higher" : undefined;
}
export function indexedRepairs(page: string, questions: readonly BankQuestionRef[]): RepairFinding[] {
  const byId = new Map(questions.map(question => [question.id, question]));
  const found: RepairFinding[] = [];
  for (const q of questions) {
    const push = (category: RepairCategory, evidence: string, status: RepairFinding["status"] = "review") => found.push({
      id: category + ":" + q.id, category, page, item: `${q.sitting} · ${q.paperCode} · Q${q.ref}`,
      status, evidence, reportIds: [], href: repairQuestionHref(page, q.id),
    });
    const images = q.images;
    if (images && (!images.question.length || [...images.question, ...images.stem, ...images.scheme].some(invalidCrop))) {
      push("crop", "Question Bank index has a missing crop or invalid crop dimensions; check the original question.");
    }
    // Reference-only banks intentionally have no crops. Don't imply their
    // mark schemes are missing, or that a missing crop means a wrong answer.
    if (images && q.codes.length === 0) {
      push("topic", "No topic tag is indexed. Check the question and its original context against the course specification before classifying.", "unavailable");
    }
    if (images && !images.scheme.length) {
      push("scheme", q.schemePdf
        ? (q.schemePage > 1 ? `No mark-scheme crop is indexed. The matching scheme is on verified PDF page ${q.schemePage}; the original PDF remains available.` : "No mark-scheme crop is indexed. An original mark-scheme PDF is listed; verify and crop the exact question before adding it.")
        : "No mark-scheme crop or original PDF is indexed. Confirm source availability before attempting a repair.", "unavailable");
    }
    const expected = codeTier(page, q.paperCode);
    const twin = q.twin && byId.get(q.twin.id);
    if ((expected && q.tier && q.tier !== expected) || (q.twin && (!twin || !q.tier || twin.tier === q.tier ||
        q.twin.tier !== twin.tier || twin.twin?.id !== q.id || twin.sitting !== q.sitting ||
        twin.paperLabel !== q.paperLabel || twin.marks !== q.marks))) {
      push("tier", "The tier label or paired question conflicts with its paper code or matching metadata.");
    }
  }
  return found;
}

export type RepairUsage = { from: string; through: string; views: Map<string, number> };
/** Only aggregate page totals from a trusted, server-side analytics export. */
export function parseRepairUsage(value: string | undefined, now = new Date()): RepairUsage | undefined {
  if (!value || value.length > 131_072) return;
  try {
    const parsed = JSON.parse(value) as { from?: unknown; through?: unknown; pageViews?: unknown };
    if (typeof parsed.from !== "string" || typeof parsed.through !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(parsed.from) || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.through)) return;
    const start = Date.parse(parsed.from), end = Date.parse(parsed.through), today = now.getTime();
    if (!(start <= end && end <= today && today - end <= 45 * 86_400_000) ||
        new Date(start).toISOString().slice(0, 10) !== parsed.from ||
        new Date(end).toISOString().slice(0, 10) !== parsed.through) return;
    if (!parsed.pageViews || typeof parsed.pageViews !== "object" || Array.isArray(parsed.pageViews)) return;
    const views = new Map<string, number>();
    for (const [page, count] of Object.entries(parsed.pageViews))
      if (coursePage.test(page) && typeof count === "number" && Number.isSafeInteger(count) && count >= 0) views.set(page, count);
    if (views.size) return { from: parsed.from, through: parsed.through, views };
  } catch { /* absent or invalid analytics are not traffic data */ }
}

export function rankRepairs(rows: readonly RepairFinding[], usage?: RepairUsage) {
  return [...rows].sort((a, b) => {
    const first = usage?.views.get(a.page), second = usage?.views.get(b.page);
    return (second ?? -1) - (first ?? -1)
      || Number(b.status === "confirmed") - Number(a.status === "confirmed")
      || b.reportIds.length - a.reportIds.length
      || a.page.localeCompare(b.page) || a.item.localeCompare(b.item) || a.id.localeCompare(b.id);
  });
}
