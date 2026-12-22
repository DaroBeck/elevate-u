import type { BankAnswerBox, BankImage, BankQuestionRef } from "./questionBankIndex";
import type { BankDifficulty } from "./questionBankMarks";
import biologySchemePages from "./questionBankData/biology-scheme-pages.json";
import biologyTopicRepairs from "./questionBankData/biology-topic-repairs.json";
import mirrorBase from "./paperArchives/mirror/base.json";
import aqaGcseMaths from "./questionBankData/aqa-gcse-maths.json";
import aqaGcseBiology from "./questionBankData/aqa-gcse-biology.json";
import aqaGcseGeography from "./questionBankData/aqa-gcse-geography.json";
import aqaGcseHistory from "./questionBankData/aqa-gcse-history.json";
import aqaGcseEnglishLanguage from "./questionBankData/aqa-gcse-english-language.json";
import aqaGcseEnglishLiterature from "./questionBankData/aqa-gcse-english-literature.json";
import aqaGcseFrench from "./questionBankData/aqa-gcse-french.json";
import aqaGcseChemistry from "./questionBankData/aqa-gcse-chemistry.json";
import aqaGcsePhysics from "./questionBankData/aqa-gcse-physics.json";
import edexcelChemistry from "./questionBankData/edexcel-chemistry.json";
import edexcelGcseBiology from "./questionBankData/edexcel-gcse-biology.json";
import ocrGcseBiologyA from "./questionBankData/ocr-gcse-biology-a.json";
import ocrGcseBiologyB from "./questionBankData/ocr-gcse-biology-b.json";
import wjecGcseBiology from "./questionBankData/wjec-gcse-biology.json";
import edexcelGcseChemistry from "./questionBankData/edexcel-gcse-chemistry.json";
import ocrGcseChemistryA from "./questionBankData/ocr-gcse-chemistry-a.json";
import ocrGcseChemistryB from "./questionBankData/ocr-gcse-chemistry-b.json";
import wjecGcseChemistry from "./questionBankData/wjec-gcse-chemistry.json";
import edexcelMaths from "./questionBankData/edexcel-maths.json";
import aqaALevelBiology from "./questionBankData/aqa-a-level-biology.json";
import edexcelALevelBiologyA from "./questionBankData/edexcel-a-level-biology-a.json";
import edexcelALevelBiologyB from "./questionBankData/edexcel-a-level-biology-b.json";
import ocrALevelBiologyB from "./questionBankData/ocr-a-level-biology-b.json";
import wjecALevelBiology from "./questionBankData/wjec-a-level-biology.json";
import eduqasALevelBiology from "./questionBankData/eduqas-a-level-biology.json";
import edexcelIalBiology from "./questionBankData/edexcel-ial-biology.json";
import cambridgeALevelBiology from "./questionBankData/cambridge-a-level-biology.json";
import ocrBiologyA from "./questionBankData/ocr-biology-a.json";
import ocrMeiFurtherMaths from "./questionBankData/ocr-mei-further-maths.json";
import ocrMeiMaths from "./questionBankData/ocr-mei-maths.json";

// Past-paper questions split into parts, with crops of the question and its
// mark-scheme rows (scripts/question-bank). Topic tags, difficulty and skills
// are ElevateU's own classification, not the exam board's.
// lg: the legacy specification a paper was set for (its id in the past-paper archive); none for the current one.
type Paper = { code: string; sitting: string; year: number; label: string; title: string; qp: string; ms: string; er?: string; erc?: string; tier?: string; lg?: string };
type Part = {
  p: number; ref: string; m: number; f: string; d: string; c: string[]; t: string;
  q: BankImage[]; st?: BankImage[]; ms?: BankImage[]; s?: string[]; a?: string; e?: string[]; ln?: 1; au?: string;
  // Answer boxes found in the question crops: crop index, then left, top, right and bottom in pixels.
  bx?: [number, number, number, number, number][];
};
type IndexedRoute = { prefix: string; papers: Paper[]; parts: Part[] };

