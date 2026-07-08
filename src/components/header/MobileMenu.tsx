"use client";

import Link from "next/link";
import { levelNav, otherDropdown, secondaryMenu } from "@/lib/navigation";
import { LockedLink } from "./LockedLink";
import { SearchBar } from "./SearchBar";

export function MobileMenu({ onClose }: { onClose: () => void }) {
  return (
    <div
      id="mobile-menu"
      className="lg:hidden border-t border-white/10 bg-primary px-4 pb-6 pt-4"
    >
      <SearchBar className="mb-4 w-full" />

      <div className="flex gap-3 mb-5">
        <Link
          href="/sign-up"
          onClick={onClose}
          className="flex-1 rounded-full border border-white/30 px-4 py-2 text-center text-sm font-semibold text-foreground hover:bg-white/10 transition-colors"
        >
          Sign Up
        </Link>
        <Link
          href="/sign-in"
          onClick={onClose}
          className="flex-1 rounded-full bg-accent px-4 py-2 text-center text-sm font-semibold text-white hover:bg-accent/90 transition-colors"
        >
          Sign In
        </Link>
      </div>

      <nav aria-label="Exam levels" className="mb-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">
          Levels
        </p>
        <ul className="grid grid-cols-2 gap-1">
          {levelNav.map((item) => (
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
          {otherDropdown.map((item) => (
            <li key={item.href}>
              <LockedLink item={item} className="min-h-11" />
            </li>
          ))}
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
