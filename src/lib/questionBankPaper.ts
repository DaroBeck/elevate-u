import { bankQuestionEra, type BankQuestionRef } from "./questionBankIndex";
import { archiveFamily } from "./paperPractice";
import type { PastPaper } from "./pastPapers";

// Building a practice paper from question-bank parts: a real paper, a new mix
// of real questions to an exam's total, a mix to fit a time, or set numbers of
// each kind of question. Choices are seeded so "New mix" can be repeated.

export type PaperQuestions = "both" | "written" | "mcq";
export type PaperTypeCounts = { mcq: number; one: number; short: number; medium: number; long: number };
export const emptyTypeCounts: PaperTypeCounts = { mcq: 0, one: 0, short: 0, medium: 0, long: 0 };

// Exam time per component. OCR Biology A: A level Papers 1 and 2 are 2 h 15 min,
// Paper 3 and both AS papers 1 h 30 min. Edexcel Chemistry: A level Papers 1 and 2
// are 1 h 45 min, Paper 3 2 h 30 min, both AS papers 1 h 30 min. MEI Maths: A level
// papers 2 h, AS papers 1 h 30 min; the bank holds only Paper 3's 60 pure marks (of 75),
// so its time is scaled to match.
const MINUTES: Record<string, number> = {
  "H420/01": 135, "H420/02": 135, "H420/03": 90, "H020/01": 90, "H020/02": 90,
  "9CH0/01": 105, "9CH0/02": 105, "9CH0/03": 150, "8CH0/01": 90, "8CH0/02": 90,
  "H640/01": 120, "H640/02": 120, "H640/03": 96, "H630/01": 90, "H630/02": 90,
  "Y420/01": 160, "Y421/01": 135, "Y422/01": 135, "Y431/01": 75, "Y432/01": 75, "Y433/01": 75,
  "Y434/01": 75, "Y435/01": 75, "Y436/01": 105, "Y410/01": 75, "Y411/01": 75, "Y412/01": 75,
  "Y413/01": 75, "Y414/01": 75, "Y415/01": 75, "Y416/01": 75,
};
export const MINUTES_PER_MARK = 1.35;
// Spec modules each component examines (OCR Biology A): Paper 1 modules 1, 2, 3 and 5;
// Paper 2 modules 1, 2, 4 and 6; Paper 3 all of them; the AS papers modules 1 to 4.
const MODULES: Record<string, string[]> = {
  "H420/01": ["1", "2", "3", "5"], "H420/02": ["1", "2", "4", "6"], "H420/03": ["1", "2", "3", "4", "5", "6"],
  "H020/01": ["1", "2", "3", "4"], "H020/02": ["1", "2", "3", "4"],
  // Edexcel Chemistry topics: Paper 1 inorganic and physical, Paper 2 organic and physical, Paper 3 all.
  "9CH0/01": ["1", "2", "3", "4", "5", "8", "10", "11", "12", "13", "14", "15"],
  "9CH0/02": ["2", "3", "5", "6", "7", "9", "16", "17", "18", "19"],
  "9CH0/03": Array.from({ length: 19 }, (_, i) => String(i + 1)),
  "8CH0/01": ["1", "2", "3", "4", "5"], "8CH0/02": ["2", "5", "6", "7", "8", "9", "10"],
  // MEI Maths: 1 pure, 2 mechanics, 3 statistics.
  "H640/01": ["1", "2"], "H640/02": ["1", "3"], "H640/03": ["1"], "H630/01": ["1", "2"], "H630/02": ["1", "3"],
  // MEI Further Maths: each component is its own group (withdrawn Y415 and Y416 included).
  ...Object.fromEntries(["Y420", "Y421", "Y422", "Y431", "Y432", "Y433", "Y434", "Y435", "Y436",
    "Y410", "Y411", "Y412", "Y413", "Y414", "Y415", "Y416"].map(c => [`${c}/01`, [c]])),
};

/** Structural filters are explicit, not inferred from topic codes or response style. */
export type PaperScope = {
  subjectPath: string; era: string; tier: string; examLevel: string; paperId: string; sitting: string;
  qualificationFormat?: string; schoolYear?: string; yearOf?: (question: BankQuestionRef) => string | undefined;
};
const documentIdentity = (url: string) => url.split("#")[0];
const normalCode = (code?: string) => (code ?? "").trim().replace(/\s+/g, "").toUpperCase();
const normalSitting = (sitting?: string) => (sitting ?? "").trim().toLowerCase().replace(/\s+/g, " ");

