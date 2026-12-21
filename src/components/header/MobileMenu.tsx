"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { otherQualificationMenus } from "@/lib/otherQualificationMenu";
import { ThemePicker } from "@/components/layout/ThemePicker";
import { levelNav, otherDropdown, secondaryMenu, studyMenu } from "@/lib/navigation";
import { AuthControls } from "./AuthControls";
import { LockedLink } from "./LockedLink";
import { SearchBar } from "./SearchBar";

export function MobileMenu({
  authEnabled,
  onClose,
}: {
  authEnabled: boolean;
  onClose: () => void;
}) {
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
        <ul className="grid grid-cols-2 gap-1">
          {[...levelNav, { label: "TUITION", href: "/tuition" }].map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onClose}
                className="block rounded-md px-2 py-2 text-sm font-medium text-foreground/90 hover:bg-white/5 min-h-11 flex items-center"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Other" className="mb-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">
          Other
        </p>
        <ul className="grid grid-cols-2 gap-1">
          {otherDropdown.map((item) => {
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
                  {courses.map(course => (
                    <li key={course.href}>
                      <Link href={course.href} onClick={onClose} className="flex min-h-11 items-center rounded-md px-2 text-sm text-secondary hover:bg-white/5 hover:text-foreground">
                        {course.label}
                      </Link>
                    </li>
                  ))}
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
