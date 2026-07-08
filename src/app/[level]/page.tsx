import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SubjectBoardSelector } from "@/components/subjects/SubjectBoardSelector";
import { examBoardsByLevel, levelLabels, type Level } from "@/lib/subjects";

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

  const examBoards = examBoardsByLevel[level];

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
        <SubjectBoardSelector levelHref={`/${level}`} examBoards={examBoards} />
      </div>
    </div>
  );
}
