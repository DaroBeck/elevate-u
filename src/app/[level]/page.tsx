import { appliedFamily } from "@/lib/qualificationFamilies";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { officialIbSubjectList } from "@/lib/ibLanguageRoutes";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubjectBoardSelector } from "@/components/subjects/SubjectBoardSelector";
import { isScottishLevel, sqaBoard, sqaCategoriesFor } from "@/lib/sqaCourses";
import {
  OTHER_SUBJECTS_LABEL,
  allSubjectsForLevel,
  apCategories,
  ibGroups,
  ibLevelsFor,
  levelLabels,
  slugify,
  subjectsForLevel,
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
        <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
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
                      {subject === "AP Networking" && (
                        <span className="ml-2 rounded-full border border-white/15 px-2 py-0.5 text-xs text-secondary">Pilot · wider launch 2027</span>
                      )}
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

  // Scottish levels have one board (SQA), so courses are grouped by area and
  // link straight to the course page.
  if (isScottishLevel(level)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {levelLabels[level]} Courses
        </h1>
        <p className="mt-2 text-sm text-secondary sm:text-base">
          {levelLabels[level]} courses from Qualifications Scotland (formerly SQA). Choose a course to see notes and past papers.
        </p>

        <div className="mt-8 space-y-8">
          {sqaCategoriesFor(level).map((category) => (
            <section key={category.name}>
              <h2 className="text-lg font-bold text-foreground">{category.name}</h2>
              <ul className="mt-3 flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
                {category.subjects.map((subject) => (
                  <li key={subject}>
                    <Link
                      href={`/${level}/${slugify(subject)}/${sqaBoard.code}`}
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
        <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          IB Subjects
        </h1>
        <p className="mt-2 text-sm text-secondary sm:text-base">
          Pick Standard Level (SL), Higher Level (HL) or a DP Core component. School-based subjects and named languages are not available at every school.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-medium text-accent">
          <a href="#ib-named-languages" className="hover:underline">Browse named languages</a>
          <DocumentLink href={officialIbSubjectList} className="hover:underline">Official IB subject and level list</DocumentLink>
        </div>

        <section className="mt-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4" aria-labelledby="ib-systems-pilot">
          <h2 id="ib-systems-pilot" className="text-sm font-bold text-foreground">Systems Transformation · limited school pilot</h2>
          <p className="mt-1 text-sm text-secondary">Counts as two SL courses, not a standalone SL or HL option.</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-accent">
            <a href="https://www.ibo.org/programmes/collaborative-review-of-the-dp-and-cp/systems-transformation/" className="hover:underline">IB pilot details</a>
            <DocumentLink href="https://www.ibo.org/globalassets/new-structure/programmes/dp/pdfs/dp_uwc-atlantic-ib_subjectbrief_en.pdf" className="hover:underline">UWC Atlantic brief</DocumentLink>
            <DocumentLink href="https://www.ibo.org/globalassets/new-structure/programmes/dp/pdfs/dp_uwcsea_subjectbrief_en.pdf" className="hover:underline">UWC South East Asia brief</DocumentLink>
          </div>
        </section>
        <div className="mt-8 space-y-8">
          {ibGroups.map((group) => {
            const namedLanguageGroup = group.name.startsWith("Named languages:");
            const list = (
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
            );
            return namedLanguageGroup ? (
              <details key={group.name} id={group.name.includes("— Literature") ? "ib-named-languages" : undefined}
                className="scroll-mt-36 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
                <summary className="cursor-pointer text-sm font-bold text-foreground">
                  {group.name.replace("Named languages: ", "")}
                  <span className="ml-2 text-xs font-medium text-secondary">{group.subjects.length} subjects</span>
                </summary>
                {list}
              </details>
            ) : (
              <section key={group.name}>
                <h2 className="text-lg font-bold text-foreground">{group.name}</h2>
                {list}
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // "Other Subjects" is a catch-all destination (linked from the header
  // dropdowns), not a real subject — it shouldn't appear as a pickable
  // option in the full subject list.
  const subjects = allSubjectsForLevel(level).filter(
    (subject) => subject !== OTHER_SUBJECTS_LABEL && !appliedFamily(subject),
  );

  const curated = ["gcse", "igcse", "as-level", "a-level"].includes(level);
  const featured = new Set(subjectsForLevel(level));
  const mainSubjects = curated ? subjects.filter(subject => featured.has(subject)) : subjects;
  const otherSubjects = curated ? subjects.filter(subject => !featured.has(subject)) : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {levelLabels[level]} Subjects
      </h1>
      <p className="mt-2 text-sm text-secondary sm:text-base">
        {level === "level-2" || level === "level-3" ? (
          <>Browse school and college qualifications. For other regulated awards, check the{" "}
            <a href="https://www.gov.uk/find-a-regulated-qualification" className="font-medium text-accent hover:underline">official qualifications register</a>.
          </>
        ) : "Choose a subject, then pick your exam board to see notes and past papers."}
      </p>

      {(level === "level-2" || level === "level-3") && (
        <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-accent">
          {level === "level-3" && <Link href="/t-levels" className="hover:underline">Browse T Levels</Link>}
          <Link href="/btecs" className="hover:underline">Browse BTECs</Link>
        </div>
      )}
      <div className="mt-8">
        <SubjectBoardSelector
          level={level}
          levelHref={`/${level}`}
          subjects={mainSubjects}
        />
      </div>
      {otherSubjects.length > 0 && (
        <section id="other-subjects" className="scroll-mt-32 mt-10" aria-labelledby="other-subjects-heading">
          <h2 id="other-subjects-heading" className="text-xl font-bold text-foreground">Other Subjects (Past Papers only)</h2>
          <p className="mt-1 mb-5 text-sm text-secondary">Choose a subject and exam board to open its past papers.</p>
          <SubjectBoardSelector level={level} levelHref={`/${level}`} subjects={otherSubjects} pastPapersOnly />
        </section>
      )}
    </div>
  );
}