const indexed: Record<string, IndexedRoute> = {
  ...(ocrBiologyA as unknown as Record<string, IndexedRoute>),
  ...(aqaALevelBiology as unknown as Record<string, IndexedRoute>),
  ...(edexcelALevelBiologyA as unknown as Record<string, IndexedRoute>),
  ...(edexcelALevelBiologyB as unknown as Record<string, IndexedRoute>),
  ...(ocrALevelBiologyB as unknown as Record<string, IndexedRoute>),
  ...(wjecALevelBiology as unknown as Record<string, IndexedRoute>),
  ...(eduqasALevelBiology as unknown as Record<string, IndexedRoute>),
  ...(edexcelIalBiology as unknown as Record<string, IndexedRoute>),
  ...(cambridgeALevelBiology as unknown as Record<string, IndexedRoute>),
  ...(edexcelChemistry as unknown as Record<string, IndexedRoute>),
  ...(edexcelGcseBiology as unknown as Record<string, IndexedRoute>),
  ...(ocrGcseBiologyA as unknown as Record<string, IndexedRoute>),
  ...(ocrGcseBiologyB as unknown as Record<string, IndexedRoute>),
  ...(wjecGcseBiology as unknown as Record<string, IndexedRoute>),
  ...(edexcelGcseChemistry as unknown as Record<string, IndexedRoute>),
  ...(ocrGcseChemistryA as unknown as Record<string, IndexedRoute>),
  ...(ocrGcseChemistryB as unknown as Record<string, IndexedRoute>),
  ...(wjecGcseChemistry as unknown as Record<string, IndexedRoute>),
  ...(edexcelMaths as unknown as Record<string, IndexedRoute>),
  ...(ocrMeiMaths as unknown as Record<string, IndexedRoute>),
  ...(ocrMeiFurtherMaths as unknown as Record<string, IndexedRoute>),
  ...(aqaGcseMaths as unknown as Record<string, IndexedRoute>),
  ...(aqaGcseBiology as unknown as Record<string, IndexedRoute>),
  ...(aqaGcseChemistry as unknown as Record<string, IndexedRoute>),
  ...(aqaGcsePhysics as unknown as Record<string, IndexedRoute>),
  ...(aqaGcseGeography as unknown as Record<string, IndexedRoute>),
  ...(aqaGcseHistory as unknown as Record<string, IndexedRoute>),
  ...(aqaGcseEnglishLanguage as unknown as Record<string, IndexedRoute>),
  ...(aqaGcseEnglishLiterature as unknown as Record<string, IndexedRoute>),
  ...(aqaGcseFrench as unknown as Record<string, IndexedRoute>),
};
const base = (mirrorBase as { base: string }).base.replace(/\/+$/, "");
// Keyed by subject and board slug.
const boards: Record<string, { board: string; subject: string }> = {
  "biology/ocr-a": { board: "OCR", subject: "Biology A" },
  "biology/ocr-b": { board: "OCR", subject: "Biology B" },
  "biology/wjec": { board: "WJEC", subject: "Biology" },
  "chemistry/edexcel": { board: "Pearson Edexcel", subject: "Chemistry" },
  "chemistry/ocr-a": { board: "OCR", subject: "Chemistry A" },
  "chemistry/ocr-b": { board: "OCR", subject: "Chemistry B" },
  "chemistry/wjec": { board: "WJEC", subject: "Chemistry" },
  "biology/edexcel": { board: "Pearson Edexcel", subject: "Biology" },
  "mathematics/edexcel": { board: "Pearson Edexcel", subject: "Mathematics" },
  "mathematics/ocr-b": { board: "OCR", subject: "Mathematics B (MEI)" },
  "further-mathematics/ocr-b": { board: "OCR", subject: "Further Mathematics B (MEI)" },
  "mathematics/aqa": { board: "AQA", subject: "Mathematics" },
  "biology/aqa": { board: "AQA", subject: "Biology" },
  "biology/edexcel-a": { board: "Pearson Edexcel", subject: "Biology A (Salters-Nuffield)" },
  "biology/edexcel-b": { board: "Pearson Edexcel", subject: "Biology B" },
  "biology/eduqas": { board: "Eduqas", subject: "Biology" },
  "biology/edexcel-ial": { board: "Pearson Edexcel International", subject: "Biology" },
  "biology/cambridge": { board: "Cambridge International", subject: "Biology" },
  "chemistry/aqa": { board: "AQA", subject: "Chemistry" },
  "physics/aqa": { board: "AQA", subject: "Physics" },
  "geography/aqa": { board: "AQA", subject: "Geography" },
  "history/aqa": { board: "AQA", subject: "History" },
  "english-language/aqa": { board: "AQA", subject: "English Language" },
  "english-literature/aqa": { board: "AQA", subject: "English Literature" },
  "french/aqa": { board: "AQA", subject: "French" },
};
type TopicRepair = { code: string; sitting: string; ref: string; prompt: string; topics: string[] };
// Exact reviewed prompt identities: retain source classifications and existing
// independently verified tags even when a later source index fills empty tags.
const topicRepairs: Record<string, TopicRepair[]> = biologyTopicRepairs;
function reviewedTopicCodes(route: string, paper: Paper, part: Part): string[] {
  const reviewed = topicRepairs[route]?.find(repair => repair.code === paper.code &&
    repair.sitting === paper.sitting && repair.ref === part.ref && repair.prompt === part.t)?.topics;
  return reviewed ? [...new Set([...part.c,...reviewed])] : part.c;
}
type SchemeRepair = { code: string; sitting: string; ref: string; prompt: string; url: string; page: number };
const schemeRepairs: Record<string, SchemeRepair[]> = biologySchemePages;
function reviewedSchemePage(route: string, paper: Paper, part: Part): number {
  if (part.ms?.length) return 1;
  return schemeRepairs[route]?.find(repair => repair.code === paper.code &&
    repair.sitting === paper.sitting && repair.ref === part.ref && repair.prompt === part.t &&
    repair.url === paper.ms)?.page ?? 1;
}
const safe = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Every course with an indexed bank, as "level/subject/board". */
export const indexedQuestionRoutes = () => Object.keys(indexed);

