import ualV from "./gradeBoundaries/ual-qualification.json";
import pearsonV from "./gradeBoundaries/pearson-level23.json";
import ncfeV from "./gradeBoundaries/ncfe-v-certs.json";
import oxfordEpq from "./gradeBoundaries/oxfordaqa-epq.json";
import ocrVocational from "./gradeBoundaries/ocr-vocational.json";
import cceaAsA from "./gradeBoundaries/ccea-asa.json";
import wjecL23 from "./gradeBoundaries/wjec-level23.json";
import oxfordAsA from "./gradeBoundaries/oxfordaqa-asa.json";
import eduqasAsA from "./gradeBoundaries/eduqas-asa.json";
import pearsonAs from "./gradeBoundaries/pearson-as-level.json";
import pearsonA from "./gradeBoundaries/pearson-a-level.json";
import pearsonIal from "./gradeBoundaries/pearson-ial.json";
import wjecAsA from "./gradeBoundaries/wjec-asa.json";
import ocrAs from "./gradeBoundaries/ocr-as-level.json";
import ocrA from "./gradeBoundaries/ocr-a-level.json";
import cambridgeOLevel from "./gradeBoundaries/cambridge-o-level.json";
import cambridgeIgcse from "./gradeBoundaries/cambridge-igcse.json";
import pearsonIgcse from "./gradeBoundaries/pearson-igcse.json";
import cambridgeAsA from "./gradeBoundaries/cambridge-asa.json";
import domesticL23 from "./gradeBoundaries/domestic-level2-3.json";
import aqaAs from "./gradeBoundaries/aqa-as-level.json";
import aqaA from "./gradeBoundaries/aqa-a-level.json";
import oxfordIgcse from "./gradeBoundaries/oxfordaqa-igcse.json";
import pearson from "./gradeBoundaries/pearson-gcse.json";
import aqa from "./gradeBoundaries/aqa-gcse.json";
import ocrOptions from "./gradeBoundaries/ocr-gcse-options.json";
import ccea from "./gradeBoundaries/ccea-gcse.json";
import eduqas from "./gradeBoundaries/eduqas-gcse.json";
import wjec from "./gradeBoundaries/wjec-gcse.json";
import ocrGcse from "./gradeBoundaries/ocr-gcse.json";

import type { GradeBoundaryScale, GradeBoundarySitting, GradeBoundarySeries, GradeBoundaryTier } from "./gradeBoundaryModel";
export { groupGradeBoundarySittings } from "./gradeBoundaryModel";
export type { GradeBoundarySeries } from "./gradeBoundaryModel";

const ocr = (name: string) => `https://www.ocr.org.uk/Images/${name}.pdf`;
const fsmq: GradeBoundarySeries = {
  title: "OCR FSMQ Additional Mathematics",
  code: "6993/01",
  boardName: "OCR",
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

type DataSitting = Omit<Extract<GradeBoundarySitting, { marks: unknown }>, "scale" | "tier"> & { scale?: string; tier?: string };
type DataSeries = Omit<GradeBoundarySeries, "scale" | "scope" | "sittings"> & { scale?: string; scope?: string; sittings: readonly (DataSitting | { sitting: string; unavailable: string })[] };

const tiers = new Set<string>(["Foundation", "Intermediate", "Higher"]);
const scales = new Set<string>(["raw", "ums", "scaled", "points"]);
function asTier(value?: string): GradeBoundaryTier | undefined {
  return value && tiers.has(value) ? value as GradeBoundaryTier : undefined;
}
function asScale(value?: string): GradeBoundaryScale | undefined {
  return value && scales.has(value) ? value as GradeBoundaryScale : undefined;
}
function toBoundarySeries(series: DataSeries): GradeBoundarySeries {
  return {
    ...series,
    scope: "qualification",
    scale: asScale(series.scale),
    sittings: series.sittings.map(row => "marks" in row ? { ...row, tier: asTier(row.tier), scale: asScale(row.scale) } : row),
  };
}

const seriesByRoute: Readonly<Record<string, GradeBoundarySeries>> = {
  "level-3/additional-maths/ocr": fsmq,
  ...Object.fromEntries(ocrGcse.map(entry => [entry.route, toBoundarySeries({ ...entry.series, boardName: "OCR" })])),
  ...Object.fromEntries([...aqa, ...ocrOptions, ...ccea, ...eduqas, ...wjec, ...pearson, ...oxfordIgcse, ...domesticL23, ...aqaAs, ...aqaA, ...cambridgeAsA, ...pearsonIgcse, ...cambridgeIgcse, ...cambridgeOLevel, ...wjecAsA, ...ocrAs, ...ocrA, ...eduqasAsA, ...pearsonAs, ...pearsonA, ...pearsonIal, ...oxfordAsA, ...cceaAsA, ...wjecL23, ...ocrVocational, ...oxfordEpq, ...ncfeV, ...pearsonV, ...ualV].map(entry => [entry.route, toBoundarySeries(entry.series)])),
};

export function getGradeBoundarySeries(level: string, subject: string, board: string): GradeBoundarySeries | undefined {
  return seriesByRoute[`${level}/${subject}/${board}`];
}
