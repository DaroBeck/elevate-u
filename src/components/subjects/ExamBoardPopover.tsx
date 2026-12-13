"use client";

import { ArrowLeftRight, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

export function ExamBoardPopover({ children }: { children: ReactNode }) {
  const popoverId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  function positionPopover() {
    const anchor = buttonRef.current?.getBoundingClientRect();
    const popover = popoverRef.current;
    if (!anchor || !popover) return;

    const margin = 12;
    const gap = 8;
    const width = Math.min(256, window.innerWidth - margin * 2);
    const spaceBelow = window.innerHeight - anchor.bottom - gap - margin;
    const spaceAbove = anchor.top - gap - margin;
    const above = spaceBelow < 220 && spaceAbove > spaceBelow;

    popover.style.width = `${width}px`;
    popover.style.left = `${Math.max(margin, Math.min(anchor.left, window.innerWidth - width - margin))}px`;
    popover.style.maxHeight = `${Math.max(0, above ? spaceAbove : spaceBelow)}px`;
    popover.style.top = above ? "auto" : `${Math.max(margin, anchor.bottom + gap)}px`;
    popover.style.bottom = above ? `${Math.max(margin, window.innerHeight - anchor.top + gap)}px` : "auto";
  }

  useEffect(() => {
    function reposition() {
      if (popoverRef.current?.matches(":popover-open")) positionPopover();
    }
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, { passive: true });
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition);
    };
  }, []);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={popoverId}
        onClick={positionPopover}
        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-sm font-semibold text-foreground hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <ArrowLeftRight aria-hidden="true" className="size-4 text-accent" />
        <span>Switch exam board</span>
        <ChevronDown aria-hidden="true" className="size-4 text-secondary" />
      </button>
      <div
        id={popoverId}
        ref={popoverRef}
        popover="auto"
        className="fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-xl border border-[var(--surface-border-strong)] bg-primary-light p-3 text-foreground shadow-xl"
      >
        {children}
      </div>
    </>
  );
}
