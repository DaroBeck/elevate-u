import type { PaperDocument, VerifiedDocumentStatus } from "./paperDocumentAvailability";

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
  // Set only to distinguish different official files with identical catalogue labels.
  id?: string;
  // Specimens and practice papers may carry a publication year, not an exam sitting.
  kind?: "past" | "specimen" | "sample" | "practice";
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
  // A released section or performance task is not a full written exam.
  qualificationLevel?: "as-level" | "a-level";
  assessmentType?: "free-response" | "coursework";
  questionPaperLabel?: string;
  markSchemeLabel?: string;
  questionPaper?: string;
  // A verified publisher link; use a new browser tab, not an embedded copy.
  questionPaperOutboundOnly?: boolean;
  // Retains browser progress when a verified code correction changes the display metadata.
  savedProgressKey?: string;
  markScheme?: string;
  examinerReport?: string;
  // Use only for exact document/edition availability backed by a publisher source.
  documentAvailability?: Partial<Record<PaperDocument, VerifiedDocumentStatus>>;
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
  modificationLabel?: string;
  // The official cover was checked against a conflicting catalogue label.
  metadataCorrection?: boolean;
  // Papers on a withdrawn/legacy specification are shown in their own section
  // lower down the page.
  legacy?: boolean;
  // Which old specification a legacy paper belongs to (a LegacySpec id).
  legacySpec?: string;
};

// How an older specification relates to the current course:
//   direct  the specification the current one replaced
//   split   one of several specifications the current one replaced (e.g. AQA
//           GCSE Geography 8035 replaced both Geography A 9030 and Geography B 9035)
//   older   an earlier generation, before the direct predecessor
//   close   not a predecessor, but covers much of the same content
export type LegacyRelation = "direct" | "split" | "older" | "close";
// `codes` is a pattern for the unit codes of the specification's papers, used to
// place legacy papers that were listed without a legacySpec.
export type LegacySpec = { id: string; name: string; code?: string; relation: LegacyRelation; years?: string; note?: string; codes?: string };

// A unit code without its specification prefix or paper suffix: "4405/BL1FP" -> "BL1F".
export function legacyUnitCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^\d{4}(?=[A-Z])/, "").replace(/([FH])P$/, "$1");
}

// Gives each legacy paper listed without a specification the first one whose
// unit codes match it. Papers already placed, and archives with no
// specifications, are returned as they are.
export function placeLegacyPapers(archive: SubjectPastPapers): SubjectPastPapers {
  const specs = (archive.legacySpecs ?? []).filter(spec => spec.codes);
  if (!specs.length || !archive.papers.some(paper => paper.legacy && !paper.legacySpec)) return archive;
  const patterns = specs.map(spec => ({ id: spec.id, pattern: new RegExp(spec.codes!) }));
  return {
    ...archive,
    papers: archive.papers.map(paper => {
      if (!paper.legacy || paper.legacySpec || !paper.code) return paper;
      const unit = legacyUnitCode(paper.code);
      const whole = paper.code.toUpperCase().replace(/[^A-Z0-9]/g, "");
      const match = patterns.find(({ pattern }) => pattern.test(unit) || pattern.test(whole));
      return match ? { ...paper, legacySpec: match.id } : paper;
    }),
  };
}

export type LegacyEra = { id: string; label: string; matches: (paper: PastPaper) => boolean };

// Groups legacy papers into eras, newest first: one per span of years named by
// the archive's old specifications, or a single era spanning the papers' years.
export function legacyErasFor(specs: LegacySpec[], papers: PastPaper[]): LegacyEra[] {
  if (!papers.length) return [];
  const range = (list: PastPaper[]) => {
    const years = list.filter(p => p.kind !== "specimen").map(p => p.year);
    const from = Math.min(...(years.length ? years : list.map(p => p.year))), to = Math.max(...(years.length ? years : list.map(p => p.year)));
    return from === to ? String(from) : `${from}–${to}`;
  };
  const spans = new Map<string, Set<string>>();
  for (const spec of specs) {
    if (!spec.years || !papers.some(p => p.legacySpec === spec.id)) continue;
    const span = spec.years.replace(/-/g, "–");
    spans.set(span, (spans.get(span) ?? new Set()).add(spec.id));
  }
  const placed = new Set([...spans.values()].flatMap(ids => [...ids]));
  const loose = papers.filter(p => !p.legacySpec || !placed.has(p.legacySpec));
  if (spans.size < 2) return [{ id: "legacy", label: `Legacy · ${range(papers)}`, matches: () => true }];
  const eras: LegacyEra[] = [...spans.entries()]
    .sort(([a], [b]) => Number(b.slice(-4)) - Number(a.slice(-4)) || Number(b.slice(0, 4)) - Number(a.slice(0, 4)))
    .map(([span, ids]) => ({ id: span, label: `Legacy · ${span}`, matches: (p: PastPaper) => Boolean(p.legacySpec && ids.has(p.legacySpec)) }));
  if (loose.length) eras.push({ id: "other", label: `Legacy · other (${range(loose)})`, matches: p => !p.legacySpec || !placed.has(p.legacySpec) });
  return eras;
}

export const legacyRelationText: Record<LegacyRelation, string> = {
  direct: "The specification this course replaced",
  split: "One of the specifications this course replaced",
  older: "An earlier version of this course",
  close: "A related course that covers much of the same content",
};

export type SubjectPastPapers = {
  // If set, a filter appears letting learners switch between spec variants —
  // e.g. ["Linear", "Modular"] (Edexcel) or ["9–1", "A*–G"] (Cambridge).
  variants?: string[];
  papers: PastPaper[];
  // Optional source and qualification notes for a verified archive.
  source?: { label: string; url: string };
  legacySource?: { label: string; url: string };
  // Older specifications whose papers are listed under Legacy, newest first.
  legacySpecs?: LegacySpec[];
  archiveNote?: string;
  // Shown when some files are served from ElevateU's hosted copies.
  hostedCopyNote?: string;
  // Publisher-issued bundles and combined specimen booklets, not individual exam records.
  collections?: PaperResource[];
  // Explicitly checked byte-identical aliases kept out of the learner view.
  duplicateQuestionPaperUrls?: string[];
};

// A stable per-paper key (used for score/completion tracking in the browser).
// Must uniquely identify each card so scores don't bleed across papers — in
// particular a modified paper shares its code + session with the standard
// version, so the key also folds in the title, variant and modified flag.
export function pastPaperKey(paper: PastPaper): string {
  if (paper.savedProgressKey) return paper.savedProgressKey;
  return [
    paper.year,
    paper.session,
    paper.group,
    paper.title,
    paper.code ?? "",
    paper.variant ?? "",
    paper.modified ? "modified" : "",
    ...(paper.modificationLabel ? [paper.modificationLabel] : []),
    ...(paper.id ? [paper.id] : []),
  ].join("|");
}
