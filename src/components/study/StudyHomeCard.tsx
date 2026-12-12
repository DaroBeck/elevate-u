"use client";

import Link from "next/link";
import { ArrowRight, Bookmark, NotebookPen } from "lucide-react";
import { studyResumeHref } from "@/lib/studyWorkspace";
import { useStudy } from "./studyStorage";

export function StudyHomeCard() {
  const latest = useStudy().recent[0];
  return (
    <section aria-labelledby="your-study-space" className="mx-auto w-full max-w-6xl px-4 pb-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-5 sm:p-6">
        <div>
          <h2 id="your-study-space" className="text-lg font-bold">Your study space</h2>
          <p className="mt-1 text-sm text-secondary">{latest ? latest.subject.name + " · " + latest.label : "Save your subjects and keep track of what you want to retry. No account needed."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {latest && <Link className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent/15 px-3 text-sm font-semibold text-accent hover:underline" href={studyResumeHref(latest.subject, latest)}>Resume <ArrowRight className="size-4" aria-hidden="true" /></Link>}
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium" href="/my-subjects"><Bookmark className="size-4" aria-hidden="true" /> My Subjects</Link>
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium" href="/mistake-bank"><NotebookPen className="size-4" aria-hidden="true" /> Mistake Bank</Link>
        </div>
      </div>
    </section>
  );
}
