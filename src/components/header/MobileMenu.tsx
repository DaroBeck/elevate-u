"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { headerSearchMatches } from "@/lib/headerMenuSearch";
import { groupedOtherCourses, otherQualificationMenus } from "@/lib/otherQualificationMenu";
import { ThemePicker } from "@/components/layout/ThemePicker";
import { headerLevelMenus, otherDropdown, secondaryMenu, studyMenu } from "@/lib/navigation";
import { AuthControls } from "./AuthControls";
import { LockedLink } from "./LockedLink";
import { CombinedLevelMenu } from "./CombinedLevelMenu";
import { SearchBar } from "./SearchBar";

export function MobileMenu({
  authEnabled,
  onClose,
}: {
  authEnabled: boolean;
  onClose: () => void;
}) {
  const [openLevel, setOpenLevel] = useState<string|null>(null);
  const [otherQuery, setOtherQuery] = useState("");
  const [openQualification, setOpenQualification] = useState<string | null>(null);
  return (
    <div
      id="mobile-menu"
      className="max-h-[calc(100dvh-7rem)] overflow-y-auto lg:hidden border-t border-white/10 bg-primary px-4 pb-6 pt-4"
    >
      <SearchBar className="mb-4 w-full" />

      <div className="flex gap-3 mb-5">
        <AuthControls
          authEnabled={authEnabled}
          variant="mobile"
          onNavigate={onClose}
        />
      </div>

      <ThemePicker className="mb-3" />
      <nav aria-label="Study" className="mb-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">Study</p>
        <ul className="grid grid-cols-2 gap-2">
          {studyMenu.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={onClose} className="flex min-h-11 items-center rounded-lg border border-accent/25 bg-accent/10 px-3 text-sm font-semibold text-foreground hover:bg-accent/20">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Exam levels" className="mb-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">
          Levels
        </p>
        <ul className="grid gap-1">
          {headerLevelMenus.map(menu => <li key={menu.label}>
            <button type="button" aria-expanded={openLevel===menu.label}
              onClick={()=>setOpenLevel(openLevel===menu.label?null:menu.label)}
              className="flex min-h-11 w-full items-center justify-between rounded-md px-2 text-left text-sm font-medium text-foreground/90 hover:bg-white/5">
              {menu.label}<ChevronDown aria-hidden="true" className={`size-4 ${openLevel===menu.label?"rotate-180 text-accent":""}`} />
            </button>
            {openLevel===menu.label && <CombinedLevelMenu menu={menu} stacked onNavigate={onClose} />}
          </li>)}
          <li><Link href="/tuition" onClick={onClose} className="flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-foreground/90 hover:bg-white/5">TUITION</Link></li>
        </ul>
      </nav>

      <nav aria-label="Other" className="mb-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">
          Other
        </p>
        <label className="sr-only" htmlFor="mobile-other-search">Search other qualifications</label>
        <input id="mobile-other-search" type="search" value={otherQuery} onChange={event=>{setOtherQuery(event.target.value);setOpenQualification(null);}} placeholder="Search qualifications" className="mb-2 min-h-11 w-full rounded-lg border border-white/15 bg-primary px-3 text-base focus-visible:outline-2 focus-visible:outline-accent"/>
        <ul className="grid grid-cols-2 gap-1">
          {otherDropdown.filter(item=>headerSearchMatches(otherQuery,item.label)||otherQualificationMenus[item.href]?.some(course=>headerSearchMatches(otherQuery,item.label,course.group??"",course.label))).map((item) => {
            const courses = otherQualificationMenus[item.href];
            if (!courses) return (
              <li key={item.href}>
                <LockedLink item={item} className="min-h-11" onNavigate={onClose} />
              </li>
            );
            const expanded = openQualification === item.href;
            const panelId = `mobile-other-${item.href.slice(1)}`;
            return (
              <li key={item.href} className="col-span-2">
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  className="flex min-h-11 w-full items-center justify-between rounded-md px-2 text-left text-sm text-secondary hover:bg-white/5 hover:text-foreground"
                  onClick={() => setOpenQualification(expanded ? null : item.href)}
                >
                  {item.label}
                  <ChevronDown aria-hidden="true" className={`size-4 ${expanded ? "rotate-180 text-accent" : ""}`} />
                </button>
                <ul id={panelId} hidden={!expanded} className="ml-2 border-l border-white/10 pl-2">
                  <li><Link href={item.href} onClick={onClose} className="flex min-h-11 items-center rounded-md px-2 text-sm font-semibold text-foreground hover:bg-white/5">Browse all qualifications</Link></li>
                  {groupedOtherCourses(item.href, courses.filter(course=>headerSearchMatches(otherQuery,item.label,course.group??"",course.label))).map(group => (
                    <li key={group.label || "all"} className={group.label ? "mt-2 border-t border-[var(--surface-border)] pt-1.5" : ""}>
                      {group.label && <p className="px-2 text-xs font-semibold text-foreground">{group.label}</p>}
                      <ul>{group.entries.map(course => <li key={course.href}>
                        <Link href={course.href} onClick={onClose} className="flex min-h-11 items-center rounded-md px-2 text-sm text-secondary hover:bg-white/5 hover:text-foreground">
                          {course.displayLabel ?? course.label}
                        </Link>
                      </li>)}</ul>
                    </li>
                  ))}
                  {item.href === "/t-levels" && <li><Link href="/t-levels#legacy-cohorts" onClick={onClose} className="flex min-h-11 items-center px-2 text-sm font-semibold text-accent">Older T Level cohorts →</Link></li>}
                </ul>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="More">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">
          More
        </p>
        <ul className="flex flex-col">
          {secondaryMenu.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onClose}
                className="block min-h-11 rounded-md px-2 py-2 text-sm text-secondary hover:bg-white/5 hover:text-foreground flex items-center"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
