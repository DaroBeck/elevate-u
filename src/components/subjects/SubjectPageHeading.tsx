import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { CourseShortcutButton } from "@/components/study/RevisionShortcuts";
import { CourseResourceLink } from "./CourseResourceLink";
import { ChevronRight, GraduationCap } from "lucide-react";

export function SubjectPageHeading({ levelHref, levelLabel, courseHref, courseName, title, description, children, context, resource = false }: {
  levelHref: string;
  levelLabel: string;
  courseHref: string;
  courseName: string;
  title: string;
  description?: string;
  children?: ReactNode;
  context?: ReactNode;
  resource?: boolean;
}) {
  const isResource = resource;
  return (
    <header className="mb-4">
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-secondary">
        <ol className="flex flex-wrap items-center gap-x-1.5">
          <li><Link href={levelHref} className="inline-flex min-h-8 items-center rounded hover:text-foreground">{levelLabel}</Link></li>
          <li className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
            {isResource ? <Suspense fallback={<Link href={courseHref}>{courseName}</Link>}><CourseResourceLink href={courseHref} className="inline-flex min-h-8 items-center rounded hover:text-foreground">{courseName}</CourseResourceLink></Suspense>
              : <span aria-current="page" className="text-foreground">{courseName}</span>}
          </li>
          {isResource && <li className="flex items-center gap-1.5 text-foreground">
            <ChevronRight className="size-3.5 shrink-0 text-secondary" aria-hidden="true"/>
            <span aria-current="page">{title}</span>
          </li>}
        </ol>
      </nav>
      <h1 className="brand-underline break-words text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{title}</h1>
      <div className="relative mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        {isResource && <p className="min-w-0 break-words text-sm font-semibold text-foreground sm:text-base">{courseName}</p>}
        {children}
        <Suspense fallback={null}><CourseShortcutButton courseName={courseName} title={title} /></Suspense>
        <Link href={`/tuition?course=${encodeURIComponent(courseHref)}`} prefetch={false}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--surface-border)] px-3 text-xs font-semibold text-foreground hover:border-accent hover:text-accent">
          <GraduationCap className="size-3.5 text-cap" aria-hidden="true" />Book tuition for this subject
        </Link>
      </div>
      {context}
      {description && <p className="mt-2 text-sm text-secondary">{description}</p>}
    </header>
  );
}
