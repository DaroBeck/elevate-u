import { ArrowRight, BookOpen, Lock, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { levelLabels } from "@/lib/subjects";
import type { SelectedSubject } from "@/lib/onboarding";

function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function HubShell({
  firstName,
  memberSince,
  subjects,
  canEditSubjects,
  nextChangeAt,
}: {
  firstName: string;
  memberSince: string;
  subjects: SelectedSubject[];
  canEditSubjects: boolean;
  nextChangeAt: number | null;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:py-16">
      <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Hi, {firstName} 👋!
      </h1>
      <p className="mt-2 text-sm text-secondary sm:text-base">
        Member since {memberSince}
      </p>

      <section className="mt-10">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-foreground">Your Subjects</h2>
          {subjects.length > 0 &&
            (canEditSubjects ? (
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent/80"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                Edit subjects
              </Link>
            ) : (
              <span
                className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary"
                title={
                  nextChangeAt
                    ? `You can change subjects again on ${formatDate(nextChangeAt)}`
                    : undefined
                }
              >
                <Lock className="size-3.5" aria-hidden="true" />
                Locked
              </span>
            ))}
        </div>

        {subjects.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
            <BookOpen className="size-8 text-accent" aria-hidden="true" />
            <p className="mt-3 text-sm text-secondary">
              You haven&apos;t picked any subjects yet.
            </p>
            <Link
              href="/onboarding"
              className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90"
            >
              <Plus className="size-4" aria-hidden="true" />
              Choose your subjects
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((item) => (
              <Link
                key={`${item.level}/${item.subject}/${item.board}`}
                href={`/${item.level}/${item.subject}/${item.board}`}
                className="group flex flex-col rounded-2xl border border-white/10 bg-white/5 p-5 transition-colors hover:border-accent/60 hover:bg-white/10"
              >
                <BookOpen className="size-6 text-accent" aria-hidden="true" />
                <p className="mt-3 font-bold text-foreground">
                  {item.subjectName}
                </p>
                <p className="mt-1 text-xs text-secondary">
                  {levelLabels[item.level]} &middot; {item.boardName}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent">
                  View Resources
                  <ArrowRight
                    className="size-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        )}

        {subjects.length > 0 && (
          <p className="mt-4 text-xs text-secondary">
            {canEditSubjects ? (
              <>
                Subjects can be changed once every 4 weeks. Need to change sooner
                or study across stages?{" "}
                <Link href="/contact" className="text-accent hover:underline">
                  Contact support
                </Link>
                .
              </>
            ) : (
              <>
                Your subjects are locked
                {nextChangeAt ? ` until ${formatDate(nextChangeAt)}` : ""} to keep
                resources fair.{" "}
                <Link href="/contact" className="text-accent hover:underline">
                  Contact support
                </Link>{" "}
                if you need to change them sooner.
              </>
            )}
          </p>
        )}
      </section>

      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-foreground">Articles to Read</h2>
          <Link
            href="/articles"
            className="text-sm font-semibold text-accent hover:text-accent/80"
          >
            View all &rarr;
          </Link>
        </div>
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
          <p className="text-sm text-secondary">
            No articles yet for your subjects — check back soon.
          </p>
        </div>
      </section>
    </div>
  );
}
