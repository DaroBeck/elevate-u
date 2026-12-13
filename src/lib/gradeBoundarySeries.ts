import ocrGcse from "./gradeBoundaries/ocr-gcse.json";

type GradeBoundarySitting = {
  sitting: string;
  marks: readonly (number | null)[];
  tier?: "Foundation" | "Higher";
  maxMark?: number;
  source: string;
} | {
  sitting: string;
  unavailable: string;
};

type GradeBoundarySeries = {
  title: string;
  code: string;
  maxMark: number;
  grades: readonly string[];
  sittings: readonly GradeBoundarySitting[];
  summaryPdf: string;
  scope?: "qualification" | "unit";
  notes?: readonly string[];
};

const ocr = (name: string) => `https://www.ocr.org.uk/Images/${name}.pdf`;
const fsmq: GradeBoundarySeries = {
  title: "OCR FSMQ Additional Mathematics",
  code: "6993/01",
  maxMark: 100,
  grades: ["A", "B", "C", "D", "E", "U"],
  sittings: [
    { sitting: "June 2026", marks: [81, 74, 67, 60, 54, 0], source: ocr("760862-core-maths-extended-project-and-fsmq-grade-boundaries-june-2026") },
    { sitting: "June 2025", marks: [67, 60, 53, 47, 41, 0], source: ocr("739510-core-maths-extended-project-and-fsmq-grade-boundaries-june-2025") },
    { sitting: "June 2024", marks: [76, 68, 60, 53, 46, 0], source: ocr("714688-core-maths-extended-project-and-fsmq-grade-boundaries-june-2024") },
    { sitting: "June 2023", marks: [75, 67, 59, 52, 45, 0], source: ocr("690903-core-maths-extended-project-and-fsmq-grade-boundaries-june-2023") },
    { sitting: "June 2022", marks: [74, 65, 56, 47, 39, 0], source: ocr("658476-core-maths-fsmq-and-extended-project-grade-boundaries-june-2022") },
    { sitting: "June 2021", unavailable: "No exam sat; no grade boundaries published." },
    { sitting: "June 2020", unavailable: "No exam sat; no grade boundaries published." },
    { sitting: "June 2019", marks: [71, 63, 55, 48, 41, 0], source: ocr("552361-level-3-certificate-fsmq-extended-project-grade-boundaries-june-2019") },
  ],
  summaryPdf: "/grade-boundaries/ocr-fsmq/additional-maths-2019-2026.pdf",
};

const seriesByRoute: Readonly<Record<string, GradeBoundarySeries>> = {
  "level-3/additional-maths/ocr": fsmq,
  ...Object.fromEntries(ocrGcse.map((entry): [string, GradeBoundarySeries] => [entry.route, { ...entry.series, scope: "qualification", sittings: entry.series.sittings.map(row => ({ ...row, tier: "tier" in row && (row.tier === "Foundation" || row.tier === "Higher") ? row.tier : undefined })) }])),
};

export function getGradeBoundarySeries(level: string, subject: string, board: string): GradeBoundarySeries | undefined {
  return seriesByRoute[`${level}/${subject}/${board}`];
}
