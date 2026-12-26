"use client";

import { ChevronDown, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { examBoardsFor, slugify, subjectDisplayLabel, type Level } from "@/lib/subjects";

export function SubjectBoardSelector({
  level,
  levelHref,
  subjects,
  pastPapersOnly = false,
}: {
  level: Level;
  levelHref: string;
  subjects: string[];
  pastPapersOnly?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [openSubjects, setOpenSubjects] = useState<Set<string>>(new Set());

  const filteredSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter((subject) =>
      subjectDisplayLabel(level, subject).toLowerCase().includes(q),
    );
  }, [query, subjects, level]);

  function toggleSubject(subject: string) {
    setOpenSubjects((prev) => {
      const next = new Set(prev);
      if (next.has(subject)) {
        next.delete(subject);
      } else {
        next.add(subject);
      }
      return next;
    });
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 focus-within:border-accent transition-colors">
        <Search className="size-4 text-secondary shrink-0" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter subjects..."
          aria-label="Filter subjects"
          className="w-full bg-transparent text-sm text-foreground placeholder:text-secondary focus:outline-none"
        />
      </div>

      {filteredSubjects.length === 0 ? (
        <p className="py-8 text-center text-sm text-secondary">
          No subjects match &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
          {filteredSubjects.map((subject) => {
            const subjectSlug = slugify(subject);
            const isOpen = openSubjects.has(subject);
            return (
              <li key={subject}>
                <button
                  type="button"
                  onClick={() => toggleSubject(subject)}
                  aria-expanded={isOpen}
                  className="flex w-full min-h-11 items-center justify-between px-4 py-3 text-left text-sm font-medium text-foreground hover:bg-white/5 transition-colors"
                >
                  {subjectDisplayLabel(level, subject)}
                  <ChevronDown
                    className={`size-4 text-secondary transition-transform ${isOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="flex flex-wrap gap-2 bg-white/5 px-4 py-3">
                    {examBoardsFor(level, subject).map((board) => (
                      <Link
                        key={board.code}
                        href={`${levelHref}/${subjectSlug}/${board.code}${pastPapersOnly ? "/past-papers" : ""}`}
                        className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
                      >
                        {board.name}
                      </Link>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
