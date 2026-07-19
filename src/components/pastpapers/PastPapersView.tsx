"use client";

import { ArrowUpRight, Check, Download, FileText, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  gradeForScore,
  pastPaperKey,
  type PastPaper,
  type SubjectPastPapers,
} from "@/lib/pastPapers";

type GroupBy = "year" | "group";
type Scores = Record<string, string>;

export function PastPapersView({
  data,
  storageKey,
  relatedLink,
}: {
  data: SubjectPastPapers | null;
  storageKey: string;
  relatedLink?: { href: string; label: string };
}) {
  const [groupBy, setGroupBy] = useState<GroupBy>("year");
  const [variant, setVariant] = useState<string | null>(
    data?.variants?.[0] ?? null,
  );
  const [showModified, setShowModified] = useState(false);
  // `scores` = current (possibly-unsaved) values; `saved` = what's persisted.
  const [scores, setScores] = useState<Scores>({});
  const [saved, setSaved] = useState<Scores>({});

  const lsKey = `elevateu:pastpapers:${storageKey}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(lsKey);
      const parsed = raw ? (JSON.parse(raw) as Scores) : {};
      /* eslint-disable react-hooks/set-state-in-effect -- hydrating saved scores from localStorage on mount */
      setScores(parsed);
      setSaved(parsed);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      // ignore malformed storage
    }
  }, [lsKey]);

  function setScore(paper: PastPaper, value: string) {
    setScores((prev) => ({ ...prev, [pastPaperKey(paper)]: value }));
  }

  function saveScore(paper: PastPaper) {
    setScores((current) => {
      const key = pastPaperKey(paper);
      const next = { ...current };
      if ((next[key] ?? "") === "") delete next[key];
      try {
        localStorage.setItem(lsKey, JSON.stringify(next));
      } catch {
        // ignore write failures
      }
      setSaved(next);
      return next;
    });
  }

  // Clear a recorded score entirely (both the input and the saved value).
  function removeScore(paper: PastPaper) {
    const key = pastPaperKey(paper);
    setScores((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setSaved((current) => {
      const next = { ...current };
      delete next[key];
      try {
        localStorage.setItem(lsKey, JSON.stringify(next));
      } catch {
        // ignore write failures
      }
      return next;
    });
  }

  const allPapers = useMemo(() => {
    if (!data) return [];
    return variant
      ? data.papers.filter((p) => !p.variant || p.variant === variant)
      : data.papers;
  }, [data, variant]);

  const hasModified = allPapers.some((p) => p.modified);
  const scoped = allPapers.filter((p) => Boolean(p.modified) === showModified);
  const currentPapers = scoped.filter((p) => !p.legacy);
  const legacyPapers = scoped.filter((p) => p.legacy);

  if (!data || data.papers.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
        <p className="text-sm text-secondary">
          Past papers are being added for this subject — check back soon.
        </p>
      </div>
    );
  }

  const groupProps = {
    groupBy,
    scores,
    saved,
    onScore: setScore,
    onSave: saveScore,
    onRemove: removeScore,
  };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-full border border-white/15 p-0.5 text-sm">
          <ToggleButton active={groupBy === "year"} onClick={() => setGroupBy("year")}>
            By Year
          </ToggleButton>
          <ToggleButton active={groupBy === "group"} onClick={() => setGroupBy("group")}>
            By Paper / Unit
          </ToggleButton>
        </div>

        {data.variants && data.variants.length > 0 && (
          <div className="inline-flex rounded-full border border-white/15 p-0.5 text-sm">
            {data.variants.map((v) => (
              <ToggleButton key={v} active={variant === v} onClick={() => setVariant(v)}>
                {v}
              </ToggleButton>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowModified((v) => !v)}
          aria-pressed={showModified}
          className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
            showModified
              ? "border-accent bg-accent text-primary"
              : "border-white/15 text-secondary hover:border-accent hover:text-accent"
          }`}
        >
          {showModified ? "Showing modified papers" : "Modified papers"}
        </button>

        {relatedLink && (
          <Link
            href={relatedLink.href}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-4 py-1.5 text-sm text-secondary transition-colors hover:border-accent hover:text-accent"
          >
            {relatedLink.label}
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      {showModified && !hasModified ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
          <p className="text-sm text-secondary">
            No modified papers for this subject yet. Modified (enlarged, braille,
            coloured-paper, etc.) versions will appear here when available.
          </p>
        </div>
      ) : (
        <PaperGroups papers={currentPapers} {...groupProps} />
      )}

      {legacyPapers.length > 0 && (
        <div className="mt-12">
          <h2 className="text-lg font-bold text-foreground">
            Legacy / Old Specification
          </h2>
          <p className="mt-1 text-sm text-secondary">
            These papers are from a withdrawn specification and may not match the
            current course.
          </p>
          <PaperGroups papers={legacyPapers} {...groupProps} />
        </div>
      )}
    </div>
  );
}

function ToggleButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
        active ? "bg-accent text-primary" : "text-secondary hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

type GroupProps = {
  papers: PastPaper[];
  groupBy: GroupBy;
  scores: Scores;
  saved: Scores;
  onScore: (paper: PastPaper, value: string) => void;
  onSave: (paper: PastPaper) => void;
  onRemove: (paper: PastPaper) => void;
};

