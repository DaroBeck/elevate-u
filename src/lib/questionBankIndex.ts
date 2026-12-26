import type { BankDifficulty, BankObjectiveKey } from "./questionBankMarks";
import type { BankOutline, BankTopic } from "./questionBank";
import { bankLeafIds, markBands } from "./questionBank";

// A crop of a past paper: [file key, width, height] in pixels.
export type BankImage = [string, number, number];
export type BankQuestionImages = { base: string; stem: BankImage[]; question: BankImage[]; scheme: BankImage[] };

export type BankQuestionRef = {
  id: string;
  paperId: string;
  paperCode: string;
  year: number;
  sitting: string;
  tier?: string;
  qualLevel?: "as-level" | "a-level";
  paperLabel?: string;
  paperTitle?: string;
  boardName?: string;
  subjectName?: string;
  indexingStage?: "verified-reference";
  // A legacy specification's question: the specification's id, and the era the bank lists it under
  // (an id of the past-paper archive's legacy eras); a current-specification question has neither.
  legacySpec?: string;
  era?: string;
  /** Verified source-paper metadata, independent of question response format. */
  qualificationFormat?: string;
  componentDurationMinutes?: number;
  componentMaxMarks?: number;
  ref: string;
  marks: number;
  difficulty?: BankDifficulty;
  objective?: BankObjectiveKey;
  title: string;
  preview: string;
  examinerPdf?: string;
  // The examiners' report's comments on this part: the paper's comments file
  // (public, fetched when opened) and the headings in it that are about this part.
  examinerComments?: { file: string; keys: string[] };
  format: string;
  // The question's crop already shows the paper's printed answer lines (else the PDF rules its own).
  answerLines?: boolean;
  skills: string[];
  codes: string[];
  /** One-based source PDF page, or 0 if not verified. */
  questionPage: number;
  contextPage: number;
  schemePage: number;
  questionPdf: string;
  schemePdf: string;
  images?: BankQuestionImages;
  /** Heuristic edge-ink signals from crop rendering, for admin visual review. */
  cropQuality?: string[];
  // A listening question's recording (MFL), played on the card.
  audio?: string;
  // The same question printed on the other tier's paper in the same sitting.
  twin?: { id: string; ref: string; tier: string; questionPdf?: string };
  // Answer boxes printed in the question crop (tick boxes, option boxes): which crop, then its edges as a share of the crop.
  boxes?: BankAnswerBox[];
};

export type BankAnswerBox = { image: string; left: number; top: number; width: number; height: number };

export const bankQuestionTypes = [
  { id: "multiple-choice", label: "Multiple choice" },
  { id: "1-2", label: "1–2 marks", min: 1, max: 2 },
  { id: "3-5", label: "3–5 marks", min: 3, max: 5 },
  { id: "6-9", label: "6–9 marks", min: 6, max: 9 },
  { id: "10+", label: "10+ marks", min: 10, max: Infinity },
] as const;

export function bankQuestionType(q: Pick<BankQuestionRef, "format" | "marks">) {
  if (q.format === "multiple-choice") return "multiple-choice";
  return bankQuestionTypes.find(t => "min" in t && q.marks >= t.min && q.marks <= t.max)?.id ?? "10+";
}

/** A question's styles for the style filters: its skills, plus "extended" for a long written answer. */
export function bankQuestionStyles(q: Pick<BankQuestionRef, "skills" | "format">): readonly string[] {
  return q.format === "extended-response" ? [...q.skills, "extended"] : q.skills;
}

export function questionPdfPage(url: string, page: number) {
  const original = url.split("#")[0];
  return Number.isSafeInteger(page) && page > 0 ? `${original}#page=${page}` : original;
}

export const indexedMarkBands = [{ id: "1", label: "1 mark", min: 1, max: 1 }, ...markBands] as const;

export type BankQuestionFilter = {
  topicIds: ReadonlySet<string>;
  tier: string;
  paper: string;
  sitting: string;
  era: string;
  examLevel?: string;
  formats: readonly string[];
  skills: readonly string[];
  skillMode: string;
  bands: readonly string[];
  difficulties?: readonly string[];
  search: string;
  sort: string;
  // Each skill can be required ("only") or left out ("exclude").
  skillRules?: Readonly<Record<string, "only" | "exclude">>;
  questionTypes?: readonly string[];
  schoolYear?: string;
  yearOf?: (q: BankQuestionRef) => string | undefined;
  ignoreTopics?: boolean;
  // With both tiers shown, list a question printed on both papers once (its Higher copy).
  hideRepeats?: boolean;
};

/** Search words; a "quoted phrase" stays together. */
export function searchTerms(search: string) {
  return [...search.toLowerCase().matchAll(/"([^"]+)"|(\S+)/g)].map(m => (m[1] ?? m[2]).trim()).filter(Boolean);
}

/** The same selected-leaf → topic-code relationship for questions and statistics. */
export function bankTopicCodeIndex(outline: BankOutline | undefined) {
  const result = new Map<string,{title:string; leaves:Set<string>}>();
  function inspect(topic: BankTopic) {
    if (topic.displayNumber) {
      const entry = result.get(topic.displayNumber) ?? {title:topic.title,leaves:new Set<string>()};
      entry.title=topic.title;
      for (const id of bankLeafIds(topic)) entry.leaves.add(id);
      result.set(topic.displayNumber,entry);
    }
    topic.children?.forEach(inspect);
  }
  outline?.groups.forEach(group => group.topics.forEach(inspect));
  return result;
}

