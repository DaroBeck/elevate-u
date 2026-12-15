import { groupBankQuestionRefs, type BankQuestionRef } from "./questionBankIndex";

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

/** A spec topic a paper can be built from: its leaf codes are what questions are tagged with. */
export type PaperTopic = { key: string; number: string; title: string; module: string; moduleTitle: string; codes: string[] };

export function onTopics(rows: BankQuestionRef[], topics: PaperTopic[]) {
  const codes = new Set(topics.flatMap(t => t.codes));
  return rows.filter(q => q.codes.some(c => codes.has(c)));
}

/** The topics a component examines: its spec modules, else the topics its questions are tagged with. */
export function componentTopics(rows: BankQuestionRef[], code: string, topics: PaperTopic[]) {
  const modules = MODULES[code];
  if (modules) return topics.filter(t => modules.includes(t.module));
  return topics.filter(t => rows.filter(q => q.paperCode === code && q.codes.some(c => t.codes.includes(c))).length >= 3);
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

/** A component's marks and time, from its real papers (the most common total). */
export function paperComponents(rows: BankQuestionRef[]) {
  const totals = new Map<string, Map<string, number>>();
  const labels = new Map<string, string>();
  for (const q of rows) {
    const bySitting = totals.get(q.paperCode) ?? new Map<string, number>();
    bySitting.set(q.sitting, (bySitting.get(q.sitting) ?? 0) + q.marks);
    totals.set(q.paperCode, bySitting);
    labels.set(q.paperCode, q.paperLabel ?? q.paperCode);
  }
  return [...totals].map(([code, bySitting]) => {
    const counts = new Map<number, number>();
    for (const m of bySitting.values()) counts.set(m, (counts.get(m) ?? 0) + 1);
    const marks = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
    return { code, label: labels.get(code)!, marks, minutes: MINUTES[code] ?? Math.round(marks * MINUTES_PER_MARK) };
  }).sort((a, b) => Number(a.label.startsWith("AS")) - Number(b.label.startsWith("AS")) || a.label.localeCompare(b.label, "en", { numeric: true }));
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

/** Units to fill `target` marks: greedily from a shuffled list, then the smallest that still fit. */
function fill(units: BankQuestionRef[][], target: number, seed: number) {
  const picked: BankQuestionRef[][] = [];
  let total = 0;
  const rest: BankQuestionRef[][] = [];
  for (const unit of shuffled(units, seed)) {
    const m = marksOf(unit);
    if (total + m <= target) { picked.push(unit); total += m; } else rest.push(unit);
    if (total === target) break;
  }
  for (const unit of rest.sort((a, b) => marksOf(a) - marksOf(b))) {
    if (total >= target) break;
    if (total + marksOf(unit) <= target) { picked.push(unit); total += marksOf(unit); }
  }
  return picked;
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
  const mcqPool = pool.filter(isMcq);
  const writtenPool = pool.filter(q => !isMcq(q));
  const mcqTarget = questions === "mcq" ? targetMarks : questions === "written" ? 0 : Math.min(mcqMarks, marksOf(mcqPool));
  const mcq = fill(mcqPool.map(q => [q]), mcqTarget, seed);
  const writtenUnits = groupBankQuestionRefs(writtenPool, whole);
  const written = questions === "mcq" ? [] : fill(writtenUnits, targetMarks - marksOf(mcq.flat()), seed + 1);
  // Whole questions can leave a gap: top it up with single parts.
  const short = targetMarks - marksOf([...mcq, ...written].flat());
  const used = new Set([...mcq, ...written].flat().map(q => q.id));
  const extra = short > 0 && questions !== "mcq" && whole
    ? fill(writtenPool.filter(q => !used.has(q.id)).map(q => [q]), short, seed + 2) : [];
  return ordered([...mcq, ...written, ...extra]);
}

/** The multiple-choice marks on a component's real papers (the most common). */
export function mcqMarksFor(rows: BankQuestionRef[], code: string) {
  const bySitting = new Map<string, number>();
  for (const q of rows) if (q.paperCode === code && isMcq(q)) bySitting.set(q.sitting, (bySitting.get(q.sitting) ?? 0) + q.marks);
  const counts = new Map<number, number>();
  for (const m of bySitting.values()) counts.set(m, (counts.get(m) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? 0;
}

/** Questions to fill a time: about one mark per 1.35 minutes, single parts. */
export function byTime(pool: BankQuestionRef[], minutes: number, questions: PaperQuestions, seed: number) {
  return byMarks(pool, Math.max(1, Math.floor(minutes / MINUTES_PER_MARK)), questions, seed);
}

/** Single parts to a number of marks, about 15% of them multiple choice when both are wanted. */
export function byMarks(pool: BankQuestionRef[], marks: number, questions: PaperQuestions, seed: number) {
  const share = questions === "both" ? Math.round(marks * 0.15) : 0;
  return newMix(pool, marks, questions, seed, share, false);
}

/** Set numbers of each kind of question. */
export function byType(pool: BankQuestionRef[], counts: PaperTypeCounts, seed: number) {
  const picked: BankQuestionRef[][] = [];
  (Object.keys(counts) as (keyof PaperTypeCounts)[]).forEach((kind, k) => {
    const of = pool.filter(q => typeOf(q) === kind);
    picked.push(...shuffled(of, seed + k).slice(0, counts[kind]).map(q => [q]));
  });
  return ordered(picked);
}

export function countTypes(pool: BankQuestionRef[]) {
  const out = { ...emptyTypeCounts };
  for (const q of pool) out[typeOf(q)]++;
  return out;
}

/** The real paper: every part of one sitting of one component, in order. */
export function realPaper(rows: BankQuestionRef[], code: string, sitting: string) {
  return rows.filter(q => q.paperCode === code && q.sitting === sitting).sort(byPaperOrder);
}
