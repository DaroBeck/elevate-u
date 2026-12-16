import { archivePaperGroup, archiveSittingKey, isExamSitting } from "./paperPractice";
import type { PastPaper } from "./pastPapers";

const columnOf = (paper: PastPaper, route?: string) => archivePaperGroup(paper, route) || "Other papers";

export function sittingMatrixColumns(papers: readonly PastPaper[], route?: string) {
  const columns = [...new Set(papers.map(paper => columnOf(paper, route)))];
  return columns.length <= 4 ? columns.sort((a, b) => a.localeCompare(b, "en", { numeric: true })) : [];
}

export function papersByMatrixColumn(papers: readonly PastPaper[], route?: string) {
  const grouped = new Map<string, PastPaper[]>();
  for (const paper of papers) {
    const column = columnOf(paper, route);
    const entries = grouped.get(column);
    if (entries) entries.push(paper);
    else grouped.set(column, [paper]);
  }
  return grouped;
}

/** Specimens and practice sets may use different labels from actual components.
 * Show them separately rather than letting them add redundant exam columns. */
export function sittingMatrixLayout(visible: readonly PastPaper[], filtered: readonly PastPaper[], route?: string) {
  const regularOnly = visible.some(paper => isExamSitting(archiveSittingKey(paper)));
  const columnPapers = filtered.filter(paper => isExamSitting(archiveSittingKey(paper)) === regularOnly);
  return { columns: sittingMatrixColumns(columnPapers, route), regularOnly };
}

const qualificationLabels = [
  ["a-level", "A Level exams"],
  ["as-level", "AS Level exams"],
  [undefined, "Other papers and materials"],
] as const;

/** Keep explicit levels apart on combined archives. Untagged papers never inherit a level. */
export function paperQualificationSections(visible: readonly PastPaper[], filtered: readonly PastPaper[], route?: string) {
  if (!route?.startsWith("a-level/") || !filtered.some(p => p.qualificationLevel === "as-level")) return [];
  const sections = qualificationLabels.flatMap(([level, label]) => {
    const totals = filtered.filter(p => p.qualificationLevel === level);
    return totals.length ? [{ label, totals, papers: visible.filter(p => p.qualificationLevel === level) }] : [];
  });
  return sections.length > 1 ? sections : [];
}

/** The column labels the paper number; retain meaningful subtitle, option or tier. */
export function paperCellTitle(title: string, column?: string) {
  const clean = title.trim();
  if (!column) return clean;
  const normal = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");
  if (normal(clean) === normal(column)) return "";
  const numberedColumn = column.trim().match(/^(?:paper|component|unit)\s+(\d+[a-z]?)$/i);
  const titlePrefix = clean.match(/^(?:paper|component|unit)\s+(\d+[a-z]?)(?=$|[\s:–—·-])/i);
  if (!numberedColumn || !titlePrefix || numberedColumn[1].toLowerCase() !== titlePrefix[1].toLowerCase()) return clean;
  return clean.slice(titlePrefix[0].length).replace(/^[\s:–—·-]+/, "");
}
