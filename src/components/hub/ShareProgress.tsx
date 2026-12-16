"use client";

import { Check, Copy, Share2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AccessBadge } from "@/components/subjects/AccessBadge";
import { scopedStudyKey } from "@/lib/accountStudyScope";
import type { SubjectPaperProgress } from "@/lib/paperChecklist";
import { encodeSnapshot, type SharedSubject } from "@/lib/progressShare";
import type { StudySubject } from "@/lib/studyWorkspace";

type Stats = { streak: number; bestStreak: number; weekSeconds: number; weekDays: number; weekQuestions: number; weekPapers: number; studiedDays: number };

function checklistCounts(path: string): SharedSubject["checklist"] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(scopedStudyKey("elevateu:subject-checklist:v1:" + path)) ?? "{}");
    if (!value || typeof value !== "object") return undefined;
    const ratings: unknown[] = Object.values(value);
    const counts = { confident: 0, learning: 0, practice: 0 };
    for (const rating of ratings) if (rating === "confident" || rating === "learning" || rating === "practice") counts[rating]++;
    return counts.confident + counts.learning + counts.practice ? counts : undefined;
  } catch { return undefined; }
}

// The parent/tutor link is a Bronze (free account) feature. Visitors see what it does and how to get it.
export function ShareProgressLocked() {
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="share-progress-heading">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="share-progress-heading" className="flex items-center gap-2 font-bold"><Share2 className="size-4 text-accent" aria-hidden="true" /> Share your progress with a parent or tutor</h2>
      <AccessBadge access="account" />
    </div>
    <p className="mt-1 text-sm text-secondary">Make a read-only link showing your streak, this week’s study and how each subject is going. Create a free account to share your progress.</p>
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <Link href="/sign-up" className="inline-flex min-h-10 items-center rounded-lg bg-accent px-3 font-semibold text-white hover:opacity-90">Create free account</Link>
      <Link href="/sign-in" className="inline-flex min-h-10 items-center font-semibold text-accent hover:underline">Sign in</Link>
    </div>
  </section>;
}

export function ShareProgress({ stats, subjects, progress, firstName }: { stats: Stats; subjects: StudySubject[]; progress: Record<string, SubjectPaperProgress>; firstName?: string }) {
  const [name, setName] = useState(firstName ?? "");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  function create() {
    const fragment = encodeSnapshot({
      v: 1, name: name.trim() || undefined, at: Date.now(),
      streak: stats.streak, bestStreak: stats.bestStreak, weekSeconds: stats.weekSeconds, weekDays: stats.weekDays,
      weekQuestions: stats.weekQuestions, weekPapers: stats.weekPapers, studiedDays: stats.studiedDays,
      subjects: subjects.slice(0, 12).map(s => {
        const p = progress[s.path.slice(1)];
        return {
          name: s.name, level: s.level, board: s.board, path: s.path, papers: p?.completed ?? 0,
          scores: (p?.scores ?? []).filter(score => score.label !== "Saved paper").slice(0, 6).map(({ label, value, max }) => ({ label, value, max })),
          checklist: checklistCounts(s.path),
        };
      }),
    });
    setLink(`${location.origin}/shared-progress#${fragment}`);
    setCopied(false);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopied(true); } catch { setCopied(false); }
  }
  async function share() {
    try { await navigator.share({ title: "My ElevateU progress", text: "Here’s how my revision is going on ElevateU.", url: link }); } catch { /* cancelled */ }
  }
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="share-progress-heading">
    <h2 id="share-progress-heading" className="flex items-center gap-2 font-bold"><Share2 className="size-4 text-accent" aria-hidden="true" /> Share your progress with a parent or tutor</h2>
    <p className="mt-1 text-sm text-secondary">Make a read-only link showing your streak, this week’s study and how each subject is going. Whoever opens it can look, but can’t change anything.</p>
    <div className="mt-3 flex flex-wrap items-end gap-2">
      <label className="text-xs font-semibold">Name to show (optional)
        <input className="mt-1 block min-h-11 w-48 rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 text-sm" maxLength={40} value={name} onChange={e => { setName(e.target.value); setLink(""); }} placeholder="e.g. Sam" />
      </label>
      <button type="button" className="hub-soft min-h-11" onClick={create}>{link ? "Make a fresh link" : "Create link"}</button>
    </div>
    {link && <div className="mt-3 rounded-xl border border-[var(--surface-border)] p-3">
      <label className="text-xs font-semibold">Your link<input readOnly value={link} onFocus={e => e.target.select()} className="mt-1 block min-h-10 w-full rounded-lg border border-[var(--surface-border)] bg-primary-light px-2 text-xs" /></label>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="hub-soft min-h-10" onClick={() => void copy()}>{copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}{copied ? "Copied" : "Copy link"}</button>
        {typeof navigator !== "undefined" && "share" in navigator && <button type="button" className="hub-soft min-h-10" onClick={() => void share()}><Share2 className="size-4" aria-hidden="true" />Share…</button>}
        <a className="hub-link min-h-10" href={link} target="_blank" rel="noopener noreferrer">Preview</a>
      </div>
      <p className="mt-2 text-xs text-secondary">It’s a snapshot of today, so make a fresh link to share an update. Everything is stored in the link itself: nothing is uploaded.</p>
    </div>}
  </section>;
}
