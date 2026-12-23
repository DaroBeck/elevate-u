"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { headerSearchMatches } from "@/lib/headerMenuSearch";
import { groupedOtherCourses, otherQualificationMenus } from "@/lib/otherQualificationMenu";
import { otherDropdown } from "@/lib/navigation";
import { LockedLink } from "./LockedLink";
import { useNavDropdownClose } from "./NavDropdown";

export function OtherDropdownContent() {
  const [query,setQuery] = useState("");
  const searchId=useId();
  const visible=otherDropdown.filter(item=>headerSearchMatches(query,item.label)||otherQualificationMenus[item.href]?.some(course=>headerSearchMatches(query,item.label,course.group??"",course.label)));
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const nested = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const activeLabel=otherDropdown.find(item=>item.href===activeHref)?.label??"";
  const activeItems = activeHref ? otherQualificationMenus[activeHref]?.filter(item=>headerSearchMatches(query,activeLabel,item.group??"",item.label)) : undefined;
  const closeMenu = useNavDropdownClose();

  return (
    <div className="relative flex w-56 flex-col">
      <label htmlFor={searchId} className="sr-only">Search other qualifications</label>
      <input type="search" id={searchId} value={query} onChange={event=>{setQuery(event.target.value);setActiveHref(null);}} placeholder="Search qualifications" className="mb-2 min-h-11 w-full rounded-lg border border-white/15 bg-primary px-2 text-sm focus-visible:outline-2 focus-visible:outline-accent"/>
      {visible.length===0 && <p className="px-2 text-sm text-secondary">No matching qualifications.</p>}
      {visible.map((item) => {
        const items = otherQualificationMenus[item.href];
        if (!items) {
          return <LockedLink key={item.href} item={item} onNavigate={closeMenu} />;
        }

        const isActive = activeHref === item.href;
        return (
          <button
            key={item.href}
            type="button"
            onClick={event => {
              trigger.current = event.currentTarget;
              setActiveHref(isActive ? null : item.href);
              if (!isActive && event.detail === 0) requestAnimationFrame(() => nested.current?.querySelector("a")?.focus());
            }}
            onKeyDown={event => {
              if (event.key !== "Escape" || !isActive) return;
              event.preventDefault();
              event.stopPropagation();
              setActiveHref(null);
            }}
            aria-expanded={isActive}
            aria-controls={isActive ? "other-qualification-courses" : undefined}
            className={`flex items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
              isActive
                ? "bg-white/10 text-foreground"
                : "text-secondary hover:bg-white/5 hover:text-foreground"
            }`}
          >
            {item.label}
            <ChevronRight
              className={`size-3.5 shrink-0 ${isActive ? "text-accent" : "text-secondary"}`}
              aria-hidden="true"
            />
          </button>
        );
      })}

      {activeHref && activeItems && (
        <div id="other-qualification-courses" ref={nested} onKeyDown={event => {
          if (event.key !== "Escape" && !(event.key === "Tab" && event.shiftKey && event.target === nested.current?.querySelector("a"))) return;
          event.preventDefault();
          event.stopPropagation();
          if (event.key === "Escape") setActiveHref(null);
          trigger.current?.focus();
        }} className="absolute right-full top-0 mr-2 max-h-[min(65vh,28rem)] w-64 overflow-y-auto rounded-xl border border-white/10 bg-primary-light p-2 shadow-xl shadow-black/40">
          <Link
            href={activeHref}
            onClick={closeMenu}
            className="mb-1 block rounded-md px-2 py-1.5 text-sm font-semibold text-foreground hover:bg-white/5"
          >
            Browse all qualifications
          </Link>
          {groupedOtherCourses(activeHref, activeItems).map(group => (
            <div key={group.label || "all"} className={group.label ? "mt-2 border-t border-[var(--surface-border)] pt-1.5" : ""}>
              {group.label && <p className="px-2 pb-1 text-xs font-semibold text-foreground">{group.label}</p>}
              {group.entries.map(sub => <Link key={sub.href} href={sub.href} onClick={closeMenu}
                className="block rounded-md px-2 py-1.5 text-sm text-secondary hover:bg-white/5 hover:text-foreground transition-colors">
                {sub.displayLabel ?? sub.label}
              </Link>)}
            </div>
          ))}
          {activeHref === "/t-levels" && <Link href="/t-levels#legacy-cohorts" onClick={closeMenu} className="mt-2 block rounded-md border-t border-[var(--surface-border)] px-2 py-2 text-xs font-semibold text-accent hover:underline">Older T Level cohorts →</Link>}
        </div>
      )}
    </div>
  );
}
