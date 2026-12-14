import { Handshake, HandHeart, Heart, PiggyBank, Quote, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Support & Volunteering | ElevateU" };

const volunteerRoles = [
  {
    title: "Content Creation",
    description:
      "Help write revision notes, build flashcards, or design mindmaps for a subject you know well.",
  },
  {
    title: "Tutoring",
    description:
      "Offer 1-on-1 or small-group tuition sessions to students who need extra support.",
  },
  {
    title: "Solved Papers & Model Answers",
    description:
      "Work through past papers and write clear, mark-scheme-aligned model answers.",
  },
  {
    title: "Proofreading & Quality Checks",
    description:
      "Review existing content for accuracy and clarity before it goes live.",
  },
];

const testimonials = [
  {
    quote:
      "Volunteering my time to write revision notes for ElevateU has been genuinely rewarding — knowing a student somewhere is using them to prep for their exam makes it worth it.",
    name: "Sarah",
    role: "Volunteer Content Writer",
  },
  {
    quote:
      "As a small local business, sponsoring a subject area let us give back to students in a way that felt meaningful, not just a logo on a page.",
    name: "Local Business Sponsor",
    role: "Partner",
  },
];

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:py-20">
      <div className="text-center">
        <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Support & Volunteering
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-secondary sm:text-base">
          ElevateU exists to make exam prep accessible to every student,
          regardless of what they can afford. Here&apos;s how you can help
          us get there.
        </p>
      </div>

      <section className="mt-14" aria-labelledby="donations-heading">
        <div className="flex items-start gap-4 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15">
            <Heart className="size-6 text-accent" aria-hidden="true" />
          </span>
          <div>
            <h2 id="donations-heading" className="text-xl font-bold text-foreground">
              Donation Options
            </h2>
            <p className="mt-2 text-sm text-secondary sm:text-base">
              Donations go directly toward keeping core content free,
              building new courses, and running our tuition bursary
              programme for students who couldn&apos;t otherwise afford
              extra support. Online donations aren&apos;t set up yet — get
              in touch and we&apos;ll sort out the details with you
              directly.
            </p>
            <Link
              href="/contact"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90"
            >
              Get in touch about donating
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="volunteer-heading">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15">
              <HandHeart className="size-6 text-accent" aria-hidden="true" />
            </span>
            <div>
              <h2 id="volunteer-heading" className="text-xl font-bold text-foreground">
                Volunteer Opportunities
              </h2>
              <p className="mt-2 text-sm text-secondary sm:text-base">
                Most of ElevateU&apos;s content is built by volunteers who
                still remember what it&apos;s like to sit these exams.
                There&apos;s a role here whatever your strengths are.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {volunteerRoles.map((role) => (
              <div
                key={role.title}
                className="rounded-2xl border border-white/10 bg-primary p-5"
              >
                <p className="text-sm font-bold text-foreground">{role.title}</p>
                <p className="mt-1 text-sm text-secondary">{role.description}</p>
              </div>
            ))}
          </div>

          <Link
            href="/contact"
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-white/10"
          >
            Apply to volunteer
          </Link>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="partnerships-heading">
        <div className="flex items-start gap-4 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15">
            <Handshake className="size-6 text-accent" aria-hidden="true" />
          </span>
          <div>
            <h2 id="partnerships-heading" className="text-xl font-bold text-foreground">
              Partnerships & Sponsorship
            </h2>
            <p className="mt-2 text-sm text-secondary sm:text-base">
              Schools, tutoring companies, and businesses can partner with
              ElevateU by sponsoring a subject area, funding bursary places
              for students, or collaborating on content. Reach out and
              we&apos;ll talk through what makes sense for you.
            </p>
            <Link
              href="/contact"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-white/10"
            >
              Discuss a partnership
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="testimonials-heading">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15">
              <Users className="size-6 text-accent" aria-hidden="true" />
            </span>
            <h2 id="testimonials-heading" className="text-xl font-bold text-foreground">
              From Our Supporters
            </h2>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {testimonials.map((testimonial) => (
              <figure
                key={testimonial.name}
                className="rounded-2xl border border-white/10 bg-primary p-5"
              >
                <Quote className="size-5 text-accent" aria-hidden="true" />
                <blockquote className="mt-3 text-sm text-secondary">
                  &ldquo;{testimonial.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-3 text-xs font-semibold text-foreground">
                  {testimonial.name}
                  <span className="ml-1 font-normal text-secondary">
                    — {testimonial.role}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="how-used-heading">
        <div className="flex items-start gap-4 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15">
            <PiggyBank className="size-6 text-accent" aria-hidden="true" />
          </span>
          <div>
            <h2 id="how-used-heading" className="text-xl font-bold text-foreground">
              How Contributions Are Used
            </h2>
            <p className="mt-2 text-sm text-secondary sm:text-base">
              Every donation and volunteer hour goes toward three things:
              keeping a solid tier of content free for every student,
              building out new subjects and courses faster, and funding
              bursary places for students who couldn&apos;t otherwise
              afford tuition. A portion of proceeds from paid memberships
              is also set aside for education-focused charities working
              toward the same goal — access to a good education,
              regardless of circumstances.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
