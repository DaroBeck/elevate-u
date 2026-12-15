import { archiveSittingKey, archiveYearKey, compareArchiveSittings } from "./paperPractice";
import { pastPaperKey, type PastPaper } from "./pastPapers";

export function resourceLink(value?: string): boolean {
  if (!value?.trim()) return false;
  if (/^\/(?![\\/])/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function summariseCoverage(
  specs: readonly { label: string; url: string }[],
  papers: readonly PastPaper[],
  year: number,
) {
  const linked = specs.filter(doc => resourceLink(doc.url));
  // Match a direct PDF URL, not a qualification page or a related course's PDF.
  const spec = linked.find(doc =>
    !/related|withdrawn|archive|legacy|specimen|assessment materials|teaching guide/i.test(doc.label) &&
    /\.pdf(?:[?#]|$)/i.test(doc.url));
  const byKey = new Map<string, PastPaper>();
  for (const paper of papers) {
    if (paper.legacy || paper.modified || paper.assessmentType === "coursework" || !/^\d{4}$/.test(archiveYearKey(paper)) ||
      !Number.isInteger(paper.year) || paper.year < 1900 || paper.year > year) continue;
    const key = pastPaperKey(paper), previous = byKey.get(key);
    byKey.set(key, previous ? {
      ...previous,
      questionPaper: resourceLink(previous.questionPaper) ? previous.questionPaper : paper.questionPaper,
      markScheme: resourceLink(previous.markScheme) ? previous.markScheme : paper.markScheme,
    } : paper);
  }
  const linkedPapers = [...byKey.values()].filter(paper => resourceLink(paper.questionPaper));
  const recentPapers = linkedPapers.filter(paper => paper.year >= year - 2);
  const latest = linkedPapers.map(archiveSittingKey).sort((a, b) => compareArchiveSittings(a, b, "newest"))[0];
  const missingSchemes = recentPapers.filter(paper => !resourceLink(paper.markScheme));
  const missingPapers = [...byKey.values()].filter(paper =>
    paper.year >= year - 2 && !resourceLink(paper.questionPaper) && resourceLink(paper.markScheme));
  return { spec, specCount: linked.length, latest, recentCount: recentPapers.length, missingSchemes, missingPapers };
}

// Editorial starter list, not a claim about visits or entries. Every route is resolved through public catalogue rules.
export const coreResourceCourses = [
  ["a-level","biology","ocr-a"], ["a-level","chemistry","edexcel"],
  ["a-level","mathematics","ocr-b"], ["a-level","further-mathematics","ocr-b"],
  ["gcse","mathematics","edexcel"], ["gcse","mathematics","aqa"], ["gcse","english-language","aqa"],
  ["gcse","english-language","edexcel"], ["gcse","english-literature","aqa"],
  ["gcse","biology","aqa"], ["gcse","chemistry","aqa"], ["gcse","physics","aqa"],
  ["gcse","combined-science","aqa"], ["gcse","computer-science","ocr"], ["gcse","history","edexcel"],
  ["gcse","geography","aqa"], ["igcse","mathematics","edexcel-a"], ["igcse","mathematics","cambridge"],
  ["igcse","biology","cambridge"], ["igcse","chemistry","edexcel"], ["igcse","english-first-language","edexcel"],
  ["a-level","mathematics","edexcel"], ["a-level","further-mathematics","edexcel"],
  ["a-level","biology","aqa"], ["a-level","chemistry","aqa"],
  ["a-level","physics","aqa"], ["a-level","psychology","aqa"], ["a-level","economics","edexcel-a"],
] as const;
