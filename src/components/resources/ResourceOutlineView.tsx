"use client";

import { useState } from "react";
import type { ResourceChapterSection } from "@/lib/resourceChapters";
import { ResourceChapterSidebar, resourceChapterLayout } from "./ResourceChapterSidebar";

export function ResourceOutlineView({ sections, label }: { sections: ResourceChapterSection[]; label: string }) {
  const [selected, setSelected] = useState<{id: string; title: string}>();
  return <div className={resourceChapterLayout}>
    <section className="order-2 min-h-60 rounded-2xl border border-white/10 bg-white/[0.025] p-6 md:order-none" aria-live="polite">
      <h2 className="text-lg font-bold text-foreground">{selected?.title ?? label}</h2>
      <p className="mt-2 text-sm text-secondary">{label} for {selected ? "this topic" : "this course"} aren’t available yet.</p>
    </section>
    <ResourceChapterSidebar sections={sections} selected={selected?.id} onSelect={setSelected}/>
  </div>;
}
