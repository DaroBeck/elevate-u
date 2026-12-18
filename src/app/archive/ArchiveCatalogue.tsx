"use client";

import Link from "next/link";
import { Archive, ArrowRight, Search } from "lucide-react";
import { useState } from "react";
import { archivedQualifications } from "@/lib/qualificationArchive";
import { matchesArchiveQuery, withdrawalCollections } from "@/lib/withdrawnQualificationCatalogue";

export function ArchiveCatalogue() {
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const standalone = archivedQualifications.filter(item =>
    matchesArchiveQuery(query, [item.title, item.board, item.level, item.code, item.summary]));
  const sections = withdrawalCollections.map(section => ({
    ...section,
    records: section.records.filter(record => matchesArchiveQuery(query, [
      section.title, section.scope, record.title, record.code, record.detail, record.date,
    ])),
  })).filter(section => section.records.length);
  const count = standalone.length + sections.reduce((total, section) => total + section.records.length, 0);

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
    {standalone.map(item => <section key={item.href} className="mt-5 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5">
      <p className="text-xs font-semibold text-secondary">Withdrawn · {item.board} · {item.level} · {item.code}</p>
      <h2 className="mt-2 text-xl font-bold">{item.title}</h2>
      <p className="mt-2 text-sm text-secondary">{item.summary}</p>
      {item.lastAssessment && <p className="mt-2 text-sm">Final assessment: <strong>{item.lastAssessment}</strong></p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-4">
        <Link href={item.href} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent underline">Open archive <ArrowRight className="size-4" aria-hidden="true"/></Link>
        <a href={item.source} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline">Withdrawal notice</a>
      </div>
    </section>)}
    <div className="mt-5 grid gap-3">
      {sections.map(section => <details key={section.id + (searching ? "-search" : "")} id={section.id} open={searching || undefined}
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
            {section.records.map(record => <li key={record.title} className="min-w-0 rounded-lg border border-[var(--surface-border)] px-3 py-2">
              <p className="break-words font-semibold">{record.title}{record.code && <span className="ml-2 whitespace-nowrap text-xs font-medium text-secondary">{record.code}</span>}</p>
              {(record.date || record.detail) && <p className="mt-1 text-xs text-secondary">{[record.date,record.detail].filter(Boolean).join(" · ")}</p>}
              {record.resources?.map(resource => <a key={resource.href} href={resource.href} className="mr-4 inline-flex min-h-11 items-center text-sm font-semibold text-accent underline">{resource.label}</a>)}
              {record.source && <a href={record.source} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline">Official record</a>}
            </li>)}
          </ul>
          <div className="mt-2 flex flex-wrap gap-x-4">
            {section.sources.map(source => <a key={source.href} href={source.href} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline">{source.label}</a>)}
          </div>
        </div>
      </details>)}
    </div>
  </>;
}
