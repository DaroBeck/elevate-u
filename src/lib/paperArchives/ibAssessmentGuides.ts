import type { SubjectPastPapers } from "../pastPapers";
import { ibGroups, slugify } from "../subjects";

const curriculum = "https://www.ibo.org/programmes/diploma-programme/curriculum/";
const groupPaths = [
  "language-and-literature/", "language-acquisition/", "individuals-and-societies/",
  "sciences/", "mathematics/", "the-arts/",
] as const;

const core = {
  "creativity-activity-service": ["creativity-activity-and-service/", "CAS is experiential and is not assessed with a written exam. The IB guidance explains the required activities and reflections."],
  "extended-essay": ["extended-essay/", "The Extended Essay is an independent research project, not a written examination paper."],
  "theory-of-knowledge": ["theory-of-knowledge/", "Theory of Knowledge uses an exhibition and an essay on prescribed titles rather than a written examination paper."],
} as const;

export function getIbAssessmentGuide(subject: string, level: string): SubjectPastPapers | undefined {
  const index = ibGroups.findIndex((group) =>
    group.subjects.some((item) => slugify(item.name) === subject && item.levels.some((code) => code === level)),
  );
  if (index < 0) return undefined;
  const coreGuide = core[subject as keyof typeof core];
  if (level === "core" && coreGuide) {
    return { papers: [], archiveNote: coreGuide[1], source: { label: "IB official DP core guidance", url: curriculum + "dp-core/" + coreGuide[0] } };
  }
  if (subject === "marine-science") {
    return { papers: [], archiveNote: "This school-based syllabus was offered at SL. The IB guide lists its final assessment as 2025. No public examination paper is linked here.", source: {
      label: "IB Marine Science SL guide",
      url: "https://www.ibo.org/globalassets/new-structure/university-admission/pdfs/subject-guides/marine-science-guide-sbs-last-assessment-2025.pdf",
    } };
  }
  if (subject === "information-technology-in-a-global-society-itgs") {
    return { papers: [], archiveNote: "Information Technology in a Global Society was replaced by Digital Society. No public ITGS question paper is linked here.", source: {
      label: "IB Diploma Programme subject list",
      url: "https://www.ibo.org/globalassets/new-structure/programmes/dp/pdfs/all-dp-subjects-list-en.pdf",
    } };
  }
  const area = groupPaths[index];
  return {
    papers: [],
    archiveNote: area
      ? "No public IB question paper is linked for this course and level. The IB subject briefs describe the assessment. Ask your school about access to additional papers."
      : "This is listed as a limited-availability option. Check the school’s course offering and assessment arrangements. No public IB paper is linked here.",
    source: {
      label: area ? "IB curriculum and assessment outlines" : "IB Diploma Programme curriculum",
      url: area ? curriculum + area : curriculum,
    },
  };
}
