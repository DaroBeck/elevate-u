import { aqaGcseBiology } from "./paperArchives/aqaGcseBiology";
import { ocrFsmq } from "./paperArchives/ocrFsmq";
import { aqaFurtherMaths } from "./paperArchives/aqaFurtherMaths";
import { wjecAdditionalMaths } from "./paperArchives/wjecAdditionalMaths";

// Per-subject past-paper records can link to official public source files or
// to files the site has permission to host. The static archive is a fallback
// for deployments without published staff-managed records.

// An extra resource that goes with a paper — a formulae sheet, insert, data
// booklet, source pack, etc. Just a label and a link/file.
export type PaperResource = { label: string; url: string };

// Grade boundaries for a paper: the minimum raw mark for each grade. Added
// later (from the grade boundaries page); until then grades show as pending.
export type GradeBoundary = { grade: string; min: number };

// The grade a raw mark earns, given the paper's boundaries (highest grade
// whose minimum mark the score reaches). Returns null when no boundaries
// exist yet, or "U" when the score is below the lowest boundary.
export function gradeForScore(
  score: number,
  boundaries?: GradeBoundary[],
): string | null {
  if (!boundaries || boundaries.length === 0 || !Number.isFinite(score)) {
    return null;
  }
  const sorted = [...boundaries].sort((a, b) => b.min - a.min);
  for (const boundary of sorted) {
    if (score >= boundary.min) return boundary.grade;
  }
  return "U";
}

export type PastPaper = {
  year: number;
  // Exam session, e.g. "November 2024", "June 2023".
  session: string;
  // Groups the paper when filtering by Paper/Unit/Module, e.g. "Paper 1",
  // "Unit 2", "Component 3".
  group: string;
  // Display title, e.g. "Paper 1: Multiple Choice (Timezone 2)".
  title: string;
  // Syllabus/paper code, e.g. "7707/12".
  code?: string;
  // Total marks (shown next to the score box), e.g. 35.
  maxMarks?: number;
  // Confirmed exam duration. Omit when unknown.
  durationMinutes?: number;
  questionPaper?: string;
  markScheme?: string;
  examinerReport?: string;
  // Any extra files that come with the paper (formulae sheet, insert, etc.).
  extras?: PaperResource[];
  // Raw-mark grade boundaries for this paper (added later).
  gradeBoundaries?: GradeBoundary[];
  // When the subject offers more than one spec variant (see `variants`),
  // tag the paper, e.g. "Modular", "Linear", "9–1", "A*–G".
  variant?: string;
  // Modified / accessibility versions (enlarged, braille, etc.) — filtered
  // separately from the standard papers.
  modified?: boolean;
  // Papers on a withdrawn/legacy specification are shown in their own section
  // lower down the page.
  legacy?: boolean;
};

export type SubjectPastPapers = {
  // If set, a filter appears letting learners switch between spec variants —
  // e.g. ["Linear", "Modular"] (Edexcel) or ["9–1", "A*–G"] (Cambridge).
  variants?: string[];
  papers: PastPaper[];
  // Optional source and qualification notes for a verified archive.
  source?: { label: string; url: string };
  legacySource?: { label: string; url: string };
};

// A stable per-paper key (used for score/completion tracking in the browser).
// Must uniquely identify each card so scores don't bleed across papers — in
// particular a modified paper shares its code + session with the standard
// version, so the key also folds in the title, variant and modified flag.
export function pastPaperKey(paper: PastPaper): string {
  return [
    paper.year,
    paper.session,
    paper.group,
    paper.title,
    paper.code ?? "",
    paper.variant ?? "",
    paper.modified ? "modified" : "",
  ].join("|");
}

// Papers are managed in the database via the staff back-office; this static
// map is kept as an optional fallback/seed source.
const pastPapers: Record<string, SubjectPastPapers> = {
  "gcse/biology/aqa": aqaGcseBiology,
  "level-3/additional-maths/ocr": ocrFsmq,
  "level-2/further-maths/aqa": aqaFurtherMaths,
  "level-2/additional-maths/wjec": wjecAdditionalMaths,
};

export function getPastPapers(
  level: string,
  subjectSlug: string,
  boardCode: string,
): SubjectPastPapers | undefined {
  return pastPapers[`${level}/${subjectSlug}/${boardCode}`];
}
