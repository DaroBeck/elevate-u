import { ocrFoundations, ocrFoundationsWithdrawal } from "./paperArchives/ocrFsmqRoutes";

export const qualificationArchivePath = "/archive";

type ArchivedQualification = {
  title: string;
  board: string;
  level: string;
  code: string;
  href: string;
  lastAssessment?: string;
  summary: string;
  source: string;
};

/** Withdrawn qualifications only. Older specifications of a still-current
 * qualification stay in that qualification's own past-paper archive. */
export const archivedQualifications: readonly ArchivedQualification[] = [
  {
    title: "Foundations of Advanced Mathematics (MEI)",
    board: "OCR",
    level: "Level 2",
    code: "6989",
    href: ocrFoundations + "/past-papers",
    lastAssessment: "June 2018",
    summary: "The withdrawn Intermediate FSMQ. Browse the specification and available past exam materials. This is separate from Level 3 OCR Additional Mathematics (6993).",
    source: ocrFoundationsWithdrawal,
  },
];
