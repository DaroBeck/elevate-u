import sourceRows from "./addons/pearson-modular-mathematics-legacy.json";
import { pastPaperKey, type PastPaper, type SubjectPastPapers } from "../pastPapers";

const unitNames = {
  "6663": [
    "C1",
    "Core Mathematics 1",
    "as",
    "math"
  ],
  "6664": [
    "C2",
    "Core Mathematics 2",
    "as",
    "math"
  ],
  "6665": [
    "C3",
    "Core Mathematics 3",
    "a",
    "math"
  ],
  "6666": [
    "C4",
    "Core Mathematics 4",
    "a",
    "math"
  ],
  "6667": [
    "FP1",
    "Further Pure Mathematics 1",
    "as",
    "further"
  ],
  "6668": [
    "FP2",
    "Further Pure Mathematics 2",
    "a",
    "further"
  ],
  "6669": [
    "FP3",
    "Further Pure Mathematics 3",
    "a",
    "further"
  ],
  "6671": [
    "P1",
    "Pure Mathematics 1",
    "as",
    "math"
  ],
  "6672": [
    "P2",
    "Pure Mathematics 2",
    "as",
    "math"
  ],
  "6673": [
    "P3",
    "Pure Mathematics 3",
    "a",
    "math"
  ],
  "6674": [
    "FP1",
    "Further Pure Mathematics 1",
    "as",
    "further"
  ],
  "6675": [
    "FP2",
    "Further Pure Mathematics 2",
    "a",
    "further"
  ],
  "6676": [
    "FP3",
    "Further Pure Mathematics 3",
    "a",
    "further"
  ],
  "6677": [
    "M1",
    "Mechanics 1",
    "as",
    "shared"
  ],
  "6678": [
    "M2",
    "Mechanics 2",
    "a",
    "shared"
  ],
  "6679": [
    "M3",
    "Mechanics 3",
    "a",
    "further"
  ],
  "6680": [
    "M4",
    "Mechanics 4",
    "a",
    "further"
  ],
  "6681": [
    "M5",
    "Mechanics 5",
    "a",
    "further"
  ],
  "6683": [
    "S1",
    "Statistics 1",
    "as",
    "shared"
  ],
  "6684": [
    "S2",
    "Statistics 2",
    "a",
    "shared"
  ],
  "6685": [
    "S3",
    "Statistics 3",
    "a",
    "further"
  ],
  "6686": [
    "S4",
    "Statistics 4",
    "a",
    "further"
  ],
  "6687": [
    "S5",
    "Statistics 5",
    "a",
    "further"
  ],
  "6688": [
    "S6",
    "Statistics 6",
    "a",
    "further"
  ],
  "6689": [
    "D1",
    "Decision Mathematics 1",
    "as",
    "shared"
  ],
  "6690": [
    "D2",
    "Decision Mathematics 2",
    "a",
    "shared"
  ],
  "6691": [
    "S3",
    "Statistics 3",
    "a",
    "further"
  ]
} as const;
type VerifiedRow = readonly [
  year: number, month: "January" | "June", unit: keyof typeof unitNames, part: "01" | "01R",
  questionPaper: string, markScheme: string | null, examinerReport: string | null,
  durationMinutes: number | null, maxMarks: number | null,
];

const origin = "https://qualifications.pearson.com/content/dam/pdf/";
function urlFromToken(token: string): string {
  return token.startsWith("~")
    ? origin + "A%20Level/Mathematics/2013/Exam%20materials/" + token.slice(1)
    : origin + "A-Level/Mathematics/2013/Exam-materials/" + token;
}
const source = {
  label: "Pearson Edexcel legacy Mathematics papers",
  url: "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html?Qualification-Family=A-Level&Qualification-Subject=Mathematics+%282008%29&Specification-Code=Pearson-UK%3ASpecification-Code%2F9371&Status=Pearson-UK%3AStatus%2FLive",
};

export function isPearsonModularMathArchive(key: string): boolean {
  return /^(as-level|a-level)\/(mathematics|further-mathematics)\/edexcel$/.test(key);
}

