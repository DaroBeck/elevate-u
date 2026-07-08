import { BookOpen, GraduationCap, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Offering = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const offerings: Offering[] = [
  {
    icon: BookOpen,
    title: "Exam Prep",
    description:
      "Concise revision notes and full past-paper archives, mapped to your exact exam board and syllabus.",
  },
  {
    icon: GraduationCap,
    title: "Courses",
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
    <section className="border-y border-white/10 bg-primary-light/40 px-4 py-16 sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-3">
        {offerings.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="rounded-2xl border border-white/10 bg-primary p-6"
          >
            <Icon className="size-8 text-accent" aria-hidden="true" />
            <h3 className="mt-4 text-lg font-bold text-foreground">
              {title}
            </h3>
            <p className="mt-2 text-sm leading-6 text-secondary">
              {description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
