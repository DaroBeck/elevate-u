"use client";

import Link from "next/link";
import { ArrowRight, BookmarkMinus } from "lucide-react";
import { useState } from "react";
import { studyResumeHref } from "@/lib/studyWorkspace";
import { toggleStudySubject, useStudy } from "./studyStorage";

export function MySubjects() {
  const { subjects, recent } = useStudy();
  const latest = recent[0];
  const [status, setStatus] = useState("");
  return (
    <div className="mt-7 space-y-8">
      {latest && (
        <section aria-labelledby="resume-subject" className="rounded-2xl border border-accent/35 bg-accent/8 p-5 sm:p-6">
          <h2 id="resume-subject" className="text-lg font-bold">Resume</h2>
          <p className="mt-1 font-semibold">{latest.subject.name} · {latest.subject.level} · {latest.subject.board}</p>
          <Link href={studyResumeHref(latest.subject, latest)} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent/15 px-3 text-sm font-semibold text-accent hover:underline">
            Continue {latest.label} <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      )}
      <section aria-labelledby="pinned-subjects">
        <h2 id="pinned-subjects" className="text-lg font-bold">Pinned subjects</h2>
        {subjects.length ? (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {subjects.map(s => {
              const previous = recent.find(v => v.subject.path === s.path);
              return (
                <li key={s.path} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
                  <Link href={s.path} className="font-semibold hover:text-accent hover:underline">{s.name}</Link>
                  <p className="mt-1 text-sm text-secondary">{s.level} · {s.board}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <Link className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline" href={studyResumeHref(s, previous)}>
                      {previous ? "Resume " + previous.label : "Open subject"}
                    </Link>
                    <button type="button" aria-label={"Unpin " + s.name} className="flex min-h-11 items-center gap-1.5 px-2 text-xs text-secondary hover:text-foreground"
                      onClick={() => setStatus(toggleStudySubject(s) ? s.name + " unpinned." : "This browser couldn’t save that change.")}>
                      <BookmarkMinus aria-hidden="true" className="size-4" /> Unpin
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-5">
            <p className="text-sm text-secondary">Choose a subject and exam board, then tap <strong>Pin to My Subjects</strong>.</p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-accent">
              <Link href="/gcse">Browse GCSE</Link><Link href="/igcse">Browse IGCSE</Link><Link href="/a-level">Browse A Level</Link>
            </div>
          </div>
        )}
        <p aria-live="polite" className="mt-2 text-sm text-secondary">{status}</p>
      </section>
    </div>
  );
}