const byFullCourse = new Map<string, PastPaper[]>();
for (const [year, month, unit, part, questionPaper, markScheme, examinerReport, durationMinutes, maxMarks] of sourceRows as unknown as readonly VerifiedRow[]) {
  const [group, label, level, family] = unitNames[unit];
  const row: PastPaper = {
    year,
    session: `${month} ${year}`,
    group,
    title: `${group} · ${label}${part === "01R" ? " (regional)" : ""}${[6674,6675,6676].includes(Number(unit)) ? " (older unit)" : ""}`,
    code: `${unit}/${part}`,
    legacy: true,
    qualificationLevel: level === "as" ? "as-level" : "a-level",
    questionPaper: urlFromToken(questionPaper),
    ...(markScheme ? { markScheme: urlFromToken(markScheme) } : {}),
    ...(examinerReport ? { examinerReport: urlFromToken(examinerReport) } : {}),
    ...(durationMinutes ? { durationMinutes } : {}),
    ...(maxMarks ? { maxMarks } : {}),
  };
  const families = family === "shared" ? ["mathematics","further-mathematics"]
    : [family === "math" ? "mathematics" : "further-mathematics"];
  for (const subject of families) {
    const key = `a-level/${subject}/edexcel`;
    const rows = byFullCourse.get(key) ?? [];
    rows.push(row);
    byFullCourse.set(key, rows);
  }
}

function identity(paper: PastPaper): string | undefined {
  if (!paper.legacy || paper.modified || (paper.kind && paper.kind !== "past") || !paper.code) return;
  const match = /^(66\d{2})(?:[\s/-]?0?1([Rr]?))?$/.exec(paper.code.trim());
  if (!match) return;
  return `${paper.session.trim().toLowerCase()}|${match[1]}|${match[2] ? "R" : ""}`;
}

// Keeps score/completion keys stable even when replacing a previously linked mirror.
function withPublisherLink(previous: PastPaper, verified: PastPaper): PastPaper {
  return {
    ...previous,
    savedProgressKey: pastPaperKey(previous),
    group: verified.group,
    title: verified.title,
    qualificationLevel: verified.qualificationLevel,
    questionPaper: verified.questionPaper,
    questionPaperLabel: undefined,
    questionPaperOutboundOnly: undefined,
    markScheme: verified.markScheme ?? previous.markScheme,
    examinerReport: verified.examinerReport ?? previous.examinerReport,
    durationMinutes: verified.durationMinutes ?? previous.durationMinutes,
    maxMarks: verified.maxMarks ?? previous.maxMarks,
  };
}

export function addPearsonModularMaths(
  key: string,
  archive: SubjectPastPapers | undefined,
  fullFallback?: SubjectPastPapers,
): SubjectPastPapers | undefined {
  if (!isPearsonModularMathArchive(key)) return archive;
  const as = key.startsWith("as-level/");
  const full = key.replace(/^as-level\//, "a-level/");
  const candidates = byFullCourse.get(full)?.filter(row => !as || row.qualificationLevel === "as-level");
  if (!candidates?.length) return archive;
  const updated = [...(archive?.papers ?? [])];
  const assigned = new Map<string, number[]>();
  const historicFull = new Map<string, PastPaper>();
  for (const [i,row] of updated.entries()) {
    const id = identity(row);
    if (id) assigned.set(id, [...(assigned.get(id) ?? []),i]);
  }
  if (as && fullFallback) for (const row of fullFallback.papers) {
    const id = identity(row);
    if (id && !historicFull.has(id)) historicFull.set(id,row);
  }
  for (const row of candidates) {
    const id = identity(row);
    if (!id) continue;
    const matching = assigned.get(id) ?? [];
    if (matching.length > 1) continue; // Avoid silently replacing ambiguous variants.
    if (matching.length === 1) {
      const i = matching[0];
      updated[i] = withPublisherLink(updated[i], row);
    } else if (!updated.some(paper => paper.questionPaper === row.questionPaper)) {
      const previous = historicFull.get(id);
      updated.push(previous ? withPublisherLink(previous, row) : row);
    }
  }
  return { ...archive, papers: updated, legacySource: archive?.legacySource ?? source };
}
