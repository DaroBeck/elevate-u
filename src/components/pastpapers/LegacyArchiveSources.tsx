import type { ArchiveResource } from "@/lib/withdrawnQualificationCatalogue";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { Archive, ArrowUpRight } from "lucide-react";

export function LegacyArchiveSources({ sources, support = [] }: { sources: readonly ArchiveResource[]; support?: readonly ArchiveResource[] }) {
  if (!sources.length && !support.length) return null;
  return <>
    {support.length > 0 && <ul aria-label="Verified legacy specifications and documents" className="mt-2 flex flex-wrap gap-x-4">
      {support.map(resource => <li key={resource.href}>
        <DocumentLink href={resource.href} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent underline">
          {resource.label}<ArrowUpRight className="size-4" aria-hidden="true"/>
        </DocumentLink>
      </li>)}
    </ul>}
    {sources.length > 0 && <details className="mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 text-sm">
    <summary className="cursor-pointer py-1 font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
      <Archive className="mx-1 inline size-4 text-accent" aria-hidden="true"/> Historical source indexes
    </summary>
    <p className="mt-2 text-secondary">These FreeExamPapers indexes can help you locate material. Individual scans may be altered or misfiled; these links are not counted as verified papers.</p>
    <ul className="mt-2 flex flex-wrap gap-x-4">
      {sources.map(source => <li key={source.href}>
        <a href={source.href} className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent underline">
          {source.label}<ArrowUpRight className="size-4 shrink-0" aria-hidden="true"/>
        </a>
      </li>)}
    </ul>
  </details>}
  </>;
}
