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
