import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import { getExamEdition, pilotArchive } from "@/lib/examDesk";
import { getPastPapers } from "@/lib/paperCatalog";
import { InteractiveExamDesk } from "@/components/pastpapers/InteractiveExamDesk";

export const metadata: Metadata = { title: "Interactive Exam Desk | ElevateU", robots: { index: false, follow: false } };

export default async function ExamDeskPage({ params }: { params: Promise<{ edition: string }> }) {
  const { edition } = await params;
  const exam = getExamEdition(edition);
  if (!exam) notFound();
  if (!isClerkConfigured) {
    return (
      <section className="mx-auto my-16 max-w-lg rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-7">
        <h1 className="text-2xl font-bold">Interactive Exam Desk</h1>
        <p className="mt-3 text-secondary">This desk requires a signed-in account. Sign-in isn’t available on this deployment.</p>
        <Link className="mt-5 inline-block font-semibold text-accent hover:underline" href={pilotArchive}>Back to the free past papers</Link>
      </section>
    );
  }
  // This server check must stay here. No localStorage flag unlocks this route.
  const { userId } = await auth.protect();
  const rows = getPastPapers("igcse", "biology", "cambridge")?.papers.filter(paper => paper.questionPaper === exam.source && paper.code === exam.code && (paper.maxMarks === undefined || paper.maxMarks === exam.marks)) ?? [];
  return <InteractiveExamDesk exam={exam} accountKey={userId} archivePaper={rows.length === 1 ? { ...rows[0], maxMarks: exam.marks } : undefined} />;
}
