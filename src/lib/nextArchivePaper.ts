import { pastPaperKey, type PastPaper } from "./pastPapers";
import { archiveSittingKey, compareArchiveSittings, isExamSitting } from "./paperPractice";

export function nextArchivePaper(
  papers: readonly PastPaper[],
  completed: ReadonlySet<string>,
  minutes: number,
  canSit: (paper: PastPaper) => boolean,
  qualification?: PastPaper["qualificationLevel"],
) {
  if (!Number.isSafeInteger(minutes) || minutes < 1) return undefined;
  return papers.filter(p =>
    !completed.has(pastPaperKey(p)) &&
    (!qualification || p.qualificationLevel === qualification) &&
    (!p.kind || p.kind === "past") && isExamSitting(archiveSittingKey(p)) &&
    !p.assessmentType && !p.questionPaperOutboundOnly && canSit(p) &&
    Number.isSafeInteger(p.durationMinutes) && p.durationMinutes! > 0 && p.durationMinutes! <= minutes,
  ).sort((a, b) => compareArchiveSittings(archiveSittingKey(a), archiveSittingKey(b), "newest"))[0];
}
