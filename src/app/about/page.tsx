import { Award, Eye, GraduationCap, Target } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "About Us | ElevateU" };

const team = [
  {
    role: "Founder & CEO",
    focus: "Product strategy and platform direction",
  },
  {
    role: "Head of Content",
    focus: "Leads the team writing and reviewing revision notes",
  },
  {
    role: "Head of Tutoring",
    focus: "Recruits and vets every tutor on the platform",
  },
  {
    role: "Curriculum Lead",
    focus: "Keeps content mapped to exam board specifications",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:py-20">
      <div className="text-center">
        <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          About ElevateU
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-secondary sm:text-base">
          We build exam-board-aligned resources, courses and tuition that
          help students walk into their exams properly prepared — without
          a good education depending on what you can afford.
        </p>
      </div>

      <section className="mt-14 grid gap-4 sm:grid-cols-2" aria-label="Mission and vision">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent/15">
            <Target className="size-6 text-accent" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-foreground">Our Mission</h2>
          <p className="mt-2 text-sm text-secondary sm:text-base">
            To make high-quality exam preparation accessible to every
            student, regardless of background, by combining exam-board-aligned
            content, structured courses and affordable tuition in one
            platform.
          </p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent/15">
            <Eye className="size-6 text-accent" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-foreground">Our Vision</h2>
          <p className="mt-2 text-sm text-secondary sm:text-base">
            A future where every student, regardless of school or income,
            has the same quality of exam preparation as students at the
            best-resourced schools in the country.
          </p>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="team-heading">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <h2 id="team-heading" className="text-xl font-bold text-foreground">
            The Team
          </h2>
          <p className="mt-2 text-sm text-secondary sm:text-base">
            ElevateU is built by a small team of educators, former
            examiners and engineers. Full team bios and photos are coming
            soon — for now, here&apos;s who&apos;s behind the platform.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {team.map((member) => (
              <div
                key={member.role}
                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-primary p-4"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
                  <GraduationCap className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-foreground">{member.role}</p>
                  <p className="text-xs text-secondary">{member.focus}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="quals-heading">
        <div className="flex items-start gap-4 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15">
            <Award className="size-6 text-accent" aria-hidden="true" />
          </span>
          <div>
            <h2 id="quals-heading" className="text-xl font-bold text-foreground">
              Qualifications & Expertise
            </h2>
            <p className="mt-2 text-sm text-secondary sm:text-base">
              Every piece of content on ElevateU is written or reviewed by
              qualified teachers, former examiners, or top-performing
              graduates in their subject area. Our tutors are vetted for
              both subject expertise and teaching experience before they
              can offer sessions on the platform, and all content is kept
              up to date with the latest exam board specifications.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
