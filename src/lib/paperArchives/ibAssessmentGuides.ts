import type { SubjectPastPapers } from "../pastPapers";
import { ibGroups, slugify } from "../subjects";
import { findIbNamedLanguage } from "../ibLanguageRoutes";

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
  const language = findIbNamedLanguage(subject);
  if (language) {
    if (!language.levels.some(code => code === level)) return undefined;
    const path = language.sharedGuide.startsWith("language-a-") ? "language-and-literature/" : "language-acquisition/";
    return { papers: [], archiveNote: "This language and level appear in the IB subject list. No language-specific past paper is linked here. Availability varies by school; the IB guide describes the shared assessment framework.", source: {
      label: "IB curriculum and assessment guidance", url: curriculum + path,
    } };
  }
  const index = ibGroups.findIndex((group) =>
    group.subjects.some((item) => slugify(item.name) === subject && item.levels.some((code) => code === level)),
  );
  if (index < 0) return undefined;
  const coreGuide = core[subject as keyof typeof core];
  if (level === "core" && coreGuide) {
    return { papers: [], archiveNote: coreGuide[1], source: { label: "IB official DP core guidance", url: curriculum + "dp-core/" + coreGuide[0] } };
  }
  if (subject === "marine-science") {
    return { papers: [], archiveNote: "Marine Science is an SL school-based syllabus. The current guide applies from first assessment 2026. No public examination paper is linked here.", source: {
      label: "IB Marine Science school-based subject information",
      url: curriculum + "other-dp-subjects-offered-by-the-ib/",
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
