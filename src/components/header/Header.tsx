"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { StudyTimerPill } from "@/components/studyTimer/StudyTimerPill";
import { useEffect, useRef, useState } from "react";
import { headerLevelMenus } from "@/lib/navigation";
import { AuthControls } from "./AuthControls";
import { DesktopSecondaryMenu } from "./DesktopSecondaryMenu";
import { CombinedLevelMenu } from "./CombinedLevelMenu";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavDropdown } from "./NavDropdown";
import { OtherDropdownContent } from "./OtherDropdownContent";
import { SearchBar } from "./SearchBar";
import { StaffViewButton } from "./StaffViewButton";

export function Header({ authEnabled }: { authEnabled: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const hamburgerWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        hamburgerWrapRef.current &&
        !hamburgerWrapRef.current.contains(e.target as Node) &&
        !(e.target instanceof Element && e.target.closest("#mobile-menu"))
      ) {
        setMenuOpen(false);
      }
    }
    function onEscape(e: KeyboardEvent) {
      if (!e.defaultPrevented && e.key === "Escape" && hamburgerWrapRef.current?.querySelector("button")?.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        hamburgerWrapRef.current.querySelector("button")?.focus();
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, []);

  return (
    <header className="site-header sticky top-0 z-50 bg-[var(--site-header)]">
      <div className="flex h-28 items-center gap-2 lg:gap-1.5 2xl:gap-2 pl-6 sm:pl-12 lg:pl-4 xl:pl-5 2xl:pl-12 pr-2 sm:pr-4">
        <Logo />

        <nav
          aria-label="Exam levels"
          className="hidden lg:flex items-center gap-0.5 ml-2 xl:ml-4 2xl:ml-10"
        >
          {headerLevelMenus.map((menu) => (
            <NavDropdown key={menu.label} label={menu.label}>
              <CombinedLevelMenu menu={menu} />
            </NavDropdown>
          ))}
          <NavDropdown label="OTHER">
            <OtherDropdownContent />
          </NavDropdown>
          <Link href="/tuition" className="flex items-center rounded-md px-1.5 xl:px-2 py-2 text-[0.8rem] xl:text-sm font-semibold tracking-wide text-foreground/90 hover:text-accent transition-colors whitespace-nowrap">
            TUITION
          </Link>
        </nav>

        {/* Below xl the search box doesn't fit beside the levels; it moves into the menu (DesktopSecondaryMenu). */}
        <div className="hidden xl:block ml-3 w-36 2xl:ml-4 2xl:w-56">
          <SearchBar />
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3 lg:gap-2 2xl:gap-3 pr-2 sm:pr-4 lg:pr-0 2xl:pr-4">
          <StudyTimerPill />
          {authEnabled && <StaffViewButton />}
          <AuthControls authEnabled={authEnabled} variant="desktop" />

          <div ref={hamburgerWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? "mobile-menu desktop-utility-menu" : undefined}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="flex size-11 items-center justify-center rounded-full text-foreground hover:bg-[var(--surface-strong)] transition-colors"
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

      {menuOpen && (
        <MobileMenu authEnabled={authEnabled} onClose={() => setMenuOpen(false)} />
      )}
      <div aria-hidden="true" className="brand-stripe opacity-80" />
    </header>
  );
}
