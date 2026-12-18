import type { Metadata } from "next";
import { ArchiveCatalogue } from "./ArchiveCatalogue";

export const metadata: Metadata = {
  title: "Qualification Archive | ElevateU",
  description: "Browse withdrawn qualifications, see where they ended, and find available historical syllabuses and exam materials.",
};

export default function QualificationArchivePage() {
  return <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
    <header className="max-w-2xl">
      <p className="text-sm font-semibold text-accent">Other qualifications</p>
      <h1 className="brand-underline mt-2 text-4xl font-bold tracking-tight">Qualification Archive</h1>
      <p className="mt-3 text-sm leading-relaxed text-secondary sm:text-base">
        Browse qualifications that are no longer offered in the listed exam system. Older specifications of courses that still run stay on their own Past Papers pages.
        Some historical entries have a syllabus or papers; others have only an official record so far.
      </p>
    </header>
    <ArchiveCatalogue/>
  </div>;
}
