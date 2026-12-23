"use client";

import { Bookmark, FolderClosed, LayoutDashboard, Gamepad2, LibraryBig, LogIn, NotebookPen, Search, Timer } from "lucide-react";
import { useAccountStatus } from "@/components/auth/AccountStatus";
import { setTimerUi } from "@/components/studyTimer/studyTimerStore";
import Link from "next/link";
import { ThemePicker } from "@/components/layout/ThemePicker";
import { bookmarksHref, deskHref, deskSubjectsHref, libraryHref } from "@/lib/deskNavigation";
import { secondaryMenu, studyMenu } from "@/lib/navigation";

export function DesktopSecondaryMenu({ onClose }: { onClose: () => void }) {
  const status = useAccountStatus();
  return (
    <nav id="desktop-utility-menu" aria-label="More navigation" className="absolute right-0 top-full z-40 mt-2 hidden max-h-[calc(100dvh-8rem)] w-64 overflow-y-auto rounded-xl border border-[var(--surface-border-strong)] bg-primary-light p-2 shadow-xl shadow-black/40 lg:block">
      <Link href="/search" onClick={onClose} className="mb-2 flex min-h-11 items-center gap-2 rounded-md border border-white/15 px-2.5 text-sm text-secondary hover:border-accent hover:text-foreground xl:hidden">
        <Search className="size-4" aria-hidden="true" />
        Search subjects, topics…
      </Link>
      {status !== "signed-in" && <Link href="/sign-in" onClick={onClose} className="mb-2 flex min-h-11 items-center gap-2 rounded-md px-2.5 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)] 2xl:hidden">
        <LogIn className="size-4 text-accent" aria-hidden="true" />
        Sign in
      </Link>}
      <div className="mb-2 rounded-lg border border-accent/25 bg-accent/8 p-1">
        <p className="px-2.5 pb-1 pt-1.5 text-xs font-semibold uppercase tracking-wider text-secondary">Study</p>
        {studyMenu.map((item) => {
          const Icon = item.href === deskHref ? LayoutDashboard : item.href === "/arcade" ? Gamepad2 : item.href === deskSubjectsHref ? FolderClosed : item.href === libraryHref ? LibraryBig : item.href === bookmarksHref ? Bookmark : NotebookPen;
          return (
            <Link key={item.href} href={item.href} onClick={onClose} className="flex min-h-11 items-center gap-2 rounded-md px-2.5 text-sm font-semibold text-foreground hover:bg-accent/15">
              <Icon className="size-4 text-accent" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
        <button type="button" onClick={() => { setTimerUi({ open: true }); onClose(); }} className="flex min-h-11 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm font-semibold text-foreground hover:bg-accent/15">
          <Timer className="size-4 text-accent" aria-hidden="true" />
          Study timer &amp; groups
        </button>
      </div>
      <ThemePicker className="mb-3" />
      {secondaryMenu.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onClose}
          className="block rounded-md px-3 py-2 text-sm text-secondary hover:bg-white/5 hover:text-foreground transition-colors"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
