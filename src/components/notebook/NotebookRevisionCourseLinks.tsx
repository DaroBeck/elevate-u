"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import { useId, useState } from "react";
import { notebookRevisionCoursePath, notebookRevisionHref } from "@/lib/notebookRevisionReference";
import type { StudySubject } from "@/lib/studyWorkspace";

type Props = {
  subjects: readonly Pick<StudySubject, "path" | "name" | "board" | "level">[];
  activeCourse?: string;
  noteId?: string;
};

export function NotebookRevisionCourseLinks({ subjects, activeCourse, noteId }: Props) {
  const heading = useId();
  const validCourses = [...new Map(subjects.filter(subject => notebookRevisionCoursePath(subject.path))
    .map(subject => [subject.path, subject])).values()];
  const [picked, setPicked] = useState<string>();
  const selected = validCourses.find(subject => subject.path === picked)
    ?? validCourses.find(subject => subject.path === activeCourse) ?? validCourses[0];
  return <section className="print:hidden space-y-3" aria-labelledby={heading}>
    <div>
      <h3 id={heading} className="flex items-center gap-2 text-base font-semibold text-foreground">
        <BookOpen size={17} aria-hidden="true" /> ElevateU Revision Notes
      </h3>
      <p className="mt-1 text-sm text-secondary">Open course notes beside your own. The reader follows your membership.</p>
    </div>
    {selected ? <div className="flex flex-wrap items-end gap-2">
      <label className="grid min-w-0 flex-1 gap-1 text-xs font-semibold text-secondary">
        Course from My Desk
        <select value={selected.path} onChange={event => setPicked(event.target.value)}
          className="min-h-11 min-w-0 w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-sm text-foreground">
          {validCourses.map(subject => <option key={subject.path} value={subject.path}>{subject.name} · {subject.board} · {subject.level}</option>)}
        </select>
      </label>
      <Link prefetch={false} scroll={false} href={notebookRevisionHref({ coursePath: selected.path, noteId })}
        className="inline-flex min-h-11 items-center rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent hover:bg-[var(--surface-strong)]">
        Open reader
      </Link>
    </div> : <p className="text-sm text-secondary">
      Add a subject to <Link className="text-accent underline" href="/hub?view=subjects" prefetch={false}>My Desk</Link>, or choose “Open in My Notebook” from a Revision Notes page.
    </p>}
  </section>;
}
