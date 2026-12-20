"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { otherQualificationMenus } from "@/lib/otherQualificationMenu";
import { otherDropdown } from "@/lib/navigation";
import { LockedLink } from "./LockedLink";
import { useNavDropdownClose } from "./NavDropdown";

export function OtherDropdownContent() {
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const nested = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const activeItems = activeHref ? otherQualificationMenus[activeHref] : undefined;
  const closeMenu = useNavDropdownClose();

  return (
    <div className="relative flex w-56 flex-col">
      {otherDropdown.map((item) => {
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
          {activeItems.map((sub) => (
            <Link
              key={sub.href}
              href={sub.href}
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
