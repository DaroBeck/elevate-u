import { ArrowRight, LibraryBig } from "lucide-react";
import Link from "next/link";
import { deskHref, libraryHref } from "@/lib/deskNavigation";
import type { Metadata } from "next";
import { SearchResults } from "@/components/search/SearchResults";

export const metadata: Metadata = {
  title: "Search Subjects | ElevateU",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <div className="mb-2 flex flex-wrap gap-x-4 text-sm font-semibold text-accent"><Link href={libraryHref} className="flex min-h-11 items-center gap-2 hover:underline"><LibraryBig size={16} aria-hidden="true" /> Back to the Library</Link><Link href={deskHref} className="flex min-h-11 items-center gap-1 hover:underline">My Desk <ArrowRight size={15} aria-hidden="true" /></Link></div>
      <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Find your subject
      </h1>
      <p className="mt-2 text-sm text-secondary sm:text-base">
        Open the exact course for your board. You can add it to My Desk from its course page.
      </p>

      <div className="mt-8">
        {/* Keyed by the query so a repeat search from the header (which
            navigates to /search?q=... again) remounts with fresh state
            instead of showing the previous results. */}
        <SearchResults key={q ?? ""} initialQuery={q ?? ""} />
      </div>
    </div>
  );
}
