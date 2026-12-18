import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { archivedQualifications } from "@/lib/qualificationArchive";

export const metadata: Metadata = {
  title: "Qualification Archive | ElevateU",
  description: "Browse withdrawn qualifications and find available specifications and past exam materials.",
};

export default function QualificationArchivePage() {
  return <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
    <header className="max-w-2xl">
      <p className="text-sm font-semibold text-accent">Other qualifications</p>
      <h1 className="brand-underline mt-2 text-4xl font-bold tracking-tight">Qualification Archive</h1>
      <p className="mt-3 text-sm leading-relaxed text-secondary sm:text-base">Find specifications and past exam materials for qualifications that are no longer offered, across exam levels. Older papers for courses that are still offered stay on their own Past Papers pages.</p>
    </header>
    <ul aria-label="Withdrawn qualifications" className="mt-7 grid gap-3 sm:grid-cols-2">
      {archivedQualifications.map(item => <li key={item.href} className="flex min-w-0 flex-col rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full border border-[var(--surface-border)] px-2.5 py-1 text-secondary">Withdrawn</span>
          <span>{item.board} · {item.level} · {item.code}</span>
        </div>
        <h2 className="mt-3 break-words text-xl font-bold">{item.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-secondary">{item.summary}</p>
        {item.lastAssessment && <p className="mt-2 text-sm">Final assessment: <strong>{item.lastAssessment}</strong></p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3">
          <Link href={item.href} aria-label={"Open " + item.title + " archive"} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 text-sm font-semibold text-accent hover:bg-accent/20">
            Open archive <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <a href={item.source} aria-label={item.board+" withdrawal notice for "+item.title} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline">Withdrawal notice</a>
        </div>
      </li>)}
    </ul>
  </div>;
}
