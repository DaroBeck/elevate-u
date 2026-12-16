"use client";

import { RecentlyOpened } from "./RecentlyOpened";
import { CompareBoards } from "./CompareBoards";
import { Search } from "lucide-react";
import Link from "next/link";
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

import { qualificationSearchCode, type CoursePickerSubject } from "@/lib/studyCoursePicker";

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

  const code = qualificationSearchCode(query);
  const [codeResult, setCodeResult] = useState<{ code: string; matches: CoursePickerSubject[]; failed?: boolean }>();
  useEffect(() => {
    if (!code) return;
    const controller = new AbortController();
    fetch(`/api/hub/course-picker?code=${encodeURIComponent(code)}`, {signal:controller.signal})
      .then(response => {
        if (!response.ok) throw new Error("Could not look up code");
        return response.json() as Promise<CoursePickerSubject[]>;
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
        `${levelLabels[entry.level]} ${entry.label}`.toLowerCase().includes(q),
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
          placeholder="Search for a subject or code, e.g. Biology or 8461"
          aria-label="Search for a subject"
          className="w-full bg-transparent text-sm text-foreground placeholder:text-secondary focus:outline-none"
        />
      </div>

      <div className="mt-6">
        {!query.trim() ? (
          <><RecentlyOpened /><p className="py-4 text-sm text-secondary">Start typing to find your subject across every exam level.</p></>
        ) : currentCode?.matches.length ? (
          <ul aria-label="Exact qualification code matches" className="flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
            {currentCode.matches.flatMap(course => course.boards.map(board => (
              <li key={`${course.level}/${course.slug}/${board.code}`} className="px-4 py-4">
                <Link href={`/${course.level}/${course.slug}/${board.code}`} className="font-semibold text-accent hover:underline">
                  {course.label} · {levelLabels[course.level]} · {board.name}
                </Link>
                <p className="mt-0.5 text-xs text-secondary">{currentCode.code} · {board.specifications.map(spec => spec.name).join(" / ")}</p>
              </li>
            )))}
          </ul>
        ) : code && !currentCode && !matches.length ? (
          <p role="status" className="py-8 text-center text-sm text-secondary">Looking up qualification code {code}…</p>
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
                {!entry.directHref && examBoardsFor(entry.level, entry.subject).length > 1 &&
                  <CompareBoards level={entry.level} slug={slugify(entry.subject)} subject={entry.label} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
