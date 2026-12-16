import type { Metadata } from "next";
import Link from "next/link";
import { ReportCoursePicker } from "@/components/subjects/ReportCoursePicker";
import { ReportResource } from "@/components/subjects/ReportResource";
import { findSharedPaper } from "@/lib/sharedPaper";
import { isDatabaseConfigured } from "@/lib/prisma";
import { publicReportCourse, publicReportSection } from "@/lib/publicSupport";
import { pastPaperKey } from "@/lib/pastPapers";
import { paperDocuments, paperReportLabel } from "@/lib/resourceInbox";

export const metadata: Metadata = { title: "Report a Resource | ElevateU" };

export default async function ReportResourcePage({ searchParams }: {
  searchParams: Promise<{ course?: string | string[]; section?: string | string[]; paper?: string | string[]; document?: string | string[] }>;
}) {
  const query = await searchParams;
  const course = publicReportCourse(query.course);
  const section = course && typeof query.section === "string" && publicReportSection(query.section) ? query.section : undefined;
  let paper;
  if (course && section === "past-papers" && typeof query.paper === "string" && query.paper.length <= 1300) {
    const { getDisplayPastPapers } = await import("@/lib/pastPapersStore");
    const archive = await getDisplayPastPapers(course.level, course.subject, course.board);
    paper = findSharedPaper(archive?.papers ?? [], query.paper);
  }
  const documents = paper ? paperDocuments(paper).map(({ field, label }) => ({ field, label })) : undefined;
  const initialDocument = typeof query.document === "string" && documents?.some(doc => doc.field === query.document) ? query.document : undefined;

  return <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
    <h1 className="brand-underline text-3xl font-bold sm:text-4xl">Report a resource</h1>
    <p className="mb-6 mt-3 text-secondary">Tell us what’s missing or broken. No account, name or email needed.</p>
    {!course ? <>
      {query.course && <p role="status" className="mb-4 text-sm text-secondary">That course couldn’t be matched. Choose it below to carry on.</p>}
      <ReportCoursePicker />
    </> : <section className="rounded-xl border border-[var(--surface-border)] p-4 sm:p-5" aria-label="Report details">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">{course.label}</h2>
        <Link href="/resource-report" className="hub-link min-h-11">Change course</Link>
      </div>
      {paper && <p className="mb-3 text-sm text-secondary">{paperReportLabel(paper)}{initialDocument && " · " + documents?.find(doc => doc.field === initialDocument)?.label}</p>}
      {query.paper && !paper && <p className="mb-3 text-sm text-secondary">We couldn’t match that paper. You can still include its sitting and code below.</p>}
      <ReportResource key={course.path} inline acceptingSubmissions={isDatabaseConfigured}
        target={{ level: paper?.qualificationLevel ?? course.level, subject: course.subject, board: course.board, section, paperKey: paper && pastPaperKey(paper) }}
        initialItem={paper && paperReportLabel(paper)} initialDocument={initialDocument} documents={documents} />
    </section>}
    <Link href="/contact" className="mt-3 inline-flex min-h-11 items-center font-semibold text-accent underline">Other ways to get in touch</Link>
  </div>;
}