export function hasIndexedQuestions(level: string, subject: string, board: string) {
  return Boolean(indexed[`${level}/${subject}/${board}`]);
}

const normalisePrompt = (text: string) => text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const contextual = /\b(?:figure|fig|diagram|graph|chart|table|map|image|picture|photograph|drawing|axis|axes|grid|step|column|equation|shown|above|below|opposite|passage|extract|source|insert|data|results|your answer to|this(?: investigation| experiment| reaction| student| apparatus))\b/i;

function tierTwinKey(paper: Paper, part: Part) {
  const text = normalisePrompt(part.t);
  // Crops do not carry reliable visual descriptions. Only hide a repeat when
  // the self-contained text has strong matching evidence. Leave short prompts,
  // figures, sizeable/multi-page context and printed options visible on both tiers.
  if (text.length < 40 || contextual.test(text) || part.q.length !== 1 ||
      (part.st?.length && (part.st.length !== 1 || part.st[0][2] > 55)) || part.au || part.a || part.bx?.length || part.ms?.length !== 1) return;
  const [, width, height] = part.q[0];
  if (height > 280) return;
  const [, schemeWidth, schemeHeight] = part.ms[0];
  return JSON.stringify([paper.year, paper.sitting, paper.label, text, part.m, part.f, part.st?.[0].slice(1) ?? [], width, height, schemeWidth, schemeHeight]);
}

/** Match only an unambiguous, strong pairing between tiers of the same paper and sitting. */
export function findTierTwins(papers: Paper[], parts: Part[]) {
  const groups = new Map<string, { foundation: number[]; higher: number[] }>();
  parts.forEach((part, i) => {
    const paper = papers[part.p];
    if (!paper || (paper.tier !== "foundation" && paper.tier !== "higher")) return;
    const key = tierTwinKey(paper, part);
    if (!key) return;
    const group = groups.get(key) ?? { foundation: [], higher: [] };
    group[paper.tier].push(i);
    groups.set(key, group);
  });
  const pairs: [number, number][] = [];
  for (const { foundation, higher } of groups.values()) {
    if (foundation.length === 1 && higher.length === 1) pairs.push([foundation[0], higher[0]]);
  }
  return pairs;
}

