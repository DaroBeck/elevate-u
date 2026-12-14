import type { BankDifficulty, BankObjectiveKey } from "./questionBankMarks";
import type { BankOutline, BankTopic } from "./questionBank";
import { bankLeafIds, markBands } from "./questionBank";

export type BankQuestionRef = {
  id: string;
  paperId: string;
  paperCode: string;
  year: number;
  sitting: string;
  tier?: string;
  qualLevel?: "as-level" | "a-level";
  paperLabel?: string;
  boardName?: string;
  subjectName?: string;
  indexingStage?: "verified-reference";
  ref: string;
  marks: number;
  difficulty?: BankDifficulty;
  objective?: BankObjectiveKey;
  title: string;
  preview: string;
  examinerPdf?: string;
  format: string;
  skills: string[];
  codes: string[];
  questionPage: number;
  contextPage: number;
  schemePage: number;
  questionPdf: string;
  schemePdf: string;
};

export function questionPdfPage(url: string, page: number) {
  return `${url.split("#")[0]}#page=${page}`;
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
};

export function filterBankQuestionRefs(rows: BankQuestionRef[], outline: BankOutline | undefined, filters: BankQuestionFilter) {
  const codes = new Set<string>();
  const topicTitles = new Map<string,string>();
  function inspect(topic: BankTopic) {
    if (topic.displayNumber) {
      topicTitles.set(topic.displayNumber, topic.title);
      if (bankLeafIds(topic).some(id => filters.topicIds.has(id))) codes.add(topic.displayNumber);
    }
    topic.children?.forEach(inspect);
  }
  outline?.groups.forEach(group => group.topics.forEach(inspect));
  const words = filters.search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return rows.filter(q => {
    if (filters.era === "legacy") return false;
    if (filters.examLevel && filters.examLevel !== "all" && q.qualLevel !== filters.examLevel) return false;
    if (filters.tier !== "all" && q.tier !== filters.tier) return false;
    if (filters.paper !== "all" && q.paperId !== filters.paper) return false;
    if (filters.sitting !== "all" && q.sitting !== filters.sitting) return false;
    if (filters.topicIds.size && !q.codes.some(code => codes.has(code))) return false;
    if (filters.bands.length && !indexedMarkBands.some(band =>
      filters.bands.includes(band.id) && q.marks >= band.min && q.marks <= band.max)) return false;
    if (filters.formats.length && !filters.formats.includes(q.format)) return false;
    if (filters.difficulties?.length && (!q.difficulty || !filters.difficulties.includes(q.difficulty))) return false;
    const matchingSkills = filters.skills.some(skill => q.skills.includes(skill));
    if (filters.skills.length && (filters.skillMode === "exclude" ? matchingSkills : !matchingSkills)) return false;
    const haystack = [q.title,q.ref,`Q${q.ref}`,q.paperCode,q.paperLabel,q.sitting,q.tier,...q.codes.map(code => topicTitles.get(code)),...q.skills].join(" ").toLowerCase();
    return words.every(word => haystack.includes(word));
  }).sort((a,b) => {
    const year = filters.sort === "oldest" ? a.year-b.year : b.year-a.year;
    const marks = filters.sort === "marks-low" ? a.marks-b.marks : filters.sort === "marks-high" ? b.marks-a.marks : 0;
    return marks || year || a.paperCode.localeCompare(b.paperCode) || a.ref.localeCompare(b.ref,"en",{numeric:true});
  });
}

export function groupBankQuestionRefs(rows: BankQuestionRef[], whole: boolean): BankQuestionRef[][] {
  if (!whole) return rows.map(q => [q]);
  const groups = new Map<string,BankQuestionRef[]>();
  for (const q of rows) {
    const key = `${q.sitting}:${q.paperCode}:${q.ref.split(".")[0]}`;
    groups.set(key,[...(groups.get(key) ?? []),q]);
  }
  return [...groups.values()].map(group => group.sort((a,b) => a.ref.localeCompare(b.ref,"en",{numeric:true})));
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