/** The specification era a question is listed under: "current", or a legacy era's id. */
export function bankQuestionEra(q: Pick<BankQuestionRef, "era" | "legacySpec">) {
  return q.era ?? (q.legacySpec ? "legacy" : "current");
}

// Reuse the expensive numeric collation object instead of constructing one for
// every question-number comparison (several thousand per large bank render).
const questionRefCompare = new Intl.Collator("en", { numeric: true }).compare;

export function filterBankQuestionRefs(rows: BankQuestionRef[], outline: BankOutline | undefined, filters: BankQuestionFilter, options: { sort?: boolean } = {}) {
  const words = searchTerms(filters.search);
  const matchTopics = !filters.ignoreTopics && filters.topicIds.size > 0;
  const index = matchTopics || words.length ? bankTopicCodeIndex(outline) : new Map<string, { title: string; leaves: Set<string> }>();
  const codes = matchTopics ? new Set([...index].filter(([,entry])=>[...entry.leaves].some(id=>filters.topicIds.has(id))).map(([code])=>code)) : undefined;
  const skillRules = Object.entries(filters.skillRules ?? {});
  const bands = filters.bands.length ? indexedMarkBands.filter(band => filters.bands.includes(band.id)) : [];
  const matching = rows.filter(q => {
    // One specification at a time: the current one unless a legacy era is chosen.
    if (bankQuestionEra(q) !== (filters.era || "current")) return false;
    if (filters.examLevel && filters.examLevel !== "all" && q.qualLevel !== filters.examLevel) return false;
    if (filters.tier !== "all" && q.tier !== filters.tier) return false;
    if (filters.paper !== "all" && q.paperId !== filters.paper) return false;
    if (filters.sitting !== "all" && q.sitting !== filters.sitting) return false;
    if (codes && !q.codes.some(code => codes.has(code))) return false;
    if (filters.schoolYear && filters.schoolYear !== "all" && filters.yearOf && filters.yearOf(q) !== filters.schoolYear) return false;
    if (filters.questionTypes?.length && !filters.questionTypes.includes(bankQuestionType(q))) return false;
    for (const [skill, rule] of skillRules) {
      const has = bankQuestionStyles(q).includes(skill);
      if (rule === "only" && !has) return false;
      if (rule === "exclude" && has) return false;
    }
    if (filters.bands.length && !bands.some(band => q.marks >= band.min && q.marks <= band.max)) return false;
    if (filters.formats.length && !filters.formats.includes(q.format)) return false;
    if (filters.difficulties?.length && (!q.difficulty || !filters.difficulties.includes(q.difficulty))) return false;
    if (filters.skills.length) {
      const matchingSkills = filters.skills.some(skill => q.skills.includes(skill));
      if (filters.skillMode === "exclude" ? matchingSkills : !matchingSkills) return false;
    }
    if (!words.length) return true;
    const haystack = [q.title,q.paperTitle,q.ref,`Q${q.ref}`,q.paperCode,q.paperLabel,q.sitting,q.tier,...q.codes.map(code => index.get(code)?.title),...q.skills].join(" ").toLowerCase();
    return words.every(word => haystack.includes(word));
  });
  const visibleHigher = filters.tier === "all" && filters.hideRepeats
    ? new Set(matching.filter(q => q.tier === "higher").map(q => q.id))
    : undefined;
  const visible = visibleHigher ? matching.filter(q => q.tier !== "foundation" || !q.twin || !visibleHigher.has(q.twin.id)) : matching;
  if (options.sort === false) return visible;
  return visible.sort((a,b) => {
    const year = filters.sort === "oldest" ? a.year-b.year : b.year-a.year;
    const marks = filters.sort === "marks-low" ? a.marks-b.marks : filters.sort === "marks-high" ? b.marks-a.marks : 0;
    return marks || year || a.paperCode.localeCompare(b.paperCode) || questionRefCompare(a.ref,b.ref);
  });
}

export function groupBankQuestionRefs(rows: BankQuestionRef[], whole: boolean): BankQuestionRef[][] {
  if (!whole) return rows.map(q => [q]);
  const groups = new Map<string,BankQuestionRef[]>();
  for (const q of rows) {
    const key = `${q.sitting}:${q.paperCode}:${q.ref.split(/[.(]/)[0]}`;
    groups.set(key,[...(groups.get(key) ?? []),q]);
  }
  return [...groups.values()].map(group => group.sort((a,b) => questionRefCompare(a.ref,b.ref)));
}

export type BankResultTag = { code: string; title: string; number?: string; parent: string; ids: string[] };

export function getBankResultTags(outline: BankOutline | undefined, labels: ReturnType<typeof import("./questionBank").getBankPickerLabels>) {
  const result = new Map<string, BankResultTag>();
  for (const group of outline?.groups ?? []) {
    function visit(topic: BankTopic, parent: string) {
      const label = labels.topics.get(topic.id);
      const title = label?.title ?? topic.title;
      if (topic.displayNumber) result.set(topic.displayNumber, {
        code: topic.displayNumber, title, number: label?.number, parent, ids: bankLeafIds(topic),
      });
      topic.children?.forEach(child => visit(child, title));
    }
    group.topics.forEach(topic => visit(topic, labels.sections.get(group.id)?.title ?? group.title));
  }
  return result;
}
