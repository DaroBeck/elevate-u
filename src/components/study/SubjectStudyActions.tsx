"use client";

import { useAccountSubjectPaths } from "@/components/auth/AccountStatus";
import Link from "next/link";
import { addToDeskLabel, deskSubjectsHref } from "@/lib/deskNavigation";
import { FolderPlus, FolderCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { emptySubjectDefaultOptions, type SetupSpecification, hasSubjectDefaultOptions, type StudySubjectDefaults, type SubjectDefaultOptions } from "@/lib/studySubjectDefaults";
import { SubjectDefaultsDialog } from "./SubjectDefaultFields";
import { fetchSubjectDefaultOptions } from "./subjectDefaultOptions";
import type { StudySubject } from "@/lib/studyWorkspace";
import { SUBJECT_SUPPORT_HREF, subjectAddBlockText } from "@/lib/subjectLimits";
import { addStudySubject, recordStudyVisit, studySubjectAddBlock, useStudy } from "./studyStorage";

export function SubjectStudyActions({ subject, label, specs = [] }: { subject: StudySubject; label: string; specs?: SetupSpecification[] }) {
  const [error, setError] = useState("");
  const [showSupport, setShowSupport] = useState(false);
  const [confirmedPath, setConfirmedPath] = useState("");
  const [pending, setPending] = useState(false);
  const [defaultsOptions, setDefaultsOptions] = useState<SubjectDefaultOptions>();
  const accountPaths = useAccountSubjectPaths();
  const { path, name, level, board } = subject;
  const pinned = useStudy().subjects.some(s => s.path === path);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("attempt") && !params.has("item")) recordStudyVisit({ path, name, level, board }, window.location.pathname + window.location.search, label);
  }, [path, name, level, board, label]);
  function add(defaults?: StudySubjectDefaults) {
    const ok = addStudySubject(defaults ? { ...subject, defaults } : subject, accountPaths);
    setError(ok ? "" : "This browser couldn’t save that change.");
    setConfirmedPath(ok ? path : "");
    return ok;
  }
  async function pin() {
    if (pending || pinned) return;
    setError("");
    setShowSupport(false);
    const block = studySubjectAddBlock(path, accountPaths);
    if (block) { setError(subjectAddBlockText(block)); setShowSupport(true); return; }
    setPending(true);
    try {
      const options = await fetchSubjectDefaultOptions(path);
      if (hasSubjectDefaultOptions(options) || specs.length) setDefaultsOptions(options);
      else add();
    } catch { if (specs.length) setDefaultsOptions(emptySubjectDefaultOptions); else add(); } finally { setPending(false); }
  }
  const actionClass = "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-sm font-semibold text-foreground hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  return (
    <div>
      {pinned ? <Link href={deskSubjectsHref} className={actionClass}>
        <FolderCheck aria-hidden="true" className="size-4 text-accent" /> On my desk
      </Link> : <button type="button" disabled={pending} aria-busy={pending} className={actionClass} onClick={pin}>
        <FolderPlus aria-hidden="true" className="size-4 text-accent" /> {addToDeskLabel}
      </button>}
      {confirmedPath === path && pinned && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-accent/30 bg-accent/10 px-3 text-sm">
          <span role="status">Added to My Desk.</span>
          <Link href={deskSubjectsHref} className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">View my desk</Link>
          <button type="button" aria-label="Dismiss saved subject confirmation" className="ml-auto inline-flex size-11 items-center justify-center rounded-lg hover:bg-[var(--surface-strong)]" onClick={() => setConfirmedPath("")}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {defaultsOptions && <SubjectDefaultsDialog subject={subject} options={defaultsOptions} specs={specs} onSave={add} onClose={() => setDefaultsOptions(undefined)} />}
      {error && <p role="status" className="mt-1 text-xs text-secondary">{error} {showSupport && <Link href={SUBJECT_SUPPORT_HREF} className="inline-flex min-h-11 items-center font-semibold text-accent underline">Contact support</Link>}</p>}
    </div>
  );
}
