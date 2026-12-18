import { auth } from "@clerk/nextjs/server";
import { ArrowRight, BookOpen, LibraryBig, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DeskCoursePicker } from "@/components/study/DeskCoursePicker";
import { isClerkConfigured } from "@/lib/clerk";
import { deskHref } from "@/lib/deskNavigation";
import { qualificationArchivePath } from "@/lib/qualificationArchive";
import { levelLabels, type Level } from "@/lib/subjects";

export const metadata: Metadata = { title: "Course Library | ElevateU", description: "Browse by qualification, exact exam board or specification code." };

const shelves: { label: string; levels: readonly Level[] }[] = [
  { label: "Secondary", levels: ["gcse","igcse","o-level"] },
  { label: "Sixth form and international", levels: ["as-level","a-level","ib","ap"] },
  { label: "Other qualifications", levels: ["level-2","level-3"] },
];

export default async function CourseLibrary() {
  const userId = (isClerkConfigured ? (await auth()).userId : null) ?? "visitor";
  return <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
    <section className="relative rounded-2xl border border-[var(--surface-border)] bg-[var(--site-feature)] p-5 sm:p-8" aria-labelledby="library-title">
      <div className="flex flex-wrap justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-accent"><LibraryBig size={17} aria-hidden="true" /> ElevateU</p>
          <h1 id="library-title" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">The Library</h1>
          <p className="mt-2 max-w-xl text-sm text-secondary sm:text-base">Find your course and open its resources. Add it to My Desk if you want to keep it handy.</p>
        </div>
        <Link href={deskHref} className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-[var(--surface-border-strong)] bg-primary-light px-4 text-sm font-semibold text-accent hover:underline">Back to my desk <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <form action="/search" method="get" role="search" aria-label="Search the course library" className="mt-6 max-w-xl">
        <label htmlFor="library-course" className="text-sm font-semibold">Subject, exam board or code</label>
        <div className="mt-2 flex gap-2">
          <input id="library-course" type="search" name="q" required maxLength={100} placeholder="e.g. Biology or 8461" className="min-h-11 w-0 flex-1 rounded-lg border border-[var(--surface-border-strong)] bg-primary-light px-3 text-base placeholder:text-secondary focus-visible:outline-2 focus-visible:outline-accent" />
          <button className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-[var(--site-action)] px-3 text-sm font-bold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"><Search size={16} aria-hidden="true" /> Search</button>
        </div>
      </form>
    </section>
    <section aria-labelledby="browse-qualifications">
      <h2 id="browse-qualifications" className="text-2xl font-bold tracking-tight">Browse by qualification</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {shelves.map(shelf => <section key={shelf.label} className="rounded-xl border border-[var(--surface-border)] bg-primary-light p-4">
          <h3 className="mb-2 text-sm font-bold text-secondary">{shelf.label}</h3>
          <ul className="grid gap-2">
            {shelf.levels.map(level => <li key={level}><Link href={`/${level}`} className="flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 font-semibold hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">
              <BookOpen size={16} className="shrink-0 text-accent" aria-hidden="true" /><span className="flex-1">{levelLabels[level]}</span><ArrowRight size={15} className="shrink-0 text-accent" aria-hidden="true" />
            </Link></li>)}
          </ul>
        </section>)}
      </div>
    </section>
    <section className="grid items-start gap-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-5" aria-labelledby="library-quick-add">
      <div><h2 id="library-quick-add" className="font-bold">Already know your course?</h2><p className="mt-1 text-sm text-secondary">Choose the exact board, tier or format and add it without opening the course page.</p></div>
      <DeskCoursePicker userId={userId} />
    </section>
    <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-[var(--surface-border)] pt-3 text-sm">
      <Link href={qualificationArchivePath} className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">Visit the qualification archive</Link>
      <Link href="/suggestions#suggest-qualification" className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">Suggest a qualification</Link>
    </div>
  </div>;
}
