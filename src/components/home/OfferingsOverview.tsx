import {
  ClipboardList,
  FileStack,
  GraduationCap,
  HelpCircle,
  Network,
  NotebookText,
  PlayCircle,
  Target,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Offering = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const offerings: Offering[] = [
  {
    icon: NotebookText,
    title: "Study Guides & Revision Notes",
    description:
      "Concise, exam-board-aligned notes that break every syllabus down into what you actually need to know.",
  },
  {
    icon: Network,
    title: "Flashcards & Mind Maps",
    description:
      "Bite-sized recall tools and visual mind maps to help key facts and links between topics stick.",
  },
  {
    icon: HelpCircle,
    title: "Topic Questions",
    description:
      "Targeted practice questions organised by topic so you can drill exactly what needs work.",
  },
  {
    icon: ClipboardList,
    title: "Mock Papers",
    description:
      "Full-length mock exams under real conditions to build stamina and confidence before the real thing.",
  },
  {
    icon: FileStack,
    title: "Past Papers",
    description:
      "Complete past-paper archives with mark schemes, mapped to your exact exam board and syllabus.",
  },
  {
    icon: PlayCircle,
    title: "Solved Paper Walkthroughs",
    description:
      "Step-by-step video and written walkthroughs showing exactly how to earn full marks.",
  },
  {
    icon: Target,
    title: "Exam Strategy",
    description:
      "Timing, technique and mark-maximising strategy so you know how to approach every question type.",
  },
  {
    icon: GraduationCap,
    title: "Specific Course Content",
    description:
      "Self-paced, MOOC-style courses that break topics into short lessons with checks for understanding.",
  },
  {
    icon: Users,
    title: "Tuition",
    description:
      "Book 1-on-1 or small-group tuition with subject specialists when you need extra support.",
  },
];

export function OfferingsOverview() {
  return (
    <section className="border-y border-white/10 bg-plum/70 px-4 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <h2 className="brand-underline text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Our Special Features
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {offerings.map(({ icon: Icon, title, description }, i) => (
            <div
              key={title}
              className="rounded-2xl border border-white/10 bg-primary p-6"
            >
              <Icon className={`size-8 ${["text-brain", "text-cap", "text-diploma"][i % 3]}`} aria-hidden="true" />
              <h3 className="mt-4 text-lg font-bold text-foreground">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-secondary">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
