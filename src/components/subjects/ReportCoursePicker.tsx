"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { levelLabels } from "@/lib/subjects";
import { matchingPickerBoards, type CoursePickerSubject } from "@/lib/studyCoursePicker";

export function ReportCoursePicker() {
  const [query, setQuery] = useState("");
  const [courses, setCourses] = useState<CoursePickerSubject[]>();
  const [failed, setFailed] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (!shouldLoad) return;
    const controller = new AbortController();
    fetch("/api/hub/course-picker", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const rows: CoursePickerSubject[] = await response.json();
      if (!controller.signal.aborted) { setCourses(rows); setFailed(false); }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [shouldLoad]);

  const search = query.trim();
  const matches = search.length >= 2
    ? courses?.flatMap(course => matchingPickerBoards(course, search).map(board => ({ course, board }))).slice(0, 21)
    : undefined;
  return (
    <section aria-labelledby="report-course-heading" className="rounded-xl border border-[var(--surface-border)] p-4 sm:p-5">
      <h2 id="report-course-heading" className="text-lg font-bold">Choose the affected course</h2>
      <label className="mt-3 block text-sm font-semibold">Subject, exam board or course code
        <input type="search" value={query} maxLength={80} placeholder="e.g. AQA GCSE Biology or 8461" onChange={event => {
          setQuery(event.target.value);
          if (event.target.value.trim().length >= 2) setShouldLoad(true);
        }} className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--surface-border-strong)] bg-primary px-3 text-base focus-visible:outline-2 focus-visible:outline-accent" />
      </label>
      {search.length >= 2 && <p role="status" className="mt-2 text-sm text-secondary">
        {failed ? "The picker couldn’t load. Use Find your subject below." : !matches ? "Finding courses…" : matches.length === 0 ?
          "No matching courses. Try a shorter search." : matches.length > 20 ? "Showing the first 20 matches. Add a board or course code to narrow the list." :
          `${matches.length} ${matches.length === 1 ? "course" : "courses"} found.`}
      </p>}
      {!!matches?.length && <ul className="mt-2 divide-y divide-[var(--surface-border)]">
        {matches.slice(0, 20).map(({course, board}) => {
          const path = `/${course.level}/${course.slug}/${board.code}`;
          return <li key={path}><Link prefetch={false} href={"/resource-report?" + new URLSearchParams({course: path})}
            className="flex min-h-11 flex-wrap items-center gap-x-2 py-2 underline-offset-4 hover:text-accent hover:underline">
            <span className="font-semibold">{course.label}</span>
            <span className="text-sm text-secondary">{[levelLabels[course.level], board.name, board.specifications[0]?.code].filter(Boolean).join(" · ")}</span>
          </Link></li>;
        })}
      </ul>}
      <p className="mt-3 text-sm text-secondary">Or <Link href="/search" className="font-semibold text-accent underline">find your subject</Link> and use its Report a resource button.</p>
    </section>
  );
}
