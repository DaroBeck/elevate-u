import { auth } from "@clerk/nextjs/server";
import { ArrowRight, LibraryBig } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LibraryCourseBrowser } from "@/components/study/LibraryCourseBrowser";
import { isClerkConfigured } from "@/lib/clerk";
import { deskHref } from "@/lib/deskNavigation";
import { qualificationArchivePath } from "@/lib/qualificationArchive";
import { BookShelf } from "@/components/shared/BookShelf";

export const metadata: Metadata = { title: "Course Library | ElevateU", description: "Browse by qualification, exact exam board or specification code." };

export default async function CourseLibrary() {
  const userId = (isClerkConfigured ? (await auth()).userId : null) ?? "visitor";
  return <div className="academia mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
    <section className="academia-plate relative overflow-hidden rounded-2xl border border-[var(--surface-border)] p-5 sm:p-8" aria-labelledby="library-title">
      <BookShelf books={34} className="absolute bottom-0 right-6 hidden h-28 w-[22rem] opacity-80 md:flex" />
      <div className="relative flex flex-wrap justify-between gap-4 md:pb-10">
        <div className="min-w-0">
          <p className="academia-eyebrow flex items-center gap-2 text-sm"><LibraryBig size={17} aria-hidden="true" /> ElevateU</p>
          <h1 id="library-title" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">The Library</h1>
          <p className="mt-2 max-w-xl text-sm text-secondary sm:text-base">Every qualification, board and specification on one set of shelves. Find your course, open its papers and notes, and keep it on your desk.</p>
        </div>
        <Link href={deskHref} className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-[var(--surface-border-strong)] bg-primary-light px-4 text-sm font-semibold text-accent hover:underline">Back to my desk <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    </section>
    <LibraryCourseBrowser userId={userId} />
    <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-[var(--surface-border)] pt-3 text-sm">
      <Link href={qualificationArchivePath} className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">Visit the qualification archive</Link>
      <Link href="/suggestions#suggest-qualification" className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">Suggest a qualification</Link>
    </div>
  </div>;
}
