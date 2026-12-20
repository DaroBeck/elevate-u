"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { appliedFamily } from "@/lib/qualificationFamilies";
import { otherDropdown } from "@/lib/navigation";
import {
  level2MenuSubjects,
  level3MenuSubjects,
  slugify,
  type BoardBakedSubject,
} from "@/lib/subjects";
import { LockedLink } from "./LockedLink";
import { useNavDropdownClose } from "./NavDropdown";

// Level 2 and Level 3 don't go through the usual subject-then-board picker
// — each is just a couple of fixed board-baked entries — so they expand
// into a small side flyout instead of navigating directly.
const expandableItems: Record<string, BoardBakedSubject[]> = {
  "/level-2": level2MenuSubjects.filter(item => !appliedFamily(item.subject)),
  "/level-3": level3MenuSubjects.filter(item => !appliedFamily(item.subject)),
};

export function OtherDropdownContent() {
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const nested = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const activeItems = activeHref ? expandableItems[activeHref] : undefined;
  const closeMenu = useNavDropdownClose();

  return (
    <div className="relative flex w-56 flex-col">
      {otherDropdown.map((item) => {
        const items = expandableItems[item.href];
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
        <div ref={nested} onKeyDown={event => {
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
          {activeItems.map((sub) => (
            <Link
              key={sub.label}
              href={`${activeHref}/${slugify(sub.subject)}/${sub.boardCode}`}
              onClick={closeMenu}
              className="block rounded-md px-2 py-1.5 text-sm text-secondary hover:bg-white/5 hover:text-foreground transition-colors"
            >
              {sub.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
