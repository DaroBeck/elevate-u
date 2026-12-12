"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useEffect, useState } from "react";
import type { StudySubject } from "@/lib/studyWorkspace";
import { recordStudyVisit, toggleStudySubject, useStudy } from "./studyStorage";

export function SubjectStudyActions({ subject, label }: { subject: StudySubject; label: string }) {
  const [error, setError] = useState(false);
  const { path, name, level, board } = subject;
  const pinned = useStudy().subjects.some(s => s.path === path);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("attempt") && !params.has("item")) recordStudyVisit({ path, name, level, board }, window.location.pathname + window.location.search, label);
  }, [path, name, level, board, label]);
  return (
    <div>
      <button type="button" aria-pressed={pinned} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-sm font-semibold text-foreground hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        onClick={() => setError(!toggleStudySubject(subject))}>
        {pinned ? <BookmarkCheck aria-hidden="true" className="size-4 text-accent" /> : <Bookmark aria-hidden="true" className="size-4 text-accent" />}
        {pinned ? "Pinned" : "Pin to My Subjects"}
      </button>
      {error && <p role="status" className="mt-1 text-xs text-secondary">This browser couldn’t save that change.</p>}
    </div>
  );
}
