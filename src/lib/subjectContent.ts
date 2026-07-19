import {
  BarChart3,
  BookOpen,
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

// The 9 standard content blocks shown on every subject/board page, in a
// fixed order. Each links to /[level]/[subject]/[board]/[content].
export const contentTypes: ContentType[] = [
  {
    slug: "past-papers",
    label: "Past Papers",
    icon: FileStack,
    description: "The complete past-paper archive with mark schemes.",
  },
  {
    slug: "subject-mastery",
    label: "Subject Mastery",
    icon: BookOpen,
    description: "A guided walkthrough of the full syllabus.",
  },
  {
    slug: "revision-notes",
    label: "Revision Notes",
    icon: NotebookText,
    description: "Concise, exam-board-aligned notes for every topic.",
  },
  {
    slug: "flashcards",
    label: "Flashcards",
    icon: Layers,
    description: "Quick-fire recall cards for key facts and definitions.",
  },
  {
    slug: "mindmaps",
    label: "Mindmaps",
    icon: Network,
    description: "Visual maps linking topics and key concepts together.",
  },
  {
    slug: "topical-questions",
    label: "Topical Questions",
    icon: HelpCircle,
    description: "Practice questions organised by topic.",
  },
  {
    slug: "mock-papers",
    label: "Mock Papers",
    icon: ClipboardList,
    description: "Full-length mocks under real exam conditions.",
  },
  {
    slug: "solved-papers-model-answers",
    label: "Solved Papers & Model Answers",
    icon: PlayCircle,
    description: "Step-by-step worked solutions and model answers.",
  },
  {
    slug: "full-course",
    label: "Full Course",
    icon: GraduationCap,
    description: "The complete self-paced course for this subject.",
  },
];

// Grade Boundaries is linked from the spec section (a button under "Course
// Content Structure and Overview"), not shown as one of the 9 content cards —
// so it lives outside `contentTypes` but still resolves as a valid page.
export const gradeBoundariesContentType: ContentType = {
  slug: "grade-boundaries",
  label: "Grade Boundaries",
  icon: BarChart3,
  description: "The grade boundaries for each exam series.",
};

export function findContentType(slug: string): ContentType | undefined {
  if (slug === gradeBoundariesContentType.slug) return gradeBoundariesContentType;
  return contentTypes.find((content) => content.slug === slug);
}
