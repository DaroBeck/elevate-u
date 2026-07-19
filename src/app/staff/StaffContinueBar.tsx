"use client";

import { ArrowRight, History } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";

const SECTION_LABELS: Record<string, string> = {
  scheme: "Scheme of Work",
  "past-papers": "Past Papers",
  "revision-notes": "Revision Notes",
  "topical-questions": "Topical Questions",
  "subject-mastery": "Subject Mastery",
  course: "Course",
  "grade-boundaries": "Grade Boundaries",
  "content-overview": "Content Overview",
};

const KEY = "elevateu:staff:lastEdit";

type LastEdit = {
  section: string;
  sectionLabel: string;
  level: string;
  subject: string;
  board: string;
  subjectLabel: string;
};

function targetHref(section: string, e: LastEdit) {
  return `/staff/${section}?level=${e.level}&subject=${e.subject}&board=${e.board}`;
}

// Remembers the last subject/section a staff member edited and offers two
// shortcuts: back to that exact page, and — when they're now in a different
// section — to load that same subject into the section they're viewing.
export function StaffContinueBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [last, setLast] = useState<LastEdit | null>(null);

  useEffect(() => {
    const section = pathname.match(/^\/staff\/([^/]+)/)?.[1] ?? "";
    const level = searchParams.get("level");
    const subject = searchParams.get("subject");
    const board = searchParams.get("board");

    if (SECTION_LABELS[section] && level && subject && board) {
      const subjectName =
        resolveSubjectForLevel(level as Level, subject) ??
        subject.replace(/-/g, " ");
      const entry: LastEdit = {
        section,
        sectionLabel: SECTION_LABELS[section],
        level,
        subject,
        board,
        subjectLabel: `${levelLabels[level as Level] ?? level} ${subjectName}`,
      };
      try {
        localStorage.setItem(KEY, JSON.stringify(entry));
      } catch {
        // ignore
      }
    }

    /* eslint-disable react-hooks/set-state-in-effect -- syncing display from localStorage after recording */
    try {
      const raw = localStorage.getItem(KEY);
      setLast(raw ? (JSON.parse(raw) as LastEdit) : null);
    } catch {
      setLast(null);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [pathname, searchParams]);

  if (!last) return null;

  const currentSection = pathname.match(/^\/staff\/([^/]+)/)?.[1] ?? "";
  const exactHref = targetHref(last.section, last);
  const currentTarget = `/staff/${currentSection}?level=${searchParams.get("level") ?? ""}&subject=${searchParams.get("subject") ?? ""}&board=${searchParams.get("board") ?? ""}`;

  // Link 1: back to the exact page (hidden if already there).
  const showExact = currentTarget !== exactHref;

  // Link 2: load the same subject into the *current* section (a different
  // editor), e.g. you opened Course and want to edit the same subject here.
  const showHere =
    Boolean(SECTION_LABELS[currentSection]) &&
    currentSection !== last.section &&
    !(
      searchParams.get("subject") === last.subject &&
      searchParams.get("board") === last.board
    );

  if (!showExact && !showHere) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm">
      <span className="flex items-center gap-2 text-secondary">
        <History className="size-4 shrink-0 text-accent" aria-hidden="true" />
        Last edited{" "}
        <span className="font-semibold text-foreground">
          {last.subjectLabel}
        </span>
      </span>
      {showExact && (
        <Link
          href={exactHref}
          className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-primary hover:bg-accent/90 transition-colors"
        >
          Continue — {last.sectionLabel}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      )}
      {showHere && (
        <Link
          href={targetHref(currentSection, last)}
          className="inline-flex items-center gap-1 rounded-full border border-accent/40 px-3.5 py-1.5 text-xs font-semibold text-accent hover:bg-accent/15 transition-colors"
        >
          Edit here — {SECTION_LABELS[currentSection]}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
