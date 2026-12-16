"use client";

import { CourseResourceLink as Link } from "./CourseResourceLink";
import { useRef, type KeyboardEvent } from "react";
import { AccessBadge } from "@/components/subjects/AccessBadge";
import { ArchiveReturnLink } from "@/components/subjects/ArchiveReturnLink";
import { BarChart3, ChevronUp, LayoutList, SlidersHorizontal } from "lucide-react";
import { contentTypes, gradeBoundariesContentType } from "@/lib/subjectContent";
import { resourceAccessByContent, resourceAccessLabels, resourceAccessMetals } from "@/lib/resourceAccess";

const navLink = "flex min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium leading-snug text-secondary transition-colors hover:bg-[var(--surface-strong)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent aria-[current=page]:bg-accent/10 aria-[current=page]:font-semibold aria-[current=page]:text-accent";

type ResourceNavigationProps = {
  coursePath: string;
  courseName: string;
  examBoard: string;
  levelLabel: string;
  current: string;
  currentLabel: string;
  ap?: boolean;
  hasArchiveFilters?: boolean;
};

function ResourceLinks({ coursePath, current, ap }: ResourceNavigationProps) {
  return (
    <nav aria-label="Subject resources" className="space-y-2">
      <ul className="space-y-0.5">
        {contentTypes.map(({ slug, label, icon: Icon }) => {
          const access = resourceAccessByContent[slug]?.access ?? "public";
          const className = navLink;
          const contents = <>
            <Icon className="size-[17px] shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block break-words">{ap && slug === "past-papers" ? "Released assessments" : label}</span>
              {access !== "public" && <span className="mt-1 block">
                <AccessBadge access={access} label={resourceAccessMetals[access]} />
                <span className="sr-only"> Planned access: {resourceAccessLabels[access]}.</span>
              </span>}
            </span>
          </>;
          return (
            <li key={slug}>
              {slug === "past-papers" && slug !== current ? (
                <ArchiveReturnLink coursePath={coursePath} className={className}>{contents}</ArchiveReturnLink>
              ) : (
                <Link href={`${coursePath}/${slug}`} prefetch={false} aria-current={slug === current ? "page" : undefined} className={className}>{contents}</Link>
              )}
            </li>
          );
        })}
      </ul>
      <div className="border-t border-[var(--surface-border)] pt-1">
        <Link href={coursePath + "/grade-boundaries"} prefetch={false}
          className={navLink} aria-current={current === gradeBoundariesContentType.slug ? "page" : undefined}>
          <BarChart3 className="size-[17px] shrink-0" aria-hidden="true" /> Grade Boundaries
        </Link>
      </div>
    </nav>
  );
}

export function SubjectResourceNavigation(props: ResourceNavigationProps) {
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const hasArchiveFilters = props.current === "past-papers" && props.hasArchiveFilters;
  const courseSubtitle = props.ap ? props.levelLabel : `${props.examBoard} · ${props.levelLabel}`;

  function dismiss(event: KeyboardEvent) {
    if (event.key !== "Escape" || !details.current?.open) return;
    event.preventDefault();
    details.current.open = false;
    trigger.current?.focus();
  }

  return (
    <>
      <aside className="sticky top-[7.75rem] hidden max-h-[calc(100dvh-8.75rem)] self-start overflow-y-auto rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 xl:block">
        <Link href={props.coursePath + "?overview=1"} className="block break-words rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-accent">
          {props.courseName}
          <span className="mt-0.5 block text-xs font-normal text-secondary">{courseSubtitle}</span>
        </Link>
        <p className="mx-2.5 mb-1 mt-3 border-t border-[var(--surface-border)] pt-3 text-xs font-semibold text-secondary">Subject resources</p>
        <ResourceLinks {...props} />
      </aside>

      <div data-subject-resource-bar onKeyDown={dismiss} className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--surface-border)] bg-primary-light px-2 pt-1.5 pb-[max(.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_18px_rgba(0,0,0,.12)] xl:hidden">
        <div className="relative mx-auto flex max-w-2xl items-end gap-1.5">
          <details key={props.current} ref={details} className="group min-w-0 flex-1">
            <summary ref={trigger} aria-label={`Subject resources, current page: ${props.currentLabel}`} className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
              <LayoutList className="size-4 shrink-0 text-accent" aria-hidden="true" />
              <span className="min-w-0 flex-1 break-words">
                <span className="block truncate">{props.currentLabel}</span><span className="block truncate text-xs font-normal text-secondary">Subject resources · {props.courseName}</span>
              </span>
              <ChevronUp className="size-4 shrink-0 text-secondary transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="absolute inset-x-0 bottom-full mb-2 max-h-[min(58dvh,29rem)] overflow-y-auto overscroll-contain rounded-xl border border-[var(--surface-border)] bg-primary-light px-2 py-1.5 shadow-xl"
              onClick={event => {
                if (event.target instanceof Element && event.target.closest("a") && details.current) details.current.open = false;
              }}>
              <Link href={props.coursePath + "?overview=1"} className="block break-words rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-accent">
                {props.courseName} · {courseSubtitle}
                <span className="mt-0.5 block text-xs font-normal text-secondary">Open Course Overview</span>
              </Link>
              <ResourceLinks {...props} />
            </div>
          </details>
          {hasArchiveFilters && <a href="#paper-filters" onClick={() => { if (details.current) details.current.open = false; }}
            className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--surface-border)] px-2 text-xs font-semibold text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-accent">
            <SlidersHorizontal className="size-4 shrink-0 text-accent" aria-hidden="true" /> Paper filters
          </a>}
        </div>
      </div>
    </>
  );
}
