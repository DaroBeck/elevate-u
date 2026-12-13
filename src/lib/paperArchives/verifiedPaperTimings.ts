import type { SubjectPastPapers } from "../pastPapers";

// Exact question-paper covers checked for Cambridge IGCSE Biology 0610 and
// 0970, June 2024 and the 2023 specimens. Do not extrapolate to other sittings.
// https://www.cambridgeinternational.org/Images/595426-2023-2025-syllabus.pdf#page=9
const cambridgeBiologyMinutes: Readonly<Record<string, number>> = Object.fromEntries(
  ([
    [45, "520441 520442 595631 595632 604015 671225 595818 595819"],
    [75, "520443 649822 649823 595633 595634 595639 671226 671227 671228 595820 595821 595822"],
    [60, "649824 595640 671229 595823"],
  ] as const).flatMap(([minutes, ids]) => ids.split(" ").map((id) => [id, minutes] as const)),
);

export function addVerifiedTimings(key: string, archive: SubjectPastPapers | undefined): SubjectPastPapers | undefined {
  if (key !== "igcse/biology/cambridge" || !archive) return archive;
  return {
    ...archive,
    papers: archive.papers.map((paper) => {
      if (paper.durationMinutes != null) return paper;
      const id = paper.questionPaper?.match(/^https:\/\/www\.cambridgeinternational\.org\/images\/(\d+)-[^/?#]+\.pdf$/i)?.[1];
      const minutes = id ? cambridgeBiologyMinutes[id] : undefined;
      return minutes ? { ...paper, durationMinutes: minutes } : paper;
    }),
  };
}
