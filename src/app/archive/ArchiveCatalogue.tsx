"use client";

import Link from "next/link";
import { Archive, ArrowRight, Search } from "lucide-react";
import { useState } from "react";
import type { ArchiveDirectory } from "@/lib/withdrawnQualificationResources";
import { matchesArchiveQuery } from "@/lib/withdrawnQualificationCatalogue";

export function ArchiveCatalogue({ directory, initialOpen }: { directory: ArchiveDirectory; initialOpen?: string }) {
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const sections = directory.map(section => ({
    ...section,
    records: section.records.filter(record => matchesArchiveQuery(query, [
      section.title, section.scope, record.title, record.code, record.detail, record.date,
    ])),
  })).filter(section => section.records.length);
  const count = sections.reduce((total, section) => total + section.records.length, 0);

  return <>
    <div className="mt-6 max-w-xl">
      <label htmlFor="qualification-archive-search" className="text-sm font-semibold">Find a withdrawn qualification</label>
      <div className="relative mt-2">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-secondary"/>
        <input id="qualification-archive-search" type="search" value={query} onChange={event => setQuery(event.target.value)}
          placeholder="Search by title or code, e.g. Pre-U or 6989"
          className="min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] py-2 pl-10 pr-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"/>
      </div>
      <p role="status" className="mt-2 text-sm text-secondary">{count} {count === 1 ? "entry" : "entries"}</p>
    </div>
    {!count && <p className="mt-5 rounded-xl border border-[var(--surface-border)] p-4 text-secondary">No results. Try a shorter name or the qualification code.</p>}
    <div className="mt-5 grid gap-3">
      {sections.map(section => <details key={section.id + (searching ? "-search" : "")} id={section.id} open={searching || section.id === initialOpen || undefined}
        className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]">
        <summary className="cursor-pointer rounded-2xl px-4 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:px-5">
          <Archive aria-hidden="true" className="mx-1 inline size-4 text-accent"/>
          <span className="font-bold">{section.title}</span>
          <span className="ml-2 whitespace-nowrap text-xs text-secondary">({section.records.length})</span>
          <span className="ml-6 block pt-1 text-xs text-secondary">{section.scope}</span>
        </summary>
        <div className="border-t border-[var(--surface-border)] px-4 py-3 sm:px-5">
          <p className="text-sm text-secondary">{section.summary}</p>
          {section.id === "aea" && <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline" href="/level-3/aea-mathematics/edexcel">Current AEA Mathematics (9811)</Link>}
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {section.records.map(record => <li key={record.subject} className="min-w-0">
              <Link href={`/archive/${section.id}/${record.subject}/resources`} prefetch={false}
                className="group flex h-full min-h-14 items-center justify-between gap-3 rounded-xl border border-[var(--surface-border)] px-3 py-2 hover:bg-accent/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                <span className="min-w-0">
                  <span className="break-words font-semibold group-hover:underline">{record.title}</span>
                  {record.code && <span className="ml-2 whitespace-nowrap text-xs text-secondary">{record.code}</span>}
                  {record.date && <span className="mt-0.5 block text-xs text-secondary">{record.date}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-accent">
                  <span className="sr-only sm:not-sr-only">Resources</span><ArrowRight className="size-4" aria-hidden="true"/>
                </span>
              </Link>
            </li>)}
          </ul>
        </div>
      </details>)}
    </div>
  </>;
}
