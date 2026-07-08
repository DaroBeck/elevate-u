"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { levelNav, otherDropdown } from "@/lib/navigation";
import { DesktopSecondaryMenu } from "./DesktopSecondaryMenu";
import { LevelSubjectsMenu } from "./LevelSubjectsMenu";
import { LockedLink } from "./LockedLink";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavDropdown } from "./NavDropdown";
import { SearchBar } from "./SearchBar";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const hamburgerWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        hamburgerWrapRef.current &&
        !hamburgerWrapRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-primary border-b border-white/10">
      <div className="flex h-16 items-center gap-2 px-2 sm:px-4">
        <Logo />

        <nav
          aria-label="Exam levels"
          className="hidden lg:flex items-center gap-0.5 ml-6"
        >
          {levelNav.map((item) => (
            <NavDropdown key={item.href} label={item.label}>
              <LevelSubjectsMenu levelHref={item.href} levelLabel={item.label} />
            </NavDropdown>
          ))}
          <NavDropdown label="OTHER">
            <div className="flex w-56 flex-col">
              {otherDropdown.map((item) => (
                <LockedLink key={item.href} item={item} />
              ))}
            </div>
          </NavDropdown>
        </nav>

        <div className="hidden lg:block ml-4 w-64 xl:w-80">
          <SearchBar />
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3 pr-2 sm:pr-4">
          <Link
            href="/sign-up"
            className="hidden sm:inline-flex rounded-full border border-white/30 px-4 py-1.5 text-sm font-semibold text-foreground hover:bg-white/10 transition-colors"
          >
            Sign Up
          </Link>
          <Link
            href="/sign-in"
            className="hidden sm:inline-flex rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white hover:bg-accent/90 transition-colors"
          >
            Sign In
          </Link>

          <div ref={hamburgerWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="flex size-11 items-center justify-center rounded-full text-foreground hover:bg-white/10 transition-colors"
            >
              {menuOpen ? (
                <X className="size-5" aria-hidden="true" />
              ) : (
                <Menu className="size-5" aria-hidden="true" />
              )}
            </button>
            {menuOpen && (
              <DesktopSecondaryMenu onClose={() => setMenuOpen(false)} />
            )}
          </div>
        </div>
      </div>

      {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}
    </header>
  );
}