function PaperGroups({
  papers,
  groupBy,
  scores,
  saved,
  onScore,
  onSave,
  onRemove,
}: GroupProps) {
  const groups = useMemo(() => {
    const map = new Map<string, PastPaper[]>();
    for (const paper of papers) {
      const key = groupBy === "year" ? String(paper.year) : paper.group;
      (map.get(key) ?? map.set(key, []).get(key)!).push(paper);
    }
    const entries = [...map.entries()];
    entries.sort((a, b) =>
      groupBy === "year" ? Number(b[0]) - Number(a[0]) : a[0].localeCompare(b[0]),
    );
    return entries;
  }, [papers, groupBy]);

  return (
    <div className="mt-6 space-y-8">
      {groups.map(([heading, groupPapers]) => {
        const completed = groupPapers.filter(
          (p) => (saved[pastPaperKey(p)] ?? "") !== "",
        ).length;
        return (
          <section key={heading}>
            <div className="flex items-baseline gap-3">
              <h3 className="text-xl font-bold text-foreground">{heading}</h3>
              <span className="text-sm text-secondary">
                {completed}/{groupPapers.length} completed
              </span>
            </div>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {groupPapers.map((paper) => {
                const key = pastPaperKey(paper);
                return (
                  <PaperCard
                    key={key}
                    paper={paper}
                    showYear={groupBy === "group"}
                    value={scores[key] ?? ""}
                    dirty={(scores[key] ?? "") !== (saved[key] ?? "")}
                    hasSaved={(saved[key] ?? "") !== ""}
                    onChange={(v) => onScore(paper, v)}
                    onSave={() => onSave(paper)}
                    onRemove={() => onRemove(paper)}
                  />
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function PaperCard({
  paper,
  showYear,
  value,
  dirty,
  hasSaved,
  onChange,
  onSave,
  onRemove,
}: {
  paper: PastPaper;
  showYear: boolean;
  value: string;
  dirty: boolean;
  hasSaved: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  const num = value.trim() === "" ? NaN : Number(value);
  const pct =
    paper.maxMarks && Number.isFinite(num)
      ? Math.round((num / paper.maxMarks) * 100)
      : null;
  const grade = Number.isFinite(num)
    ? gradeForScore(num, paper.gradeBoundaries)
    : null;

  return (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="font-semibold text-foreground">{paper.title}</p>
      <p className="mt-0.5 text-sm text-secondary">
        {showYear ? paper.session : paper.group}
      </p>
      {paper.code && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-secondary">
          <FileText className="size-3.5" aria-hidden="true" />
          {paper.code}
        </p>
      )}

      <div className="mt-3 flex items-center gap-2">
        <label className="flex flex-1 items-center justify-between gap-2 rounded-lg border border-dashed border-white/15 px-3 py-2 text-sm">
          <span className="text-secondary">Your score</span>
          <span className="flex items-center gap-1">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={paper.maxMarks}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="—"
              aria-label={`Your score for ${paper.title}`}
              className="w-12 bg-transparent text-right text-foreground placeholder:text-secondary focus:outline-none"
            />
            <span className="text-secondary">/ {paper.maxMarks ?? "—"}</span>
          </span>
        </label>
        <button
          type="button"
          onClick={onSave}
          disabled={!dirty}
          className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            dirty
              ? "bg-accent/15 text-accent hover:bg-accent/25"
              : "text-secondary/60"
          }`}
        >
          {dirty ? (
            "Save"
          ) : (
            <span className="flex items-center gap-1">
              <Check className="size-4" aria-hidden="true" /> Saved
            </span>
          )}
        </button>
      </div>

      {(value.trim() !== "" || hasSaved) && (
        <div className="mt-2 flex items-center gap-3 text-sm">
          {pct !== null && <span className="text-secondary">{pct}%</span>}
          {grade ? (
            <span className="font-semibold text-accent">Grade {grade}</span>
          ) : (
            pct !== null && (
              <span className="text-xs text-secondary/60">
                grade pending boundaries
              </span>
            )
          )}
          {hasSaved && (
            <button
              type="button"
              onClick={onRemove}
              className="ml-auto flex items-center gap-1 text-xs text-secondary/70 transition-colors hover:text-red-400"
            >
              <X className="size-3.5" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-col gap-1.5">
        <PaperButton href={paper.questionPaper} primary>
          Question Paper
        </PaperButton>
        <PaperButton href={paper.markScheme}>Mark Scheme</PaperButton>
        {paper.examinerReport && (
          <PaperButton href={paper.examinerReport}>
            Examiner&apos;s Report
          </PaperButton>
        )}
        {paper.extras?.map((extra) => (
          <PaperButton key={extra.label + extra.url} href={extra.url}>
            {extra.label}
          </PaperButton>
        ))}
      </div>
    </div>
  );
}

function PaperButton({
  href,
  primary = false,
  children,
}: {
  href?: string;
  primary?: boolean;
  children: React.ReactNode;
}) {
  if (!href) {
    return (
      <span className="flex items-center justify-center gap-2 rounded-full px-3 py-2 text-sm text-secondary/50">
        <Download className="size-4" aria-hidden="true" />
        {children} (coming soon)
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors ${
        primary
          ? "bg-accent/15 text-accent hover:bg-accent/25"
          : "text-secondary hover:bg-white/5 hover:text-foreground"
      }`}
    >
      <Download className="size-4" aria-hidden="true" />
      {children}
    </a>
  );
}
