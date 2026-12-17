import { getCourseOverview } from "@/lib/courseOverview";
import { mergeCourseStudyOptions } from "@/lib/noteVariants";
import { canHaveSubjectDefaults, emptySubjectDefaultOptions } from "@/lib/studySubjectDefaults";
import { archiveDefaultOptions } from "@/lib/paperPractice";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { hasIndexedQuestions } from "@/lib/questionBankIndexed";
import { getQuestionBankPilot } from "@/lib/questionBankPilot";
import { getRolloutQuestionRefs } from "@/lib/questionBankRollout";
import { getSpecificationDocs } from "@/lib/specifications";
import type { HubCourseAvailabilityMap } from "@/lib/studyCoursePicker";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";
import { onlyTopicalSource } from "@/lib/topicalQuestions";
import { getDisplayTopicalQuestions } from "@/lib/topicalQuestionsStore";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const paths = [...new Set(request.nextUrl.searchParams.getAll("course").slice(0, 15))];
  const available: HubCourseAvailabilityMap = {};
  await Promise.all(paths.map(async path => {
    if (path.length > 210 || !/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(path)) return;
    const [, level, slug, board] = path.split("/");
    if (!Object.hasOwn(levelLabels, level)) return;
    const name = resolveSubjectForLevel(level as Level, slug);
    if (!name || !examBoardsFor(level as Level, name).some(x => x.code === board)) return;
    const [archive, questions] = await Promise.all([
      getDisplayPastPapers(level, slug, board), getDisplayTopicalQuestions(level, slug, board),
    ]);
    const variants=getCourseOverview(level,slug,board) ?? [];
    available[path] = {
      defaultOptions: canHaveSubjectDefaults(path)
        ? mergeCourseStudyOptions(archiveDefaultOptions(path.slice(1),archive?.papers ?? []),variants)
        : emptySubjectDefaultOptions,
      papers: !!archive?.papers.some(p => Boolean(p.questionPaper?.trim())),
      bank: hasIndexedQuestions(level, slug, board) || getQuestionBankPilot(level, slug, board).length > 0 ||
        getRolloutQuestionRefs(level, slug, board).length > 0 || onlyTopicalSource(questions, "past-paper").topics.length > 0,
      practice: onlyTopicalSource(questions, "original").topics.length > 0,
      flashcards: false, // No public Flashcards store yet.
      overview: variants.length>0,
      specification: getSpecificationDocs(level, slug, board).length > 0,
    };
  }));
  return Response.json(available, { headers: { "Cache-Control": "private, no-store" } });
}
