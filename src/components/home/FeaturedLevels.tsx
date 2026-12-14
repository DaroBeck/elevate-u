import { Search } from "lucide-react";
import Link from "next/link";
import { levelNav } from "@/lib/navigation";

export function FeaturedLevels() {
  return (
    <section
      id="find-exam-level"
      className="scroll-mt-28 px-4 py-16 sm:py-20"
      aria-labelledby="featured-levels-heading"
    >
      <div className="mx-auto max-w-6xl">
        <h2
          id="featured-levels-heading"
          className="brand-underline text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          Find your exam level
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-center text-sm text-secondary sm:text-base">
          Pick your level to browse subjects, exam boards, notes and past
          papers.
        </p>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {levelNav.map((level) => (
            <Link
              key={level.href}
              href={level.href}
              className="group flex min-h-24 flex-col justify-center rounded-2xl border border-white/10 bg-plum/60 px-5 py-6 transition-colors hover:border-brain/60 hover:bg-plum-light"
            >
              <span className="text-lg font-bold text-foreground group-hover:text-brain">
                {level.label}
              </span>
              <span className="mt-1 text-xs text-secondary">
                View subjects &rarr;
              </span>
            </Link>
          ))}
          <Link
            href="/search"
            className="group flex min-h-24 flex-col justify-center rounded-2xl border border-dashed border-white/20 bg-white/[0.02] px-5 py-6 transition-colors hover:border-accent/60 hover:bg-white/10"
          >
            <Search
              className="size-5 text-accent"
              aria-hidden="true"
            />
            <span className="mt-2 text-lg font-bold text-foreground group-hover:text-accent">
              Can&apos;t find your subject?
            </span>
            <span className="mt-1 text-xs text-secondary">
              Search manually &rarr;
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
