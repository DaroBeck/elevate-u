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
      <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Find your subject
      </h1>
      <p className="mt-2 text-sm text-secondary sm:text-base">
        Search across every exam level to find notes and past papers for your
        subject.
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
