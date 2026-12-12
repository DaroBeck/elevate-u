"use client";

import { useUser } from "@clerk/nextjs";
import { ArrowUpRight, ChevronDown, FileText, LockKeyhole, Settings2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Block } from "@/lib/contentOverview";
import { isStaffRole } from "@/lib/roles";
import { ContentBlocks } from "@/components/subjects/ContentBlocks";

export type SpecChip = { label: string; href?: string; kind: "link" | "content" };

const pill =
  "flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-secondary transition-colors hover:border-accent hover:text-accent";

// Renders the "Course Content Structure and Overview" chips. Spec / grade
// boundary chips are plain links; the "Content Overview" chip is a toggle that
// expands an inline, staff-authored HTML embed below the row.
export function ContentStructure({
  chips,
  blocks,
  manage,
}: {
  chips: SpecChip[];
  blocks: Block[];
  manage?: { level: string; subject: string; board: string };
}) {
  const [open, setOpen] = useState(false);
  const hasOverview = blocks.length > 0;

  return (
    <div>
      <div className="mt-4 flex flex-wrap gap-2">
        {chips.map((chip) => {
          const available = chip.kind === "content" ? hasOverview : Boolean(chip.href);
          if (!available) {
            return (
              <button
                key={chip.label}
                type="button"
                disabled
                className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-4 py-2 text-sm text-secondary"
              >
                <LockKeyhole className="size-3.5 text-secondary/65" aria-hidden="true" />
                {chip.label}
                <span className="text-xs">(coming soon)</span>
              </button>
            );
          }
          if (chip.kind === "content") {
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                className={pill}
              >
                <FileText className="size-4" aria-hidden="true" />
                {chip.label}
                <ChevronDown
                  className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
            );
          }
          return (
            <a
              key={chip.label}
              href={chip.href}
              target="_blank"
              rel="noopener noreferrer"
              className={pill}
            >
              <FileText className="size-4" aria-hidden="true" />
              {chip.label}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          );
        })}
      </div>

      {!hasOverview && manage && (
        <div className="mt-4">
          <StaffEditLink {...manage} />
        </div>
      )}
      {open && hasOverview && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-6">
          {manage && <StaffEditLink {...manage} />}
          <ContentBlocks blocks={blocks} />
        </div>
      )}
    </div>
  );
}

function StaffEditLink({
  level,
  subject,
  board,
}: {
  level: string;
  subject: string;
  board: string;
}) {
  const { isLoaded, user } = useUser();
  if (!isLoaded || !user || !isStaffRole(user.publicMetadata?.role)) return null;

  const href = `/staff/content-overview?level=${encodeURIComponent(level)}&subject=${encodeURIComponent(subject)}&board=${encodeURIComponent(board)}`;
  return (
    <Link
      href={href}
      className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3.5 py-1.5 text-sm font-semibold text-accent hover:bg-accent/20 transition-colors"
    >
      <Settings2 className="size-4" aria-hidden="true" />
      Edit content overview
    </Link>
  );
}
