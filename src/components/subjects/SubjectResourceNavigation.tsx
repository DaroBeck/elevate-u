import Link from "next/link";
import { ArchiveReturnLink } from "@/components/subjects/ArchiveReturnLink";
import { ChevronDown, LayoutList } from "lucide-react";
import { contentTypes } from "@/lib/subjectContent";

type ResourceNavigationProps = {
  coursePath: string;
  courseName: string;
  examBoard: string;
  levelLabel: string;
  current: string;
  currentLabel: string;
  ap?: boolean;
};

function ResourceLinks({ coursePath, current, ap }: ResourceNavigationProps) {
  return (
    <nav aria-label="Subject resources" className="space-y-2">
      <ul className="space-y-0.5">
        {contentTypes.map(({ slug, label, icon: Icon }) => {
          const className = "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-secondary transition-colors hover:bg-[var(--surface-strong)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent aria-[current=page]:bg-accent/10 aria-[current=page]:font-semibold aria-[current=page]:text-accent";
          const contents = <>
            <Icon className="size-[17px] shrink-0" aria-hidden="true" />
            <span>{ap && slug === "past-papers" ? "Released assessments" : label}</span>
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
    </nav>
  );
}

export function SubjectResourceNavigation(props: ResourceNavigationProps) {
  const courseSubtitle = props.ap ? props.levelLabel : `${props.examBoard} · ${props.levelLabel}`;
  return (
    <>
      <aside className="sticky top-[7.75rem] hidden max-h-[calc(100dvh-8.75rem)] self-start overflow-y-auto rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 xl:block">
        <Link href={props.coursePath} className="block rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-accent">
          {props.courseName}
          <span className="mt-0.5 block text-xs font-normal text-secondary">{courseSubtitle}</span>
        </Link>
        <p className="mx-2.5 mb-1 mt-3 border-t border-[var(--surface-border)] pt-3 text-xs font-semibold text-secondary">Subject resources</p>
        <ResourceLinks {...props} />
      </aside>
      <details key={props.current} className="group rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] xl:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
          <LayoutList className="size-4 shrink-0 text-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1">Subject resources <span className="ml-1 font-normal text-secondary">· {props.currentLabel}</span></span>
          <ChevronDown className="size-4 shrink-0 text-secondary transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="border-t border-[var(--surface-border)] px-2 py-1.5">
          <ResourceLinks {...props} />
        </div>
      </details>
    </>
  );
}
