import Link from "next/link";
import { levelNav } from "@/lib/navigation";

export function FeaturedLevels() {
  const levels = levelNav.filter((item) => item.href !== "/hub");

  return (
    <section className="px-4 py-16 sm:py-20" aria-labelledby="featured-levels-heading">
      <div className="mx-auto max-w-6xl">
        <h2
          id="featured-levels-heading"
          className="text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          Find your exam level
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-center text-sm text-secondary sm:text-base">
          Pick your level to browse subjects, exam boards, notes and past
          papers.
        </p>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {levels.map((level) => (
            <Link
              key={level.href}
              href={level.href}
              className="group flex min-h-24 flex-col justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-6 transition-colors hover:border-accent/60 hover:bg-white/10"
            >
              <span className="text-lg font-bold text-foreground group-hover:text-accent">
                {level.label}
              </span>
              <span className="mt-1 text-xs text-secondary">
                View subjects &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
