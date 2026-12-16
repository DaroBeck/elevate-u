"use client";

import { normaliseRichLinkTargets } from "@/lib/navigationTarget";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { useStudyItem } from "@/components/study/useStudyItem";
import type { StudySubject } from "@/lib/studyWorkspace";

import { ChevronDown, Download, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  canDownloadNotes,
  canViewSubtopic,
  TIER_LABELS,
  type MembershipTier,
} from "@/lib/membership";
import { flattenSubtopics, type RevisionNotes } from "@/lib/revisionNotes";

const prose =
  "text-sm leading-relaxed text-secondary [&_a]:text-accent [&_a]:underline [&_h3]:mt-5 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-foreground [&_li]:my-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_strong]:text-foreground [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5";

export function RevisionNotesView({
  notes,
  tier,
  subjectName,
  boardName,
  studySubject,
  onTrial = false,
}: {
  notes: RevisionNotes;
  tier: MembershipTier;
  onTrial?: boolean;
  subjectName: string;
  boardName: string;
  studySubject?: StudySubject;
}) {
  const flat = useMemo(() => flattenSubtopics(notes), [notes]);
  const studyItems = useMemo(() => flat.map(x => ({ id: x.topic.id + "/" + x.sub.id, title: x.sub.title, available: canViewSubtopic(x.globalIndex, tier) })), [flat, tier]);
  const [selected, setSelected] = useStudyItem(studyItems, studySubject);
  const [openTopics, setOpenTopics] = useState<Set<string>>(
    () => new Set(notes.topics.map((t) => t.id)),
  );

  const current = flat[selected];
  const viewable = current ? canViewSubtopic(current.globalIndex, tier) : false;
  const canCopy = canDownloadNotes(tier, onTrial);

  // Copy/print deterrent for non-Master users: block copy/cut events and the
  // common copy / select-all / save / print keyboard shortcuts while viewing.
  useEffect(() => {
    if (canCopy) return;
    const blockEvent = (e: Event) => e.preventDefault();
    const blockKeys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ["c", "x", "a", "s", "p"].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    document.addEventListener("copy", blockEvent);
    document.addEventListener("cut", blockEvent);
    document.addEventListener("keydown", blockKeys);
    return () => {
      document.removeEventListener("copy", blockEvent);
      document.removeEventListener("cut", blockEvent);
      document.removeEventListener("keydown", blockKeys);
    };
  }, [canCopy]);

  function toggleTopic(slug: string) {
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  if (flat.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
        <p className="text-sm text-secondary">
          Revision notes are being added for this subject — check back soon.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* Topic / subtopic tree */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
          {notes.topics.map((topic) => {
            const open = openTopics.has(topic.id);
            return (
              <div key={topic.id} className="mb-1 last:mb-0">
                <button
                  type="button"
                  onClick={() => toggleTopic(topic.id)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-foreground hover:bg-white/5 transition-colors"
                >
                  <span>{topic.title}</span>
                  <ChevronDown
                    className={`size-4 shrink-0 text-secondary transition-transform ${open ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                {open && (
                  <ul className="mb-2 mt-0.5 space-y-0.5 border-l border-white/10 pl-2">
                    {topic.subtopics.map((sub) => {
                      const entry = flat.find((f) => f.sub === sub)!;
                      const isActive = entry.globalIndex === selected;
                      const locked = !canViewSubtopic(entry.globalIndex, tier);
                      return (
                        <li key={sub.id}>
                          <button
                            type="button"
                            onClick={() => setSelected(entry.globalIndex)}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                              isActive
                                ? "bg-accent/15 font-medium text-accent"
                                : "text-secondary hover:bg-white/5 hover:text-foreground"
                            }`}
                          >
                            <span>{sub.title}</span>
                            {entry.globalIndex === 0 ? (
                              <span className="shrink-0 rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-accent">
                                Free
                              </span>
                            ) : locked ? (
                              <Lock
                                className="size-3.5 shrink-0 text-secondary/70"
                                aria-hidden="true"
                              />
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Notes pane */}
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-foreground">
              {current.sub.title}
            </h2>
            <p className="mt-1 text-sm text-secondary">
              {boardName} {subjectName}
            </p>
          </div>
          <DownloadButton canDownload={canCopy} pdfUrl={current.sub.pdfUrl} />
        </div>

        {viewable ? (
          <div
            className={`mt-6 rounded-2xl border border-white/10 bg-white/5 p-6 ${canCopy ? "" : "select-none"}`}
            onCopy={canCopy ? undefined : (e) => e.preventDefault()}
            onCut={canCopy ? undefined : (e) => e.preventDefault()}
            onContextMenu={canCopy ? undefined : (e) => e.preventDefault()}
            onDragStart={canCopy ? undefined : (e) => e.preventDefault()}
          >
            {/* Hidden when printing for non-Master, so Ctrl+P can't capture it. */}
            {!canCopy && (
              <p className="hidden text-sm text-secondary print:block">
                These notes are downloadable on Gold membership.
              </p>
            )}
            {current.sub.html.replace(/<[^>]*>/g, "").trim() ||
            /<img/i.test(current.sub.html) ? (
              <div
                className={`${prose} ${canCopy ? "" : "print:hidden"}`}
                dangerouslySetInnerHTML={{ __html: normaliseRichLinkTargets(current.sub.html) }}
              />
            ) : (
              <p className="text-sm text-secondary">
                {current.sub.pdfUrl
                  ? "The notes for this subtopic are provided as a PDF — use Download PDF above."
                  : "Notes for this subtopic are coming soon."}
              </p>
            )}
            {!canCopy && (
              <p className="mt-6 border-t border-white/10 pt-4 text-xs text-secondary/70">
                Copying and downloading are available on{" "}
                <Link href="/memberships" className="text-accent hover:underline">
                  Gold membership
                </Link>
                .
              </p>
            )}
          </div>
        ) : (
          <Paywall />
        )}
      </div>
    </div>
  );
}

function DownloadButton({
  canDownload,
  pdfUrl,
}: {
  canDownload: boolean;
  pdfUrl?: string;
}) {
  if (canDownload) {
    if (!pdfUrl) {
      return (
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-5 py-2.5 text-sm font-semibold text-secondary/50">
          <Download className="size-4" aria-hidden="true" />
          No PDF yet
        </span>
      );
    }
    return (
      <DocumentLink
        href={pdfUrl}
        download
        className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
      >
        <Download className="size-4" aria-hidden="true" />
        Download PDF
      </DocumentLink>
    );
  }
  return (
    <Link
      href="/memberships"
      className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
      title="Download is available on Gold membership"
    >
      <Lock className="size-4" aria-hidden="true" />
      Download PDF
      <span className="text-xs font-normal text-secondary/70">
        (Gold membership)
      </span>
    </Link>
  );
}

function Paywall() {
  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-white/5">
      {/* Blurred teaser */}
      <div aria-hidden="true" className="pointer-events-none space-y-3 p-6 blur-sm select-none">
        <div className="h-4 w-2/3 rounded bg-white/10" />
        <div className="h-3 w-full rounded bg-white/10" />
        <div className="h-3 w-11/12 rounded bg-white/10" />
        <div className="h-3 w-5/6 rounded bg-white/10" />
        <div className="h-3 w-3/4 rounded bg-white/10" />
      </div>
      <div className="border-t border-white/10 px-6 py-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent/15">
          <Lock className="size-6 text-accent" aria-hidden="true" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-foreground">
          Unlock all revision notes
        </h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-secondary">
          The first subtopic is free. Get every subtopic for this subject — and
          every other subject — with {TIER_LABELS.novice} membership.
        </p>
        <Link
          href="/memberships"
          className="mt-5 inline-flex rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
        >
          View memberships
        </Link>
      </div>
    </div>
  );
}