/** Match archive documents by code, sitting and edition. Attach numbers only
 * when the exact candidates agree; never use modified or unrelated papers. */
export function enrichBankPaperMetadata(rows: BankQuestionRef[], papers: PastPaper[], subjectPath: string) {
  const byKey = new Map<string, PastPaper[]>();
  const key = (code: string | undefined, sitting: string) => JSON.stringify([normalCode(code), normalSitting(sitting)]);
  for (const paper of papers) {
    if (!paper.code || paper.modified || !paper.questionPaper || paper.assessmentType) continue;
    const k = key(paper.code, paper.session);
    byKey.set(k, [...(byKey.get(k) ?? []), paper]);
  }
  const metadata = new Map<string, Partial<BankQuestionRef>>();
  const questionKey = (q: BankQuestionRef) => JSON.stringify([key(q.paperCode, q.sitting), q.qualLevel, q.legacySpec, q.questionPdf]);
  for (const question of rows) {
    const k = questionKey(question);
    if (metadata.has(k)) continue;
    const matching = (byKey.get(key(question.paperCode, question.sitting)) ?? []).filter(p =>
      p.year === question.year && Boolean(p.legacy || p.legacySpec) === Boolean(question.legacySpec) &&
      (!p.qualificationLevel || !question.qualLevel || p.qualificationLevel === question.qualLevel) &&
      (!question.legacySpec || p.legacySpec === question.legacySpec));
    const exact = matching.filter(p => documentIdentity(p.questionPaper!) === documentIdentity(question.questionPdf));
    const candidates = exact.length ? exact : matching;
    const componentDurationMinutes = uniformNumber(candidates.map(p => p.durationMinutes));
    const componentMaxMarks = uniformNumber(candidates.map(p => p.maxMarks));
    const path = subjectPath.replace(/^\//, "");
    const familyKind = /^igcse\/[^/]+\/(edexcel|cambridge)$/.exec(path)?.[1];
    const families = familyKind ? [...new Set(candidates.map(paper => familyKind === "edexcel" && !/^4[A-Z0-9]{2,}/.test(normalCode(paper.code)) && !/^(linear|modular)$/i.test(paper.variant ?? "") ? "other" : archiveFamily(paper, familyKind as "edexcel" | "cambridge")))] : [];
    const qualificationFormat = families.length === 1 && families[0] !== "other" ? families[0] : undefined;
    metadata.set(k, {
      ...(componentDurationMinutes ? { componentDurationMinutes } : {}),
      ...(componentMaxMarks ? { componentMaxMarks } : {}),
      ...(qualificationFormat ? { qualificationFormat } : {}),
    });
  }
  return rows.map(question => ({ ...question, ...metadata.get(questionKey(question)) }));
}

/** Question format is response style, not the qualification format. */
export function qualificationFormatOf(question: BankQuestionRef, subjectPath = "") {
  if (question.qualificationFormat) return question.qualificationFormat;
  // Pearson IGCSE code convention already used by the official archive.
  // No guessing Cambridge grades or assigning unidentified codes to linear.
  if (/^\/?igcse\/[^/]+\/edexcel$/.test(subjectPath) || (!subjectPath && /^igcse-.*-edexcel-\d{4}-/.test(question.id))) {
    const code = normalCode(question.paperCode);
    if (/^4[WX][A-Z0-9]{2,}/.test(code)) return "modular";
    if (/^4[A-Z0-9]{2,}/.test(code)) return "linear";
  }
  return undefined;
}

export function scopePaperRows(rows: BankQuestionRef[], scope?: PaperScope) {
  if (!scope) return rows;
  return rows.filter(q =>
    bankQuestionEra(q) === scope.era &&
    (scope.tier === "all" || q.tier === scope.tier) &&
    (scope.examLevel === "all" || q.qualLevel === scope.examLevel) &&
    (scope.paperId === "all" || q.paperId === scope.paperId) &&
    (scope.sitting === "all" || q.sitting === scope.sitting) &&
    (!scope.qualificationFormat || qualificationFormatOf(q, scope.subjectPath) === scope.qualificationFormat) &&
    (!scope.schoolYear || scope.schoolYear === "all" || scope.yearOf?.(q) === scope.schoolYear));
}

export function paperScopeKey(q: BankQuestionRef, subjectPath = "") {
  return JSON.stringify([bankQuestionEra(q), q.legacySpec ?? "", q.qualLevel ?? "", q.tier ?? "", qualificationFormatOf(q, subjectPath) ?? ""]);
}

const friendly = (value: string) => ({
  "as-level": "AS Level", "a-level": "A Level", higher: "Higher", foundation: "Foundation",
  linear: "Linear", modular: "Modular", "a-star-g": "A*–G", "9-1": "9–1",
} as Record<string, string>)[value] ?? value;
export function paperScopes(rows: BankQuestionRef[], subjectPath = "") {
  const groups = new Map<string, { key: string; label: string; parts: number }>();
  for (const q of rows) {
    const key = paperScopeKey(q, subjectPath);
    const era = bankQuestionEra(q);
    const label = [friendly(q.qualLevel ?? ""), friendly(q.tier ?? ""), friendly(qualificationFormatOf(q, subjectPath) ?? ""),
      era === "current" ? "Current specification" : "Legacy: " + (q.legacySpec ?? era)].filter(Boolean).join(" · ");
    const group = groups.get(key) ?? { key, label, parts: 0 };
    group.parts++;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/** A spec topic a paper can be built from: its leaf codes are what questions are tagged with. */
export type PaperTopic = { key: string; number: string; title: string; module: string; moduleTitle: string; codes: string[] };

/** With whole questions requested, a topic selects an entire eligible source
 * group. No sibling is drawn from outside the already scoped rows. */
export function onTopics(rows: BankQuestionRef[], topics: PaperTopic[], whole = false) {
  const codes = new Set(topics.flatMap(t => t.codes));
  const matches = (q: BankQuestionRef) => q.codes.some(c => codes.has(c));
  return whole ? groupPaperParts(rows, true).filter(group => group.some(matches)).flat() : rows.filter(matches);
}

/** The topics a component examines: its spec modules, else the topics its questions are tagged with. */
export function componentTopics(rows: BankQuestionRef[], code: string, topics: PaperTopic[]) {
  const modules = MODULES[code];
  if (modules) return topics.filter(t => modules.includes(t.module));
  return topics.filter(t => rows.some(q => q.paperCode === code && q.codes.some(c => t.codes.includes(c))));
}

/** "2 h 15 min", "45 min". */
export function duration(minutes: number) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}

/** "Topic 2.1", "Topics 2.1, 2.3 and 6.1", or a count when there are many. */
export function topicsPhrase(numbers: string[], max = 6) {
  const sorted = [...new Set(numbers)].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  if (!sorted.length) return "";
  if (sorted.length === 1) return `Topic ${sorted[0]}`;
  if (sorted.length > max) return `${sorted.length} topics (${sorted.slice(0, 3).join(", ")}…)`;
  return `Topics ${sorted.slice(0, -1).join(", ")} and ${sorted.at(-1)}`;
}

/** "Questions from the 2019 to 2024 papers". */
export function yearsPhrase(rows: BankQuestionRef[]) {
  const years = rows.map(q => q.year).filter(Boolean);
  if (!years.length) return "";
  const a = Math.min(...years), z = Math.max(...years);
  return a === z ? `Questions from the ${a} papers` : `Questions from the ${a} to ${z} papers`;
}

/** The topics a set of questions comes from. */
export function topicsOf(rows: BankQuestionRef[], topics: PaperTopic[]) {
  return topics.filter(t => rows.some(q => q.codes.some(c => t.codes.includes(c))));
}

export const isMcq = (q: BankQuestionRef) => q.format === "multiple-choice";

export function typeOf(q: BankQuestionRef): keyof PaperTypeCounts {
  if (isMcq(q)) return "mcq";
  return q.marks <= 1 ? "one" : q.marks === 2 ? "short" : q.marks === 3 ? "medium" : "long";
}

export const marksOf = (rows: BankQuestionRef[]) => rows.reduce((t, q) => t + q.marks, 0);

const modeNumber = (values: number[]) => {
  const counts = new Map<number, number>();
  for (const n of values) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0];
};
const uniformNumber = (values: (number | undefined)[]) => {
  const distinct = [...new Set(values.filter((v): v is number => Number.isInteger(v) && Number(v) > 0))];
  return distinct.length === 1 ? distinct[0] : undefined;
};
const sourcePaperKey = (q: BankQuestionRef) => JSON.stringify([paperScopeKey(q), q.paperCode, q.sitting, documentIdentity(q.questionPdf)]);
/** Keep selected parts on their original paper, never merge a similarly numbered question from another paper. */
export function groupPaperParts(rows: BankQuestionRef[], whole: boolean) {
  if (!whole) return rows.map(q => [q]);
  const groups = new Map<string, BankQuestionRef[]>();
  for (const q of rows) {
    const key = JSON.stringify([sourcePaperKey(q), q.ref.split(/[.(]/)[0]]);
    const group = groups.get(key) ?? [];
    group.push(q);
    groups.set(key, group);
  }
  return [...groups.values()].map(group => group.sort((a, b) => a.ref.localeCompare(b.ref, "en", { numeric: true })));
}

/** Whole-paper generation may not relax a structural filter to recover a
 * sibling part. If the wider accessible source index contains excluded parts
 * of the same question, omit that incomplete group instead. */
export function completeEligiblePaperGroups(eligible: BankQuestionRef[], source: BankQuestionRef[]) {
  const ids = new Set(eligible.map(q => q.id));
  const incomplete = new Set<string>();
  for (const group of groupPaperParts(source, true)) {
    if (group.some(q => ids.has(q.id)) && !group.every(q => ids.has(q.id))) {
      for (const q of group) incomplete.add(q.id);
    }
  }
  return eligible.filter(q => !incomplete.has(q.id));
}

export function hasPartialSourceQuestions(selected: BankQuestionRef[], source: BankQuestionRef[]) {
  return completeEligiblePaperGroups(selected, source).length < selected.length;
}

/** Keep whole groups at a PDF's size limit, rather than slicing the final question. */
export function limitPaperParts(rows: BankQuestionRef[], limit: number, whole: boolean) {
  const picked: BankQuestionRef[] = [];
  for (const group of groupPaperParts(rows, whole)) {
    if (picked.length + group.length > limit) break;
    picked.push(...group);
  }
  return picked;
}

/** Published component figures when available; otherwise an explicitly labelled index estimate.
 * Only call with a single selected qualification/specification scope. */
export function paperComponents(rows: BankQuestionRef[]) {
  if (paperScopes(rows).length > 1) return [];
  const components = new Map<string, BankQuestionRef[]>();
  for (const q of rows) {
    const group = components.get(q.paperCode) ?? [];
    group.push(q);
    components.set(q.paperCode, group);
  }
  return [...components].map(([code, parts]) => {
    const totals = new Map<string, number>();
    for (const q of parts) {
      const key = sourcePaperKey(q);
      totals.set(key, (totals.get(key) ?? 0) + q.marks);
    }
    const indexedMarks = modeNumber([...totals.values()]) ?? 0;
    const officialMarks = uniformNumber(parts.map(q => q.componentMaxMarks));
    const marks = officialMarks ?? indexedMarks;
    const exactMinutes = uniformNumber(parts.map(q => q.componentDurationMinutes));
    const hasConflictingMinutes = new Set(parts.map(q => q.componentDurationMinutes).filter(Boolean)).size > 1;
    const publishedMinutes = exactMinutes ?? (!hasConflictingMinutes && bankQuestionEra(parts[0]) === "current" && code !== "H640/03" ? MINUTES[code] : undefined);
    // H640/03 is indexed pure-only. Its known scaled 96 minutes is not an official full duration.
    const minutes = publishedMinutes ?? (code === "H640/03" && !hasConflictingMinutes ? MINUTES[code] : Math.max(1, Math.round(marks * MINUTES_PER_MARK)));
    return { code, label: parts[0].paperLabel ?? code, marks, indexedMarks, minutes, marksSource: officialMarks ? "official" as const : "indexed" as const,
      minutesSource: publishedMinutes ? "official" as const : "estimated" as const };
  }).sort((a, b) => Number(a.label.startsWith("AS")) - Number(b.label.startsWith("AS")) || a.label.localeCompare(b.label, "en", { numeric: true }) || a.code.localeCompare(b.code));
}

export const minutesForMarks = (marks: number, perMark = MINUTES_PER_MARK) => Math.max(1, Math.round(marks * perMark));

function random(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 2 ** 32; };
}

function shuffled<T>(items: T[], seed: number) {
  const next = random(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Largest feasible total without splitting groups; deterministic for seeded shuffle. */
function fill(units: BankQuestionRef[][], target: number, seed: number) {
  target = Math.max(0, Math.floor(target));
  const shuffledUnits = shuffled(units, seed);
  const previous = new Int32Array(target + 1).fill(-1);
  const chosenIndex = new Int32Array(target + 1).fill(-1);
  previous[0] = 0;
  for (let i = 0; i < shuffledUnits.length && previous[target] < 0; i++) {
    const marks = marksOf(shuffledUnits[i]);
    if (marks <= 0 || marks > target) continue;
    for (let total = target; total >= marks; total--) {
      if (previous[total] < 0 && previous[total - marks] >= 0) {
        previous[total] = total - marks;
        chosenIndex[total] = i;
      }
    }
  }
  let best = target;
  while (best > 0 && previous[best] < 0) best--;
  const selected: BankQuestionRef[][] = [];
  while (best > 0) {
    selected.push(shuffledUnits[chosenIndex[best]]);
    best = previous[best];
  }
  return selected.reverse();
}

const byPaperOrder = (a: BankQuestionRef, b: BankQuestionRef) =>
  b.year - a.year || a.sitting.localeCompare(b.sitting) || a.paperCode.localeCompare(b.paperCode) || a.ref.localeCompare(b.ref, "en", { numeric: true });

/** Multiple choice first, as on the real papers; each question's parts kept together, in order. */
function ordered(units: BankQuestionRef[][]) {
  const mcq = units.filter(u => u.every(isMcq));
  const written = units.filter(u => !u.every(isMcq));
  return [...mcq, ...written].flatMap(u => [...u].sort(byPaperOrder));
}

/**
 * A new paper of real questions to `targetMarks`: multiple choice worth what it
 * is worth on the real paper (when both are wanted), then whole written questions.
 */
export function newMix(pool: BankQuestionRef[], targetMarks: number, questions: PaperQuestions, seed: number, mcqMarks = 0, whole = true) {
  if (paperScopes(pool).length > 1) return [];
  const units = groupPaperParts(pool, whole);
  const mcqUnits = units.filter(u => u.every(isMcq));
  const writtenUnits = units.filter(u => u.every(q => !isMcq(q)));
  const mixedUnits = units.filter(u => u.some(isMcq) && u.some(q => !isMcq(q)));
  const mcqTarget = questions === "mcq" ? targetMarks : questions === "written" ? 0 : Math.min(mcqMarks, marksOf(mcqUnits.flat()));
  const mcq = fill(mcqUnits, mcqTarget, seed);
  const written = questions === "mcq" ? [] : fill(questions === "written" ? writtenUnits : [...writtenUnits, ...mixedUnits], targetMarks - marksOf(mcq.flat()), seed + 1);
  // Never top up with single parts if the user selected whole questions.
  return ordered([...mcq, ...written]);
}

/** The multiple-choice marks on a component's real papers (the most common). */
export function mcqMarksFor(rows: BankQuestionRef[], code: string) {
  const bySitting = new Map<string, number>();
  for (const q of rows) if (q.paperCode === code && isMcq(q)) bySitting.set(sourcePaperKey(q), (bySitting.get(sourcePaperKey(q)) ?? 0) + q.marks);
  const counts = new Map<number, number>();
  for (const m of bySitting.values()) counts.set(m, (counts.get(m) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? 0;
}

/** Questions to fill a time: about one mark per 1.35 minutes, single parts. */
export function byTime(pool: BankQuestionRef[], minutes: number, questions: PaperQuestions, seed: number, whole = false) {
  return byMarks(pool, Math.max(1, Math.floor(minutes / MINUTES_PER_MARK)), questions, seed, whole);
}

/** Single parts to a number of marks, about 15% of them multiple choice when both are wanted. */
export function byMarks(pool: BankQuestionRef[], marks: number, questions: PaperQuestions, seed: number, whole = false) {
  const share = questions === "both" ? Math.round(marks * 0.15) : 0;
  return newMix(pool, marks, questions, seed, share, whole);
}

/** Set numbers of each kind of question. */
const unitType = (unit: BankQuestionRef[]): keyof PaperTypeCounts => typeOf({ ...unit[0], marks: marksOf(unit), format: unit.every(isMcq) ? "multiple-choice" : "structured" });
export function byType(pool: BankQuestionRef[], counts: PaperTypeCounts, seed: number, whole = false) {
  if (paperScopes(pool).length > 1) return [];
  const picked: BankQuestionRef[][] = [];
  (Object.keys(counts) as (keyof PaperTypeCounts)[]).forEach((kind, k) => {
    const of = groupPaperParts(pool, whole).filter(unit => unitType(unit) === kind);
    picked.push(...shuffled(of, seed + k).slice(0, counts[kind]));
  });
  return ordered(picked);
}

export function countTypes(pool: BankQuestionRef[], whole = false) {
  const out = { ...emptyTypeCounts };
  for (const unit of groupPaperParts(pool, whole)) out[unitType(unit)]++;
  return out;
}

/** The real paper: every part of one sitting of one component, in order. */
export function realPaper(rows: BankQuestionRef[], code: string, sitting: string) {
  return rows.filter(q => q.paperCode === code && q.sitting === sitting).sort(byPaperOrder);
}
