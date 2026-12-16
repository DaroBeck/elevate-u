"use client";

import Link from "next/link";
import { Bookmark, BookmarkCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { emptySubjectDefaultOptions, type SetupSpecification, hasSubjectDefaultOptions, type StudySubjectDefaults, type SubjectDefaultOptions } from "@/lib/studySubjectDefaults";
import { SubjectDefaultsDialog } from "./SubjectDefaultFields";
import { fetchSubjectDefaultOptions } from "./subjectDefaultOptions";
import type { StudySubject } from "@/lib/studyWorkspace";
import { addStudySubject, recordStudyVisit, toggleStudySubject, useStudy } from "./studyStorage";

export function SubjectStudyActions({ subject, label, specs = [] }: { subject: StudySubject; label: string; specs?: SetupSpecification[] }) {
  const [error, setError] = useState(false);
  const [confirmedPath, setConfirmedPath] = useState("");
  const [pending, setPending] = useState(false);
  const [defaultsOptions, setDefaultsOptions] = useState<SubjectDefaultOptions>();
  const { path, name, level, board } = subject;
  const pinned = useStudy().subjects.some(s => s.path === path);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("attempt") && !params.has("item")) recordStudyVisit({ path, name, level, board }, window.location.pathname + window.location.search, label);
  }, [path, name, level, board, label]);
  function add(defaults?: StudySubjectDefaults) {
    const ok = addStudySubject(defaults ? { ...subject, defaults } : subject);
    setError(!ok);
    setConfirmedPath(ok ? path : "");
    return ok;
  }
  async function pin() {
    if (pinned) {
      setError(!toggleStudySubject(subject));
      setConfirmedPath("");
      return;
    }
    if (pending) return;
    setError(false);
    setPending(true);
    try {
      const options = await fetchSubjectDefaultOptions(path);
      if (hasSubjectDefaultOptions(options) || specs.length) setDefaultsOptions(options);
      else add();
    } catch { if (specs.length) setDefaultsOptions(emptySubjectDefaultOptions); else add(); } finally { setPending(false); }
  }
  return (
    <div>
      <button type="button" aria-pressed={pinned} disabled={pending} aria-busy={pending} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-sm font-semibold text-foreground hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        onClick={pin}>
        {pinned ? <BookmarkCheck aria-hidden="true" className="size-4 text-accent" /> : <Bookmark aria-hidden="true" className="size-4 text-accent" />}
        {pinned ? "Pinned" : "Pin to My Subjects"}
      </button>
      {confirmedPath === path && pinned && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-accent/30 bg-accent/10 px-3 text-sm">
          <span role="status">Added to My Subjects.</span>
          <Link href="/my-subjects" className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">View My Subjects</Link>
          <button type="button" aria-label="Dismiss saved subject confirmation" className="ml-auto inline-flex size-11 items-center justify-center rounded-lg hover:bg-[var(--surface-strong)]" onClick={() => setConfirmedPath("")}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {defaultsOptions && <SubjectDefaultsDialog subject={subject} options={defaultsOptions} specs={specs} onSave={add} onClose={() => setDefaultsOptions(undefined)} />}
      {error && <p role="status" className="mt-1 text-xs text-secondary">This browser couldn’t save that change.</p>}
    </div>
  );
}
