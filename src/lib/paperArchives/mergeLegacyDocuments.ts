import type { PastPaper, SubjectPastPapers } from "../pastPapers";

function identity(paper: PastPaper) {
  return `${paper.session.trim().toLowerCase()}|${paper.code?.toUpperCase().replace(/[^A-Z0-9]/g,"") ?? ""}`;
}

/** Fill missing documents on an exact legacy component, without changing existing progress keys.
 * Ambiguous matches are left alone, as are all current, specimen and modified rows. */
export function mergeVerifiedLegacyDocuments(
  archive: SubjectPastPapers | undefined,
  additions: readonly PastPaper[] | undefined,
): SubjectPastPapers | undefined {
  if (!additions?.length) return archive;
  const papers = [...(archive?.papers ?? [])];
  for (const row of additions) {
    if (!row.legacy || !row.code || row.modified || (row.kind && row.kind !== "past")) continue;
    const match = papers.map((paper, index) => ({paper,index})).filter(({paper}) =>
      !paper.modified && (!paper.kind || paper.kind === "past") && paper.code && identity(paper) === identity(row));
    if (match.length > 1 || (match.length === 1 && !match[0].paper.legacy)) continue;
    if (match.length === 1) {
      const {paper,index} = match[0];
      papers[index] = {
        ...paper,
        questionPaper: paper.questionPaper ?? row.questionPaper,
        markScheme: paper.markScheme ?? row.markScheme,
        examinerReport: paper.examinerReport ?? row.examinerReport,
      };
    } else if (row.questionPaper || row.markScheme || row.examinerReport) {
      papers.push(row);
    }
  }
  return { ...(archive ?? {}), papers };
}
