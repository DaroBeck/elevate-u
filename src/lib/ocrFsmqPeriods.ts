import type { PastPaper } from "./pastPapers";

export const fsmqLegacyPeriods = [
  { id: "2009-2018", label: "Legacy · 2009–2018", from: 2009, to: 2018 },
  { id: "2003-2008", label: "Legacy · 2003–2008", from: 2003, to: 2008 },
] as const;
export type FsmqLegacyPeriod = typeof fsmqLegacyPeriods[number]["id"];
export const defaultFsmqLegacyPeriod: FsmqLegacyPeriod = "2009-2018";
export const ocrFsmqFormulaChange = "https://www.ocr.org.uk/images/71900-notice-to-centres-formulae-sheet-for-additional-mathematics.pdf";

export function usesFsmqLegacyPeriods(route?: string) {
  const key = route?.replace(/^\//, "").replace(/(?:\/past-papers)?\/$|\/past-papers$/, "");
  return key === "level-3/additional-maths/ocr" || key === "level-2/foundations-of-advanced-mathematics/ocr";
}

export function legacyPeriodForFsmqPaper(paper: PastPaper): FsmqLegacyPeriod | undefined {
  if (!paper.legacy) return;
  if (paper.kind === "specimen" && paper.year === 2002) return "2003-2008";
  return fsmqLegacyPeriods.find(period => paper.year >= period.from && paper.year <= period.to)?.id;
}

export function fsmqPeriodForSelection(params: URLSearchParams, paper?: PastPaper): FsmqLegacyPeriod | undefined {
  const chosen = params.get("period");
  if (chosen === "2003-2008" || chosen === "2009-2018") return chosen;
  const sitting = params.get("session") ?? params.get("year");
  const match = sitting?.match(/\b20\d{2}\b/)?.[0];
  if (match) {
    const yr = Number(match);
    return fsmqLegacyPeriods.find(period => yr >= period.from && yr <= period.to)?.id;
  }
  if (sitting === "specimen" && params.get("spec") === "legacy") return "2003-2008";
  return paper && legacyPeriodForFsmqPaper(paper);
}
