"use client";

import { BookOpen, ChevronDown, Lock } from "lucide-react";
import { useState } from "react";
import type { ResourceChapter, ResourceChapterSection } from "@/lib/resourceChapters";

function contains(chapter: ResourceChapter, active?: string): boolean {
  return chapter.id === active || Boolean(chapter.children?.some(child => contains(child, active)));
}

export function ResourceChapterSidebar({ sections, selected, onSelect, isLocked }: {
  sections: ResourceChapterSection[];
  selected?: string;
  onSelect: (chapter: ResourceChapter) => void;
  isLocked?: (i: number) => boolean;
}) {
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  function rows(chapters: ResourceChapter[], depth = 0) {
    return <ul className={depth ? "ml-3 space-y-0.5 border-l border-white/10 pl-2" : "space-y-1"}>{chapters.map(chapter => {
      const hasChildren = Boolean(chapter.children?.length);
      const isCurrent = chapter.id === selected;
      const open = opened[chapter.id] ?? contains(chapter, selected);
      const locked = chapter.notesIndex !== undefined && isLocked?.(chapter.notesIndex);
      return <li key={chapter.id}>
        <div className={`flex items-stretch rounded-lg ${isCurrent ? "bg-accent/15 text-accent" : "text-secondary hover:bg-white/5"}`}>
          <button type="button" aria-current={isCurrent ? "true" : undefined}
            aria-expanded={hasChildren && chapter.notesIndex === undefined ? open : undefined}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm [overflow-wrap:anywhere]"
            onClick={() => {
              onSelect(chapter);
              if (hasChildren) setOpened(old => ({...old, [chapter.id]: true}));
            }}>
            {chapter.number && !chapter.title.startsWith(chapter.number + " ") && !chapter.title.startsWith(chapter.number + " ·") &&
              <span className="shrink-0 text-xs text-secondary">{chapter.number}</span>}
            <span>{chapter.title}</span>
            {locked && <Lock className="ml-auto size-3.5 shrink-0" aria-label="Silver membership required" />}
          </button>
          {hasChildren && <button type="button" aria-label={`${open ? "Collapse" : "Expand"} ${chapter.title}`}
            aria-expanded={open} className="flex min-h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:text-foreground"
            onClick={() => setOpened(old => ({...old, [chapter.id]: !open}))}>
            <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>}
        </div>
        {open && hasChildren && rows(chapter.children!, depth + 1)}
      </li>;
    })}</ul>;
  }

  return <aside className="min-w-0 2xl:sticky 2xl:top-24 2xl:self-start">
    <nav aria-label="Chapters and topics" className="rounded-2xl border border-white/10 bg-white/[0.035] p-3 max-h-72 overflow-y-auto md:max-h-[calc(100dvh-7rem)]">
      <h2 className="mb-2 flex items-center gap-2 px-2 pt-1 text-sm font-bold text-foreground"><BookOpen className="size-4 text-accent" aria-hidden="true" />Chapters and topics</h2>
      {!sections.length && <p className="px-2 py-3 text-sm text-secondary">The topic outline isn’t available for this course yet.</p>}
      {sections.map(section => <section key={section.id} className="mt-3 first:mt-0">
        {sections.length > 1 && <h3 className="mb-1 px-2 text-xs font-semibold text-secondary">{section.label}</h3>}
        {rows(section.chapters)}
      </section>)}
    </nav>
  </aside>;
}

export const resourceChapterLayout = "mt-6 grid min-w-0 items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(13rem,27%)]";
