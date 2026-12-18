import type { Metadata } from "next";
import { archiveDirectoryEntries } from "@/lib/withdrawnQualificationResources";
import { ArchiveCatalogue } from "./ArchiveCatalogue";

export const metadata: Metadata = {
  title: "Qualification Archive | ElevateU",
  description: "Browse withdrawn qualifications, legacy syllabuses and past exam papers.",
};

export default async function QualificationArchivePage({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
  const { category } = await searchParams;
  const directory = archiveDirectoryEntries();
  const initialOpen = typeof category === "string" && directory.some(group => group.id === category) ? category : undefined;
  return <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
    <header className="max-w-2xl">
      <p className="text-sm font-semibold text-accent">Other qualifications</p>
      <h1 className="brand-underline mt-2 text-4xl font-bold tracking-tight">Qualification Archive</h1>
      <p className="mt-3 text-sm leading-relaxed text-secondary sm:text-base">
        Browse withdrawn qualifications and their exam materials. Older specifications usually sit on a course’s Past Papers page. Scottish Higher and Advanced Higher legacy papers are listed separately here; both qualifications still run.
      </p>
    </header>
    <ArchiveCatalogue directory={directory} initialOpen={initialOpen}/>
  </div>;
}
