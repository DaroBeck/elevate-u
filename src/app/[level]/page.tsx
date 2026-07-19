import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubjectBoardSelector } from "@/components/subjects/SubjectBoardSelector";
import {
  OTHER_SUBJECTS_LABEL,
  allSubjectsForLevel,
  apCategories,
  ibGroups,
  ibLevelsFor,
  levelLabels,
  slugify,
  type Level,
} from "@/lib/subjects";

export function generateStaticParams() {
  return Object.keys(levelLabels).map((level) => ({ level }));
}

function isLevel(value: string): value is Level {
  return value in levelLabels;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ level: string }>;
}): Promise<Metadata> {
  const { level } = await params;
  if (!isLevel(level)) return {};
  return { title: `${levelLabels[level]} | ElevateU` };
}

export default async function LevelPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level } = await params;
  if (!isLevel(level)) notFound();

  // AP is organised by subject category with a single board, so it gets its
  // own layout: each category lists its subjects, linking straight to the page.
  if (level === "ap") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          AP Subjects
        </h1>
        <p className="mt-2 text-sm text-secondary sm:text-base">
          Choose an AP subject to see notes and past papers.
        </p>

        <div className="mt-8 space-y-8">
          {apCategories.map((category) => (
            <section key={category.name}>
              <h2 className="text-lg font-bold text-foreground">
                {category.name}
              </h2>
              <ul className="mt-3 flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
                {category.subjects.map((subject) => (
                  <li key={subject}>
                    <Link
                      href={`/ap/${slugify(subject)}/collegeboard`}
                      className="flex min-h-11 items-center px-4 py-3 text-sm font-medium text-foreground hover:bg-white/5 transition-colors"
                    >
                      {subject}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    );
  }

  // IB is organised by group, with each subject offered at SL and/or HL
  // (or a single Core component), so it links straight to /ib/[subject]/[level].
  if (level === "ib") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          IB Subjects
        </h1>
        <p className="mt-2 text-sm text-secondary sm:text-base">
          Choose a subject, then pick Standard Level (SL) or Higher Level (HL).
        </p>

        <div className="mt-8 space-y-8">
          {ibGroups.map((group) => (
            <section key={group.name}>
              <h2 className="text-lg font-bold text-foreground">{group.name}</h2>
              <ul className="mt-3 flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
                {group.subjects.map((subject) => {
                  const slug = slugify(subject.name);
                  const boards = ibLevelsFor(subject.name);
                  const isCore =
                    boards.length === 1 && boards[0].code === "core";
                  return (
                    <li
                      key={subject.name}
                      className="flex min-h-11 flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      {isCore ? (
                        <Link
                          href={`/ib/${slug}/core`}
                          className="text-sm font-medium text-foreground hover:text-accent transition-colors"
                        >
                          {subject.name}
                        </Link>
                      ) : (
                        <>
                          <span className="text-sm font-medium text-foreground">
                            {subject.name}
                          </span>
                          <span className="flex gap-2">
                            {boards.map((board) => (
                              <Link
                                key={board.code}
                                href={`/ib/${slug}/${board.code}`}
                                className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
                              >
                                {board.name}
                              </Link>
                            ))}
                          </span>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    );
  }

  // "Other Subjects" is a catch-all destination (linked from the header
  // dropdowns), not a real subject — it shouldn't appear as a pickable
  // option in the full subject list.
  const subjects = allSubjectsForLevel(level).filter(
    (subject) => subject !== OTHER_SUBJECTS_LABEL,
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {levelLabels[level]} Subjects
      </h1>
      <p className="mt-2 text-sm text-secondary sm:text-base">
        Choose a subject, then pick your exam board to see notes and past
        papers.
      </p>

      <div className="mt-8">
        <SubjectBoardSelector
          level={level}
          levelHref={`/${level}`}
          subjects={subjects}
        />
      </div>
    </div>
  );
}
