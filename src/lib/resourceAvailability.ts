import type { Block } from "@/lib/contentOverview";
import type { Course } from "@/lib/course";
import type { Mastery } from "@/lib/mastery";
import type { SubjectPastPapers } from "@/lib/pastPapers";
import type { RevisionNotes } from "@/lib/revisionNotes";
import type { TopicalQuestions } from "@/lib/topicalQuestions";

export function hasRichContent(html: string): boolean {
  return /<img\b[^>]*\bsrc\s*=\s*(?:"[^"]+"|'[^']+'|[^\s"'=<>\x60]+)[^>]*>/i.test(html) ||
    Boolean(html.replace(/<[^>]*>/g, "").replace(/&(?:nbsp|#160|#x0*a0);/gi, " ").trim());
}

export function hasContentBlock(block: Block): boolean {
  switch (block.type) {
    case "heading":
      return Boolean(block.text.trim());
    case "text":
      return hasRichContent(block.html);
    case "image":
    case "embed":
      return Boolean(block.url.trim());
  }
}

// A saved outline or a PDF-less paper record is not a resource for learners.
export function getAvailableResources({
  pastPapers,
  mastery,
  revisionNotes,
  topicalQuestions,
  course,
}: {
  pastPapers: SubjectPastPapers | null;
  mastery: Mastery;
  revisionNotes: RevisionNotes;
  topicalQuestions: TopicalQuestions;
  course: Course;
}): Record<string, boolean> {
  return {
    "past-papers": Boolean(pastPapers?.papers.some((paper) =>
      [paper.questionPaper, paper.markScheme, paper.examinerReport].some((url) => Boolean(url?.trim())) ||
      paper.extras?.some((extra) => Boolean(extra?.url?.trim())),
    )),
    "subject-mastery": mastery.topics.some((topic) => topic.subtopics.some((subtopic) =>
      subtopic.pages.some((page) => page.items.some((item) => item.kind === "question"
        ? Boolean(item.question.prompt.trim())
        : hasContentBlock(item.block))),
    )),
    "revision-notes": revisionNotes.topics.some((topic) => topic.subtopics.some((subtopic) =>
      Boolean(subtopic.pdfUrl?.trim()) || hasRichContent(subtopic.html),
    )),
    "topical-questions": topicalQuestions.topics.some((topic) => topic.subtopics.some((subtopic) =>
      subtopic.sets.some((set) => [set.questionPaper, set.markScheme, set.modelAnswers, set.videoUrl]
        .some((url) => Boolean(url?.trim()))),
    )),
    "full-course": course.topics.some((topic) => topic.subtopics.some((subtopic) =>
      subtopic.lessons.some((lesson) => Boolean(lesson.videoUrl?.trim() || lesson.description?.trim()) ||
        lesson.resources.some((resource) => Boolean(resource.url.trim()))),
    )),
    // Flashcards, Mindmaps, Mock Papers, and Solved Papers don't have public
    // resource stores yet. Unlisted cards stay unavailable until implemented.
  };
}
