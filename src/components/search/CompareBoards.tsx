"use client";

import Link from "next/link";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { useEffect, useState } from "react";
import type { ComparedRoute } from "@/lib/discoveryCode";

function CourseColumn({ courses, selection, onChange, number }: {
  courses: ComparedRoute[]; selection: number; onChange: (index:number)=>void; number:number;
}) {
  const choices = courses.flatMap(course => course.variants.length
    ? course.variants.map(variant => ({course,variant:variant as ComparedRoute["variants"][number] | undefined}))
    : [{course,variant:undefined}]);
  const value = Math.min(selection,choices.length-1);
  const picked = choices[value];
  if (!picked) return null;
  const {course,variant} = picked;
  return <section className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3 text-sm break-words">
    <label className="block text-xs font-bold">
      Course {number}
      <select aria-label={"Course " + number} value={value} onChange={e => onChange(Number(e.target.value))}
        className="mt-1 block min-h-11 w-full rounded-md border border-[var(--surface-border)] bg-primary px-2 text-sm">
        {choices.map(({course,variant},i) => <option value={i} key={i}>{[course.level, course.board, variant?.name ?? course.subject, variant?.code].filter(Boolean).join(" · ")}</option>)}
      </select>
    </label>
    {variant ? <>
      <h3 className="mt-3 font-bold">{course.level} · {course.board} · {variant.code}</h3>
      <p className="mt-1 text-secondary">{variant.summary}</p>
      {variant.assessments.length > 0 && <><h4 className="mt-3 font-semibold">Assessment</h4>
        <ul className="mt-1 list-disc space-y-1 pl-4 text-secondary">{variant.assessments.map((a,i) => <li key={i}>{[a.label,a.code,a.minutes && a.minutes+" min",a.weight].filter(Boolean).join(" · ")}</li>)}</ul></>}
      {variant.requirements.length > 0 && <><h4 className="mt-3 font-semibold">Requirements</h4>
        <dl className="mt-1 space-y-2 text-secondary">{variant.requirements.map(({label,text},i) => <div key={i}><dt className="font-semibold">{label}</dt><dd>{text}</dd></div>)}</dl></>}
    </> : <p className="mt-3 text-secondary">Assessment details haven’t been confirmed for this course.</p>}
    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 text-xs font-semibold text-accent">
      <Link href={course.path} className="underline">Subject page</Link>
      {course.shortcuts.map(({label,href},i) => <DocumentLink key={i} href={label === "Course overview" && variant ? href + "&specCode=" + encodeURIComponent(variant.code) : href} className="underline">{label}</DocumentLink>)}
    </div>
  </section>;
}

function BoardRows({ level, slug, subject }: { level: string; slug: string; subject: string }) {
  const [courses,setCourses] = useState<ComparedRoute[] | null>();
  const [left,setLeft] = useState(0);
  const [right,setRight] = useState(1);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/search/discovery?" + new URLSearchParams({level,subject:slug}),{signal:controller.signal})
      .then(async r => r.ok ? await r.json() as ComparedRoute[] : null)
      .then(data => {
        if (controller.signal.aborted) return;
        setCourses(data);
        if (data?.length) {
          const first = data[0];
          const related = data.findIndex(course => course.board === first.board && (course.level !== first.level || course.subject !== first.subject));
          if (related > 0) setRight(data.slice(0, related).reduce((n, c) => n + Math.max(c.variants.length, 1), 0));
          else if (first.variants.length > 1) setRight(1);
          else if (data.length > 1) setRight(1);
        }
      })
      .catch(() => { if (!controller.signal.aborted) setCourses(null); });
    return () => controller.abort();
  },[level,slug]);
  if (courses === undefined) return <p role="status" className="mt-3 text-sm text-secondary">Loading course details…</p>;
  if (courses === null) return <p role="status" className="mt-3 text-sm text-secondary">Couldn’t load course details. Use the subject links above.</p>;
  if (courses.length === 0) return null;
  const count = courses.reduce((total,c) => total + Math.max(c.variants.length,1),0);
  return <div className="mt-3">
    <p className="mb-2 text-xs text-secondary">{count > 1 ? "Compare how each route is assessed, including papers and coursework. Use the route your school enters you for." : "Only one route is listed for this subject."}</p>
    <div aria-label={subject + " course comparison"} className="grid gap-3 sm:grid-cols-2">
      <CourseColumn courses={courses} number={1} selection={left} onChange={setLeft} />
      {count > 1 && <CourseColumn courses={courses} number={2} selection={right} onChange={setRight} />}
    </div>
  </div>;
}

export function CompareBoards(props: { level: string; slug: string; subject: string }) {
  const [open,setOpen] = useState(false);
  return <details className="mt-2" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-md px-2 text-sm font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">Compare courses</summary>
    {open && <BoardRows {...props} />}
  </details>;
}
