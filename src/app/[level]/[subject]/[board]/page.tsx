import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  examBoardsByLevel,
  gcseSubjects,
  levelLabels,
  slugify,
  type Level,
} from "@/lib/subjects";

function isLevel(value: string): value is Level {
  return value in levelLabels;
}

function findSubjectBySlug(slug: string) {
  return gcseSubjects.find((subject) => slugify(subject) === slug);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ level: string; subject: string; board: string }>;
}): Promise<Metadata> {
  const { level, subject } = await params;
  if (!isLevel(level)) return {};
  const subjectName = findSubjectBySlug(subject);
  if (!subjectName) return {};
  return { title: `${subjectName} | ${levelLabels[level]} | ElevateU` };
}

export default async function SubjectBoardPage({
  params,
}: {
  params: Promise<{ level: string; subject: string; board: string }>;
}) {
  const { level, subject, board } = await params;
  if (!isLevel(level)) notFound();

  const subjectName = findSubjectBySlug(subject);
  if (!subjectName) notFound();

  const examBoard = examBoardsByLevel[level].find((b) => b.code === board);
  if (!examBoard) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-secondary">
        <Link href={`/${level}`} className="hover:text-foreground">
          {levelLabels[level]}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">{subjectName}</span>
      </nav>

      <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {subjectName} &mdash; {examBoard.name}
      </h1>
      <p className="mt-2 text-sm text-secondary sm:text-base">
        {levelLabels[level]} {subjectName} content for {examBoard.name}.
      </p>

      <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
        <p className="text-sm text-secondary">
          Notes, past papers and courses for this subject are coming soon.
        </p>
      </div>
    </div>
  );
}
