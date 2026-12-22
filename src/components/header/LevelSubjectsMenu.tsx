"use client";

import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import {
  apCategories,
  examBoardsFor,
  ibGroups,
  ibLevelsFor,
  levelHasOtherSubjectsEntry,
  OTHER_SUBJECTS_LABEL,
  slugify,
  subjectDisplayLabel,
  subjectsForLevel,
  type Level,
} from "@/lib/subjects";
import { isScottishLevel, sqaBoard, sqaCategoriesFor } from "@/lib/sqaCourses";
import { useNavDropdownClose } from "./NavDropdown";
import { filterHeaderGroups } from "@/lib/headerMenuSearch";
import { gcseHeaderGroups } from "@/lib/gcseHeaderMenu";

type MenuLink = { label: string; href: string };
// An entry in the flyout: either a direct link (label + links=[]/directHref)
// or a subject with a small set of sub-links (e.g. IB's SL/HL).
type MenuEntry = { label: string; directHref?: string; links: MenuLink[] };
type MenuGroup = { key: string; label: string; entries: MenuEntry[] };

// The menu is two-pane: a list of groups and a side flyout of the active
// group's entries.
//   • Most levels: group = subject, entries = its exam boards (direct links).
//   • AP: group = category, entries = AP subjects (direct links).
//   • IB: group = IB group, entries = subjects, each with SL/HL sub-links
//     (or a direct link for DP Core components).
function buildGroups(level: Level, levelHref: string): MenuGroup[] {
  if (level === "ap") {
    return apCategories.map((category) => ({
      key: category.name,
      label: category.name,
      entries: category.subjects.map((subject) => ({
        label: subject,
        directHref: `/ap/${slugify(subject)}/collegeboard`,
        links: [],
      })),
    }));
  }
  if (isScottishLevel(level)) {
    return sqaCategoriesFor(level).map((category) => ({
      key: category.name,
      label: category.name,
      entries: category.subjects.map((subject) => ({
        label: subject,
        directHref: `${levelHref}/${slugify(subject)}/${sqaBoard.code}`,
        links: [],
      })),
    }));
  }
  if (level === "ib") {
    return ibGroups.map((group) => ({
      key: group.name,
      label: group.name,
      entries: group.subjects.map((subject) => {
        const boards = ibLevelsFor(subject.name);
        const slug = slugify(subject.name);
        if (boards.length === 1 && boards[0].code === "core") {
          return { label: subject.name, directHref: `/ib/${slug}/core`, links: [] };
        }
        return {
          label: subject.name,
          links: boards.map((board) => ({
            label: board.name,
            href: `/ib/${slug}/${board.code}`,
          })),
        };
      }),
    }));
  }
  const subjects = subjectsForLevel(level).filter(subject => subject !== OTHER_SUBJECTS_LABEL);
  return subjects.map((subject) => ({
    key: subject,
    label: subjectDisplayLabel(level, subject),
    entries: examBoardsFor(level, subject).map((board) => ({
      label: board.name,
      directHref: `${levelHref}/${slugify(subject)}/${board.code}`,
      links: [],
    })),
  }));
}

