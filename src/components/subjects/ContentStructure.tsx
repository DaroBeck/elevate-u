"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { useUser } from "@clerk/nextjs";
import { ArrowUpRight, ChevronDown, FileText, LockKeyhole, Settings2 } from "lucide-react";
import Link from "next/link";
import { Suspense, useId, useState } from "react";
import type { Block } from "@/lib/contentOverview";
import { isStaffRole } from "@/lib/roles";
import type { CourseOverviewVariant } from "@/lib/courseOverview/model";
import { CourseOverviewPanel, printButtonClass, type OverviewPrint } from "./CourseOverviewPanel";
import { CourseOverviewPrint } from "./CourseOverviewPrint";
import { PrintSheetButton } from "./PrintSheet";
import { ContentBlocks } from "@/components/subjects/ContentBlocks";

export type SpecChip = { label: string; href?: string; kind: "link" | "content" };

const pill =
  "flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-secondary transition-colors hover:border-accent hover:text-accent";

// Renders the "Course Content Structure and Overview" chips. Spec / grade
// boundary chips are plain links; Course Overview expands the structured
// guide and any staff-authored material without leaving the subject page.
export function ContentStructure({
  chips,
  blocks,
  variants,
  startOpen = false,
  manage,
  print,
}: {
  chips: SpecChip[];
  blocks: Block[];
  variants?: CourseOverviewVariant[];
  startOpen?: boolean;
  print?: OverviewPrint;
  manage?: { level: string; subject: string; board: string };
}) {
  const [open, setOpen] = useState(startOpen);
  const panelId = useId();
  const hasOverview = blocks.length > 0 || Boolean(variants?.length);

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
                aria-controls={panelId}
                className={pill + " aria-expanded:border-accent/50 aria-expanded:bg-accent/10 aria-expanded:text-accent"}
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
            <DocumentLink
              key={chip.label}
              href={chip.href}
              className={pill}
            >
              <FileText className="size-4" aria-hidden="true" />
              {chip.label}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </DocumentLink>
          );
        })}
      </div>

      {!hasOverview && manage && (
        <div className="mt-4">
          <StaffEditLink {...manage} />
        </div>
      )}
      {hasOverview && (
        <div id={panelId} hidden={!open} className="mt-4 rounded-2xl border border-[var(--surface-border)] bg-primary-light p-3 sm:p-6">
          {manage && <StaffEditLink {...manage} />}
          {variants?.length ? <Suspense fallback={<p className="text-sm text-secondary">Loading course overview…</p>}><CourseOverviewPanel variants={variants} print={print} blocks={blocks} /></Suspense> : print ? <PrintSheetButton title={print.title} eyebrow={print.eyebrow} className={printButtonClass}>{() => <CourseOverviewPrint blocks={blocks} />}</PrintSheetButton> : null}
          {blocks.length > 0 && <div className={variants?.length ? "mt-6 border-t border-[var(--surface-border)] pt-4" : undefined}><ContentBlocks blocks={blocks} /></div>}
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
      Edit course overview
    </Link>
  );
}
