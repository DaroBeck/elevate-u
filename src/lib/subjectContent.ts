import {
  BarChart3,
  Grid3X3,
  Timer,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  FileStack,
  GraduationCap,
  HelpCircle,
  Layers,
  Network,
  NotebookText,
  PlayCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type ContentType = {
  slug: string;
  label: string;
  icon: LucideIcon;
  description: string;
};

// The standard content blocks shown on every subject/board page, in a
// fixed order. Each links to /[level]/[subject]/[board]/[content].
export const contentTypes: ContentType[] = [
  {
    slug: "learning-checklist",
    label: "Learning Checklist",
    icon: ClipboardCheck,
    description: "Track which syllabus topics you know and which still need practice.",
  },
  {
    slug: "past-papers",
    label: "Past Papers",
    icon: FileStack,
    description: "Official past papers and mark schemes by sitting.",
  },
  {
    slug: "topic-frequency",
    label: "Topic Frequency Heatmap",
    icon: Grid3X3,
    description: "See how often topics appeared in indexed sittings. Past patterns, not predictions.",
  },
  {
    slug: "question-bank",
    label: "Question Bank",
    icon: HelpCircle,
    description: "Past paper questions organised by topic.",
  },
  {
    slug: "subject-mastery",
    label: "Subject Mastery",
    icon: BookOpen,
    description: "Get familiar with each topic through short guided steps and knowledge checks before you dive into the detailed notes.",
  },
  {
    slug: "topic-practice",
    label: "Topic Practice",
    icon: BookOpen,
    description: "Original skill-by-skill worksheets, exam-style questions and worked solutions.",
  },
  {
    slug: "blurt-mode",
    label: "Blurt Mode",
    icon: Timer,
    description: "Write what you remember against the clock and check for gaps when reference notes are available.",
  },
  {
    slug: "revision-notes",
    label: "Revision Notes",
    icon: NotebookText,
    description: "Detailed notes and explanations aligned to your exam board.",
  },
  {
    slug: "flashcards",
    label: "Flashcards",
    icon: Layers,
    description: "Build recall with interactive decks and spaced review.",
  },
  {
    slug: "mindmaps",
    label: "Mind Maps",
    icon: Network,
    description: "Visual maps linking topics and key concepts together.",
  },
  {
    slug: "mock-papers",
    label: "Mock Papers",
    icon: ClipboardList,
    description: "Original full-length mocks with mark schemes and worked walkthroughs.",
  },
  {
    slug: "full-course",
    label: "Full Course",
    icon: GraduationCap,
    description: "Classroom-style recorded lessons with worksheets, slides and lesson materials.",
  },
];

// Grade Boundaries is linked from the spec section (a button under "Course
// Content Structure and Overview"), not shown in the subject grid —
// so it lives outside `contentTypes` but still resolves as a valid page.
export const gradeBoundariesContentType: ContentType = {
  slug: "grade-boundaries",
  label: "Grade Boundaries",
  icon: BarChart3,
  description: "The grade boundaries for each exam series.",
};

// Keep existing bookmarks and saved resource links working without a grid card.
const solvedPapersContentType: ContentType = {
  slug: "solved-papers-model-answers",
  label: "Solved Papers & Model Answers",
  icon: PlayCircle,
  description: "Step-by-step worked solutions and model answers.",
};

export function findContentType(slug: string): ContentType | undefined {
  if (slug === gradeBoundariesContentType.slug) return gradeBoundariesContentType;
  if (slug === solvedPapersContentType.slug) return solvedPapersContentType;
  const canonicalSlug = slug === "topical-questions" ? "question-bank" : slug;
  return contentTypes.find((content) => content.slug === canonicalSlug);
}