export function LevelSubjectsMenu({
  levelHref,
  levelLabel,
  combinedGcse = false,
  stacked = false,
  onNavigate,
}: {
  levelHref: string;
  levelLabel: string;
  combinedGcse?: boolean;
  stacked?: boolean;
  onNavigate?: () => void;
}) {
  const level = levelHref.slice(1) as Level;
  const curated = combinedGcse || level === "gcse" || level === "igcse" || level === "as-level" || level === "a-level";
  const groups = useMemo<MenuGroup[]>(() => combinedGcse ? [
    ...gcseHeaderGroups(),
    { key: "other-subjects", label: "Other Subjects (Past Papers only)", entries: [
      { label: "GCSE", directHref: "/gcse#other-subjects", links: [] },
      { label: "IGCSE", directHref: "/igcse#other-subjects", links: [] },
    ] },
  ] : buildGroups(level, levelHref), [combinedGcse, level, levelHref]);
  const showOtherSubjects = !combinedGcse && levelHasOtherSubjectsEntry(level);
  const [query, setQuery] = useState("");
  const searchId = useId();
  const filtered = useMemo(() => curated ? groups : filterHeaderGroups(groups, query), [curated, groups, query]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  // Vertical offset (px) of the active row, so the flyout can sit next to it
  // rather than always at the top of the menu.
  const [flyoutTop, setFlyoutTop] = useState(0);
  const [flyoutHeight, setFlyoutHeight] = useState<number>();
  const [flyoutLeft, setFlyoutLeft] = useState(false);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const groupTrigger = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownClose = useNavDropdownClose();
  const closeMenu = onNavigate ?? dropdownClose;

  const activeGroup = filtered.find((group) => group.key === activeKey);
  // IB entries carry SL/HL sub-links, which need a wider, taller flyout.
  const isNested = level === "ib";

  function toggleGroup(key: string, button: HTMLButtonElement) {
    if (activeKey === key) {
      setActiveKey(null);
      return;
    }
    const container = containerRef.current;
    if (container) {
      const box = container.getBoundingClientRect();
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const flyoutWidth = (isNested ? 18 : 16) * rem;
      setFlyoutLeft(box.right + flyoutWidth + 16 > window.innerWidth && box.left >= flyoutWidth + 8);
      const top = Math.max(0, Math.min(button.getBoundingClientRect().top - box.top, window.innerHeight - box.top - 160));
      setFlyoutTop(top);
      setFlyoutHeight(Math.min(28 * rem, Math.max(80, window.innerHeight - box.top - top - 8)));

    }
    setActiveKey(key);
  }

  return (
    <div ref={containerRef} className={`relative flex ${stacked ? "w-full flex-col" : ""}`}>
      <div className={`scroll-thin flex max-h-[28rem] flex-col overflow-y-auto pr-1 ${stacked ? "w-full" : "w-72"}`}>
        {!curated && <div className="sticky top-0 z-10 bg-primary-light pb-2 pt-1">
          <label className="sr-only" htmlFor={searchId}>Search {levelLabel} subjects</label>
          <div className="relative">
            <Search aria-hidden="true" className="absolute left-2.5 top-3.5 size-4 text-secondary" />
            <input id={searchId} type="search" value={query} placeholder="Search subjects or boards" onChange={event=>{setQuery(event.target.value);setActiveKey(null);}}
              onKeyDown={event=>{if(event.key==="ArrowDown"){event.preventDefault();containerRef.current?.querySelector<HTMLButtonElement>("[data-subject-group]")?.focus();}}}
              className="min-h-11 w-full rounded-lg border border-white/15 bg-primary pl-8 pr-2 text-base text-foreground placeholder:text-secondary sm:text-sm focus-visible:outline-2 focus-visible:outline-accent" />
          </div>
          <p className="mt-1 px-1 text-xs text-secondary" aria-live="polite">{query.trim() ? `${filtered.length} matching ${filtered.length===1?"group":"groups"}` : ""}</p>
        </div>}
        <Link
          href={levelHref}
          onClick={closeMenu}
          className="mb-1 rounded-md border-b border-white/10 px-2 pb-2 text-sm font-semibold text-accent hover:text-accent/80"
        >
          View all {combinedGcse ? "GCSE" : levelLabel} subjects →
        </Link>
        {combinedGcse && (
          <Link href="/igcse" onClick={closeMenu}
            className="mb-1 rounded-md border-b border-white/10 px-2 pb-2 text-sm font-semibold text-accent hover:text-accent/80">
            View all IGCSE subjects →
          </Link>
        )}
        {filtered.length===0 && <p className="px-2 py-3 text-sm text-secondary">No matching subjects. Try another name or exam board.</p>}
        {filtered.map((group) => {
          const isActive = activeKey === group.key;
          return (
            <button
              key={group.key}
              data-subject-group
              type="button"
              onClick={(e) => {
                const show = !isActive;
                groupTrigger.current = e.currentTarget;
                toggleGroup(group.key, e.currentTarget);
                if (show && (stacked || e.detail === 0)) requestAnimationFrame(() => flyoutRef.current?.querySelector("a")?.focus());
              }}
              onKeyDown={e => { if (e.key === "Escape" && isActive) { e.preventDefault(); e.stopPropagation(); setActiveKey(null); } }}
              aria-expanded={isActive}
              className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 min-h-9 text-left text-sm transition-colors ${
                isActive
                  ? "bg-white/10 text-foreground"
                  : "text-secondary hover:bg-white/5 hover:text-foreground"
              }`}
            >
              {group.label}
              <ChevronRight
                className={`size-3.5 shrink-0 ${isActive ? "text-accent" : "text-secondary"}`}
                aria-hidden="true"
              />
            </button>
          );
        })}
        {showOtherSubjects && (
          <Link
            href={curated ? levelHref + "#other-subjects" : levelHref}
            onClick={closeMenu}
            className="whitespace-nowrap rounded-md px-2 py-1.5 text-left text-sm text-secondary hover:bg-white/5 hover:text-foreground transition-colors"
          >
            Other Subjects (Past Papers only)
          </Link>
        )}
      </div>

      {activeGroup && (
        <div
          ref={flyoutRef}
          onKeyDown={e => {
            const first = e.currentTarget.querySelector("a");
            if (e.key !== "Escape" && !(e.key === "Tab" && e.shiftKey && e.target === first)) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.key === "Escape") setActiveKey(null);
            groupTrigger.current?.focus();
          }}
          style={stacked ? undefined : { top: flyoutTop, maxHeight: flyoutHeight }}
          className={`scroll-thin overflow-y-auto rounded-xl border border-white/10 bg-primary-light p-2 ${stacked ? "mt-2 max-h-64 w-full" : `absolute ${flyoutLeft ? "right-full mr-2" : "left-full ml-2"} shadow-xl shadow-black/40 ${isNested ? "w-72" : "w-64"}`}`}
        >
          <p className="mb-1 px-2 py-1 text-xs font-semibold uppercase leading-snug tracking-wider text-secondary">
            {activeGroup.label}
          </p>
          {activeGroup.entries.map((entry) =>
            entry.directHref ? (
              <Link
                key={entry.directHref}
                href={entry.directHref}
                onClick={closeMenu}
                className="block rounded-md px-2 py-1.5 text-sm text-secondary hover:bg-white/5 hover:text-foreground transition-colors"
              >
                {entry.label}
              </Link>
            ) : (
              <div key={entry.label} className="px-2 py-1.5">
                <p className="text-sm text-foreground">{entry.label}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {entry.links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={closeMenu}
                      className="rounded-md border border-white/15 px-2 py-0.5 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}
