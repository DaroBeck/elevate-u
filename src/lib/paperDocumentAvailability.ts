import type { PastPaper } from "./pastPapers";

export type PaperDocument = "questionPaper" | "markScheme" | "examinerReport";
export type PaperDocumentState = "not-released" | "not-applicable" | "missing";
export type VerifiedDocumentStatus = { state: PaperDocumentState; source: string; checkedOn: string };
export type ArchiveDocumentStatus = { document: PaperDocument; state: PaperDocumentState | "unverified"; source?: string; checkedOn?: string };
const documents: readonly PaperDocument[] = ["questionPaper", "markScheme", "examinerReport"];

export function archiveDocumentStatuses(paper: PastPaper, spoilersHidden: boolean): ArchiveDocumentStatus[] {
  return documents.flatMap<ArchiveDocumentStatus>(document => {
    if (paper[document] || (spoilersHidden && document !== "questionPaper")) return [];
    const known = paper.documentAvailability?.[document];
    if (known) return [{ document, ...known }];
    // No sitting took place for an example paper, so a sitting report does
    // not apply. Do not assume the same about mark schemes or real sittings.
    if (document === "examinerReport" && (paper.kind === "specimen" || paper.kind === "sample" || paper.kind === "practice") && !paper.assessmentType) {
      return [{ document, state: "not-applicable" }];
    }
    return [{ document, state: "unverified" }];
  });
}

export const archiveDocumentStatusLabel = {
  "not-released": "Not publicly released when checked",
  "not-applicable": "Not applicable",
  "missing": "Missing link",
  "unverified": "No verified link",
} as const;