export function getIndexedQuestionRefs(level: string, subject: string, board: string): BankQuestionRef[] {
  const route = `${level}/${subject}/${board}`;
  const data = indexed[route];
  if (!data) return [];
  const qualLevel = level === "a-level" || level === "as-level" ? level : undefined;
  const names = boards[`${subject}/${board}`];
  const ids = data.parts.map(part => {
    const paper = data.papers[part.p];
    return [safe(route), paper.year, safe(paper.sitting), safe(paper.code), safe(part.ref)].join("-");
  });
  const twins = new Map<number, number>();
  for (const [a, b] of findTierTwins(data.papers, data.parts)) { twins.set(a, b); twins.set(b, a); }
  return data.parts.map((part, index) => {
    const paper = data.papers[part.p];
    // "B/A": the answer, then letters the mark scheme also allows
    const [main, ...also] = part.a?.split("/") ?? [];
    const toNumbers = (s: string) => s.split("").map(letter => "ABCD".indexOf(letter) + 1).filter(n => n > 0);
    const letters = main === undefined ? undefined : toNumbers(main);
    const alsoAccepted = toNumbers(also.join(""));
    return {
      id: ids[index],
      paperId: `:${paper.label}`, paperCode: paper.code, year: paper.year, sitting: paper.sitting,
      qualLevel, paperLabel: paper.label, paperTitle: paper.title, ...(paper.tier ? { tier: paper.tier } : {}),
      ...(paper.lg ? { legacySpec: paper.lg } : {}),
      boardName: names?.board, subjectName: names?.subject,
      ref: part.ref, marks: part.m, difficulty: part.d as BankDifficulty,
      objective: letters?.length === part.m
        ? { optionCount: 4, answers: letters, letters: true, ...(alsoAccepted.length ? { alsoAccepted } : {}) } : undefined,
      title: part.t || `Question ${part.ref}`, preview: part.t,
      examinerPdf: paper.er, format: part.f, ...(part.ln ? { answerLines: true } : {}),
      skills: part.s ?? [], codes: reviewedTopicCodes(route, paper, part),
      ...(paper.erc ? { examinerComments: { file: `/question-bank/examiner/${paper.erc}`, keys: part.e ?? [] } } : {}),
      questionPage: 1, contextPage: 1, schemePage: reviewedSchemePage(route, paper, part), questionPdf: paper.qp, schemePdf: paper.ms,
      images: { base: `${base}/${data.prefix}/`, stem: part.st ?? [], question: part.q, scheme: part.ms ?? [] },
      ...(part.au ? { audio: `${base}/${data.prefix}/audio/${part.au}` } : {}),
      ...(twins.has(index) ? (() => {
        const other = data.parts[twins.get(index)!];
        return { twin: { id: ids[twins.get(index)!], ref: other.ref, tier: data.papers[other.p].tier ?? "", questionPdf: data.papers[other.p].qp } };
      })() : {}),
      ...(part.bx?.length ? { boxes: part.bx.flatMap(([n, x0, y0, x1, y1]): BankAnswerBox[] => {
        const image = part.q[n];
        return image ? [{ image: image[0], left: x0 / image[1], top: y0 / image[2], width: (x1 - x0) / image[1], height: (y1 - y0) / image[2] }] : [];
      }) } : {}),
    };
  });
}

/** A lightweight server catalogue count; don't generate images, answer keys or tier twins for a tile. */
export function indexedQuestionPartCount(level: string, subject: string, board: string): number {
  const data = indexed[`${level}/${subject}/${board}`];
  if (!data) return 0;
  return new Set(data.parts.flatMap(part => {
    const paper = data.papers[part.p];
    return paper?.qp && part.ref ? [JSON.stringify([paper.year,paper.sitting,paper.code,part.ref])] : [];
  })).size;
}
