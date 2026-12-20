"use client";

import { RecentlyOpened } from "./RecentlyOpened";
import { CompareBoards } from "./CompareBoards";
import { Search } from "lucide-react";
import Link from "next/link";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { useEffect, useMemo, useState } from "react";
import {
  allSubjectsForLevel,
  examBoardsFor,
  level2MenuSubjects,
  level3MenuSubjects,
  levelLabels,
  slugify,
  subjectDisplayLabel,
  type Level,
} from "@/lib/subjects";

import { discoveryCode, type DiscoveryCodeResult } from "@/lib/discoveryCode";

type SearchEntry = {
  level: Level;
  subject: string;
  label: string;
  // Set for the board-baked Level 2/3 entries, which link straight to one
  // board page instead of offering a board choice.
  directHref?: string;
};

const SEARCHABLE_LEVELS: Level[] = [
  "gcse",
  "igcse",
  "o-level",
  "as-level",
  "a-level",
  "ib",
  "ap",
  "national-5",
  "higher",
  "advanced-higher",
];

// Every subject at every level, plus the fixed Level 2/3 entries (whose
// labels carry their board names — so "FSMQ" and "AQA Further Maths" are
// searchable as typed).
const searchIndex: SearchEntry[] = [
  ...SEARCHABLE_LEVELS.flatMap((level) =>
    allSubjectsForLevel(level).map((subject) => ({
      level,
      subject,
      label: subjectDisplayLabel(level, subject),
      // AP has a single (hidden) board, so link straight to the subject page.
      ...(level === "ap"
        ? { directHref: `/ap/${slugify(subject)}/collegeboard` }
        : {}),
    })),
  ),
  ...level2MenuSubjects.map((entry) => ({
    level: "level-2" as Level,
    subject: entry.subject,
    label: entry.label,
    directHref: `/level-2/${slugify(entry.subject)}/${entry.boardCode}`,
  })),
  ...level3MenuSubjects.map((entry) => ({
    level: "level-3" as Level,
    subject: entry.subject,
    label: entry.label,
    directHref: `/level-3/${slugify(entry.subject)}/${entry.boardCode}`,
  })),
];

const MAX_RESULTS = 50;

export function SearchResults({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);

  const code = discoveryCode(query);
  const [codeResult, setCodeResult] = useState<{ code: string; matches: DiscoveryCodeResult[]; failed?: boolean }>();
  useEffect(() => {
    if (!code) return;
    const controller = new AbortController();
    fetch(`/api/search/discovery?code=${encodeURIComponent(code)}`, {signal:controller.signal})
      .then(response => {
        if (!response.ok) throw new Error("Could not look up code");
        return response.json() as Promise<DiscoveryCodeResult[]>;
      })
      .then(matches => { if (!controller.signal.aborted) setCodeResult({code, matches}); })
      .catch(() => { if (!controller.signal.aborted) setCodeResult({code, matches:[], failed:true}); });
    return () => controller.abort();
  }, [code]);
  const currentCode = codeResult?.code === code ? codeResult : undefined;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return searchIndex
      .filter((entry) =>
        `${levelLabels[entry.level]} ${entry.label} ${subjectDisplayLabel(entry.level, entry.subject)}`.toLowerCase().includes(q),
      )
      .slice(0, MAX_RESULTS);
  }, [query]);

  return (
    <div>
      <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 focus-within:border-accent transition-colors">
        <Search className="size-4 text-secondary shrink-0" aria-hidden="true" />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for a subject or code, e.g. Biology, 8461 or 8461/1H"
          aria-label="Search for a subject"
          className="w-full bg-transparent text-sm text-foreground placeholder:text-secondary focus:outline-none"
        />
      </div>

      <div className="mt-6">
        {!query.trim() ? (
          <><RecentlyOpened /><p className="py-4 text-sm text-secondary">Start typing to find your subject across every exam level.</p></>
        ) : currentCode?.matches.length ? (
          <ul aria-label="Best exact code matches" className="flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
            {currentCode.matches.map(course => (
              <li key={course.path} className="px-4 py-4">
                <Link href={course.path} className="font-semibold text-accent hover:underline">{course.heading}</Link>
                <p className="mt-0.5 text-xs text-secondary">{currentCode.code} · {course.matches.join(" / ")}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                  {course.shortcuts.map((shortcut, index) => <DocumentLink key={index} href={shortcut.href} className="text-xs font-semibold text-accent underline underline-offset-2">{shortcut.label}</DocumentLink>)}
                </div>
              </li>
            ))}
          </ul>
        ) : code && !currentCode && !matches.length ? (
          <p role="status" className="py-8 text-center text-sm text-secondary">Looking up exam code {code}…</p>
        ) : currentCode?.failed && !matches.length ? (
          <p role="status" className="py-8 text-center text-sm text-secondary">Couldn’t look up this code right now. Try the subject name instead.</p>
        ) : matches.length === 0 ? (
          <p className="py-8 text-center text-sm text-secondary">
            No subjects match &ldquo;{query}&rdquo;. Try a different spelling,
            or{" "}
            <Link href="/suggestions#suggest-qualification" className="text-accent hover:text-accent/80">
              suggest a qualification
            </Link>{" "}
            what&apos;s missing.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
            {matches.map((entry) => (
              <li
                key={`${entry.level}/${entry.label}`}
                className="px-4 py-4"
              >
                <p className="text-sm font-semibold text-foreground">
                  {entry.label}
                  <span className="ml-2 rounded-full border border-white/15 px-2 py-0.5 text-xs font-normal text-secondary">
                    {levelLabels[entry.level]}
                  </span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {entry.directHref ? (
                    <Link
                      href={entry.directHref}
                      className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
                    >
                      View resources &rarr;
                    </Link>
                  ) : (
                    examBoardsFor(entry.level, entry.subject).map((board) => (
                      <Link
                        key={board.code}
                        href={`/${entry.level}/${slugify(entry.subject)}/${board.code}`}
                        className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
                      >
                        {board.name}
                      </Link>
                    ))
                  )}
                </div>
                {!entry.directHref && examBoardsFor(entry.level, entry.subject).length > 0 &&
                  <CompareBoards level={entry.level} slug={slugify(entry.subject)} subject={entry.label} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
