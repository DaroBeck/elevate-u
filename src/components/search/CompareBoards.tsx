"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCourseAvailability } from "@/components/hub/courseAvailability";
import { courseAvailabilityLabel, type CoursePickerSubject } from "@/lib/studyCoursePicker";
import { studyFormatLabels } from "@/lib/studySubjectDefaults";

function BoardRows({ level, slug, subject }: { level: string; slug: string; subject: string }) {
  const [data, setData] = useState<CoursePickerSubject | null>();
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/hub/course-picker?" + new URLSearchParams({ level, subject: slug }), { signal: controller.signal })
      .then(async res => res.ok ? (await res.json() as CoursePickerSubject[]).find(row => row.slug === slug) ?? null : null)
      .catch(() => null).then(row => { if (!controller.signal.aborted) setData(row); });
    return () => controller.abort();
  }, [level, slug]);
  const courses = data?.boards.map(b => ({ name: subject, level, board: b.name, path: `/${level}/${slug}/${b.code}` })) ?? [];
  const availability = useCourseAvailability(courses);
  if (data === undefined) return <p role="status" className="mt-3 text-sm text-secondary">Loading board details…</p>;
  if (!data) return <p role="status" className="mt-3 text-sm text-secondary">Couldn’t load board details. The subject links above still work.</p>;
  return <ul aria-label={`${subject} exam boards`} className="mt-3 grid gap-2 sm:grid-cols-2">
    {data.boards.map((b, index) => {
      const course = courses[index];
      const resources = availability[course.path];
      const variants = [...(resources?.defaultOptions?.tiers ?? []), ...(resources?.defaultOptions?.formats.map(f => studyFormatLabels[f]) ?? [])];
      return <li key={b.code} className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3 text-sm break-words">
        <Link href={course.path} className="font-semibold text-accent hover:underline">{b.name}</Link>
        <p className="mt-1 text-secondary">{b.specifications.length ? b.specifications.map(s => s.code).join(" · ") : "Qualification code not confirmed"}</p>
        <ul className="mt-1 text-xs text-secondary">{b.specifications.map(s => <li key={s.code}>{s.name}</li>)}</ul>
        {variants.length > 0 && <p className="mt-1 text-xs text-secondary">Archive filters: {variants.join(" · ")}</p>}
        <p className="mt-1 text-xs text-secondary">{courseAvailabilityLabel(resources)}</p>
      </li>;
    })}
  </ul>;
}

export function CompareBoards(props: { level: string; slug: string; subject: string }) {
  const [open, setOpen] = useState(false);
  return <details className="mt-2" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-md px-2 text-sm font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">Compare exam boards</summary>
    {open && <BoardRows {...props} />}
  </details>;
}
