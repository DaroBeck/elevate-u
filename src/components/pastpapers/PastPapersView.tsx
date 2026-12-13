"use client";

import { ArrowUpRight, Check, ChevronDown, Clock3, Download, FileText, Link2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { archiveFamily, archiveFamilyLabels, archiveFamilyProfile, archivePaperGroup, archiveTier, archiveSittingKey, archiveYearLabel, compareArchiveSittings, isExamSitting, compareTiers, defaultFilters, defaultLegacyArchive, filterArchive, hasRecordedScore, readArchiveSelection, writeArchiveSelection, type ArchiveFamily, type ArchiveFilters } from "@/lib/paperPractice";
import { TimedPaperSession } from "./TimedPaperSession";
import { PaperMistakeDialog } from "@/components/study/PaperMistakeDialog";
import type { MistakeSource } from "@/components/study/MistakeBank";
import { recordStudyVisit } from "@/components/study/studyStorage";
import type { StudySubject } from "@/lib/studyWorkspace";
import {
  gradeForScore,
  pastPaperKey,
  type PastPaper,
  type SubjectPastPapers,
} from "@/lib/pastPapers";

type GroupBy = "year" | "group";
type Scores = Record<string, string>;
function writtenPaper(paper: PastPaper): boolean {
  return Boolean(paper.questionPaper && paper.assessmentType !== "coursework" &&
    !/\.(?:zip|docx?)(?:$|[?#])/i.test(paper.questionPaper) &&
    !/externally set|non.exam assessment|coursework/i.test(paper.title));
}
const quietToggleGroup = "inline-flex flex-wrap items-center gap-0.5 rounded-lg bg-[var(--surface)] p-1 text-sm";


export function PastPapersView({
  data,
  storageKey,
  relatedLink,
  pilot = false,
  examDeskEnabled = false,
  studySubject,
}: {
  data: SubjectPastPapers | null;
  storageKey: string;
  relatedLink?: { href: string; label: string };
  pilot?: boolean;
  examDeskEnabled?: boolean;
  studySubject?: StudySubject;
}) {
  const [groupBy, setGroupBy] = useState<GroupBy>("year");
  const [variant, setVariant] = useState<string | null>(
    data?.variants?.[0] ?? null,
  );
  const [showModified, setShowModified] = useState(false);
  const defaultLegacy = pilot && defaultLegacyArchive(data?.papers ?? []);
  const [legacy, setLegacy] = useState(defaultLegacy);
  const [family, setFamily] = useState<ArchiveFamily>();
  const [filters, setFilters] = useState(defaultFilters);
  const [locationReady, setLocationReady] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  const [manualLink, setManualLink] = useState("");
  const [hideCompleted, setHideCompleted] = useState(false);
  const [activePaper, setActivePaper] = useState<PastPaper | null>(null);
  const [mistakePaper, setMistakePaper] = useState<MistakeSource | null>(null);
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

  const archivePapers = data?.papers;
  const familyProfile = useMemo(() => pilot && archivePapers ? archiveFamilyProfile(storageKey, archivePapers) : undefined, [archivePapers, pilot, storageKey]);
  const activeFamily = family && familyProfile?.families.includes(family) ? family : familyProfile?.defaultFamily;
  useEffect(() => {
    if (!pilot || !archivePapers) return;
    const key = new URLSearchParams(window.location.search).get("attempt");
    if (!key || key.length > 1300) return;
    const paper = archivePapers.find(p => writtenPaper(p) && pastPaperKey(p) === key);
    if (!paper) return;
    try {
      const attempt = JSON.parse(window.localStorage.getItem("elevateu:paper-attempt:" + storageKey + ":" + key) ?? "null");
      // Only resume a timer actually started in this browser; never start a new one.
      if (attempt && Number.isFinite(attempt.endsAt)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restore a saved practice session after reading browser storage
        setActivePaper(paper);
      }
    } catch { /* No usable saved attempt. */ }
  }, [archivePapers, pilot, storageKey]);

  function rememberAttempt(paper: PastPaper, started: boolean) {
    if (!studySubject) return;
    const url = new URL(window.location.href);
    if (started) url.searchParams.set("attempt", pastPaperKey(paper));
    else url.searchParams.delete("attempt");
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
    recordStudyVisit(studySubject, url.pathname + url.search, started ? paper.title : "Past Papers", true);
  }

  useEffect(() => {
    if (!pilot || !archivePapers) return;
    function loadFilters() {
      if (!archivePapers) return;
      const selection = readArchiveSelection(new URLSearchParams(window.location.search), archivePapers, storageKey, familyProfile);
      setFilters(selection.filters);
      setGroupBy(selection.groupBy);
      setLegacy(selection.legacy);
      setFamily(selection.family);
      setShowModified(selection.modified);
      setLocationReady(true);
    }
    loadFilters();
    window.addEventListener("popstate", loadFilters);
    return () => window.removeEventListener("popstate", loadFilters);
  }, [archivePapers, pilot, storageKey, familyProfile]);

  useEffect(() => {
    if (!pilot || !locationReady) return;
    const next = writeArchiveSelection(new URL(window.location.href), { legacy, modified: showModified, groupBy, family: activeFamily, filters }, defaultLegacy, familyProfile?.defaultFamily);
    if (next.href !== window.location.href) window.history.replaceState(null, "", next);
  }, [activeFamily, defaultLegacy, familyProfile, filters, groupBy, legacy, locationReady, pilot, showModified]);

  async function copyFilterLink() {
    const next = writeArchiveSelection(new URL(window.location.href), { legacy, modified: showModified, groupBy, family: activeFamily, filters }, defaultLegacy, familyProfile?.defaultFamily);
    next.searchParams.delete("attempt");
    try {
      await navigator.clipboard.writeText(next.href);
      setManualLink("");
      setShareFeedback("Link copied");
    } catch {
      setManualLink(next.href);
      setShareFeedback("Copy the link below");
    }
  }

  function setScore(paper: PastPaper, value: string) {
    setScores((prev) => ({ ...prev, [pastPaperKey(paper)]: value }));
  }

  function saveScore(paper: PastPaper) {
    const key = pastPaperKey(paper);
    const next = { ...saved };
    if (hasRecordedScore(scores[key])) next[key] = scores[key];
    else delete next[key];
    try {
      localStorage.setItem(lsKey, JSON.stringify(next));
    } catch {
      // ignore write failures
    }
    setSaved(next);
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
    if (activeFamily && familyProfile) return data.papers.filter(p => archiveFamily(p, familyProfile.kind) === activeFamily);
    return variant && !pilot
      ? data.papers.filter((p) => !p.variant || p.variant === variant)
      : data.papers;
  }, [activeFamily, data, familyProfile, pilot, variant]);

  const hasModified = allPapers.some((p) => p.modified && (!pilot || Boolean(p.legacy) === legacy));
  const scoped = allPapers.filter((p) => Boolean(p.modified) === showModified);
  const currentPapers = scoped.filter((p) => !p.legacy);
  const legacyPapers = scoped.filter((p) => p.legacy);
  const pilotScope = legacy ? legacyPapers : currentPapers;
  const matchedPapers = pilot ? filterArchive(pilotScope, filters, storageKey, familyProfile) : [];
  const archiveResult = hideCompleted ? matchedPapers.filter((p) => !hasRecordedScore(saved[pastPaperKey(p)])) : matchedPapers;
  const combinedLevel = storageKey.startsWith("a-level/") && allPapers.some((paper) => paper.qualificationLevel === "as-level");
  const availableQualifications = [...new Set(pilotScope.flatMap((p) => p.qualificationLevel ? [p.qualificationLevel] : []))];
  const selectionScope = filters.qualification ? pilotScope.filter((p) => p.qualificationLevel === filters.qualification) : pilotScope;
  const availableYears = [...new Set(selectionScope.map(archiveSittingKey))].sort((a, b) => compareArchiveSittings(a, b, "newest"));
  const availableGroups = [...new Set(selectionScope.map((p) => archivePaperGroup(p, storageKey)).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const availableTiers = [...new Set(selectionScope.map((p) => archiveTier(p, familyProfile)).filter(Boolean))].sort(compareTiers);
  const tierLabel = availableTiers.every((option) => ["Foundation", "Intermediate", "Higher", "Core", "Extended"].includes(option)) ? "Tier" : "Variant";

  const officialCollections = data?.collections?.length ? (
    <ul aria-label="Official assessment collections" className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
      {data.collections.map(link => (
        <li key={link.url}>
          <a href={link.url} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-accent hover:underline">
            {link.label}<ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  ) : null;
  const isAp = storageKey.startsWith("ap/");
  if (!data || data.papers.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
        <p className="text-sm text-secondary">
          {data?.archiveNote ?? "Past papers are being added for this subject. Check back soon."}
        </p>
        {data?.source && (
          <a href={data.source.url} target="_blank" rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-accent hover:underline">
            {data.source.label}<ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        )}
        {officialCollections}
      </div>
    );
  }

  const groupProps = {
    groupBy,
    storageKey,
    scores,
    saved,
    onScore: setScore,
    onSave: saveScore,
    onRemove: removeScore,
    onSit: pilot ? setActivePaper : undefined,
    onMistake: studySubject ? (paper: PastPaper) => {
      const url = new URL(window.location.href);
      url.searchParams.delete("attempt");
      setMistakePaper({
        title: paper.title + " · " + paper.session,
        subject: [studySubject.level, studySubject.name, studySubject.board].filter(Boolean).join(" "),
        href: url.pathname + url.search,
        paperUrl: paper.questionPaper,
      });
    } : undefined,
    showQualifications: combinedLevel,
  };

  const mistakeDialog = mistakePaper ? <PaperMistakeDialog source={mistakePaper} close={() => setMistakePaper(null)} /> : null;

  if (pilot) {
    const hasFilters = filters.group || filters.year || filters.variant || filters.order !== "newest" || filters.qualification || hideCompleted;
    const setSpecification = (isLegacy: boolean) => {
      setLegacy(isLegacy);
      setShowModified(false);
      setFilters(defaultFilters);
    };
    return (
      <div className="mt-6">
        <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="text-xs font-medium text-secondary">Specification</span>
              <div aria-label="Specification" role="group" className={quietToggleGroup}>
                <ToggleButton quiet active={!legacy} onClick={() => setSpecification(false)}>Current</ToggleButton>
                <ToggleButton quiet active={legacy} onClick={() => setSpecification(true)}>Legacy</ToggleButton>
              </div>
            </div>
            {familyProfile && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="text-xs font-medium text-secondary">{familyProfile.kind === "edexcel" ? "Course format" : "Grading scale"}</span>
                <div aria-label={familyProfile.kind === "edexcel" ? "Course format" : "Grading scale"} role="group" className={quietToggleGroup}>
                  {familyProfile.families.map(option => (
                    <ToggleButton key={option} quiet active={activeFamily === option} onClick={() => {
                      setFamily(option);
                      setShowModified(false);
                      setFilters({ ...defaultFilters, order: filters.order });
                    }}>{archiveFamilyLabels[option]}</ToggleButton>
                  ))}
                </div>
              </div>
            )}
            {data.source && (
              <a href={data.source.url} className="inline-flex items-center gap-1.5 rounded-md text-sm text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                target="_blank" rel="noopener noreferrer">
                {data.source.label}<ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
          {legacy && (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-secondary">
              <p>Older papers may differ in content and format.</p>
              {data.legacySource && (
                <a href={data.legacySource.url} className="inline-flex items-center gap-1 text-accent underline-offset-4 hover:underline"
                  target="_blank" rel="noopener noreferrer">
                  {data.legacySource.label}<ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
          {data.archiveNote && <p className="mt-3 text-sm text-secondary">{data.archiveNote}</p>}
          {officialCollections}
          {(combinedLevel || relatedLink) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              {combinedLevel && (
                <div role="group" aria-label="Qualification" className={quietToggleGroup}>
                  <ToggleButton quiet active={!filters.qualification} onClick={() => setFilters({ ...defaultFilters, order: filters.order })}>
                    All qualifications
                  </ToggleButton>
                  {(["a-level", "as-level"] as const).filter((option) => availableQualifications.includes(option)).map((option) => (
                    <ToggleButton key={option} quiet active={filters.qualification === option}
                      onClick={() => setFilters({ ...defaultFilters, order: filters.order, qualification: option })}>
                      {option === "as-level" ? "AS Level" : "A Level"}
                    </ToggleButton>
                  ))}
                </div>
              )}
              {relatedLink && <Link href={relatedLink.href} className="text-sm font-medium text-accent hover:underline">{relatedLink.label}</Link>}
            </div>
          )}
          <div className={`mt-5 grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-4 ${availableTiers.length ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
            {availableTiers.length > 0 && (
              <ArchiveSelect label={tierLabel} value={filters.variant} onChange={(variant) => setFilters({ ...filters, variant })}>
                <option value="">{tierLabel === "Tier" ? "All tiers" : "All variants"}</option>
                {availableTiers.map((tier) => <option key={tier}>{tier}</option>)}
              </ArchiveSelect>
            )}
            <ArchiveSelect label={isAp ? "Section / task" : "Paper / unit"} value={filters.group} onChange={(group) => setFilters({ ...filters, group })}>
              <option value="">{isAp ? "All sections and tasks" : "All papers"}</option>
              {availableGroups.map((group) => <option key={group}>{group}</option>)}
            </ArchiveSelect>
            <ArchiveSelect label="Exam sitting / material" value={filters.year} onChange={(year) => setFilters({ ...filters, year })}>
              <option value="">All sittings and materials</option>
              {availableYears.some(isExamSitting) && (
                <optgroup label="Exam sittings">
                  {availableYears.filter(isExamSitting).map((year) => <option key={year} value={year}>{year}</option>)}
                </optgroup>
              )}
              {availableYears.some((year) => !isExamSitting(year)) && (
                <optgroup label="Other materials">
                  {availableYears.filter((year) => !isExamSitting(year)).map((year) => <option key={year} value={year}>{archiveYearLabel(year)}</option>)}
                </optgroup>
              )}
            </ArchiveSelect>
            <ArchiveSelect label="Sort" value={filters.order} onChange={(order) => setFilters({ ...filters, order: order === "oldest" ? "oldest" : "newest" })}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </ArchiveSelect>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--surface-border)] pt-4">
            <div className="flex flex-wrap items-center gap-3">
              <div role="group" aria-label="Group papers" className={quietToggleGroup}>
                <ToggleButton quiet active={groupBy === "year"} onClick={() => setGroupBy("year")}>By Sitting</ToggleButton>
                <ToggleButton quiet active={groupBy === "group"} onClick={() => setGroupBy("group")}>By Paper / Unit</ToggleButton>
              </div>
              <label className="flex items-center gap-2 text-sm text-secondary" title="A paper counts as completed once you save a score.">
                <input type="checkbox" className="size-4 accent-accent" checked={hideCompleted} onChange={(event) => setHideCompleted(event.target.checked)} />
                Hide completed papers
              </label>
              {hasModified && (
                <label className="flex items-center gap-2 text-sm text-secondary">
                  <input type="checkbox" checked={showModified} onChange={(event) => { setShowModified(event.target.checked); setFilters(defaultFilters); }} />
                  Modified papers only
                </label>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm tabular-nums text-secondary" role="status">{archiveResult.length} {archiveResult.length === 1 ? "paper" : "papers"}</p>
              {hasFilters && <button type="button" className="text-sm font-medium text-accent underline-offset-4 hover:underline" onClick={() => { setFilters(defaultFilters); setHideCompleted(false); }}>Reset filters</button>}
              <button type="button" onClick={copyFilterLink} className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-accent underline-offset-4 hover:underline" onBlur={() => { if (!manualLink) setShareFeedback(""); }}>
                <Link2 className="size-4" aria-hidden="true" /> Copy filter link
              </button>
              <span className="text-xs text-secondary" role="status">{shareFeedback}</span>
            </div>
          </div>
          {manualLink && (
            <input className="mt-3 w-full rounded-md border border-[var(--surface-border)] bg-primary-light p-2 text-sm"
              aria-label="Filter link" value={manualLink} readOnly onFocus={(event) => event.target.select()} />
          )}
        </div>

        {archiveResult.length > 0 ? (
          <PaperGroups papers={archiveResult} order={filters.order} {...groupProps} />
        ) : (
          <p className="mt-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-6 text-center text-sm text-secondary">
            {!pilotScope.length ? (legacy ? "No verified legacy papers are linked here yet." : "No verified current papers are linked here yet.") : hideCompleted && matchedPapers.length ? "You’ve saved a score for every paper in this view." : "No papers match these filters."}
          </p>
        )}
        {mistakeDialog}
        {activePaper && <TimedPaperSession key={pastPaperKey(activePaper)} paper={activePaper} storageKey={storageKey} subject={studySubject} examDeskEnabled={examDeskEnabled} onRemember={(started) => rememberAttempt(activePaper, started)} onClose={() => { const url = new URL(window.location.href); url.searchParams.delete("attempt"); if (url.href !== window.location.href) window.history.replaceState(null, "", url); setActivePaper(null); }} />}
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-full border border-white/15 p-0.5 text-sm">
          <ToggleButton active={groupBy === "year"} onClick={() => setGroupBy("year")}>
            By Sitting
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

      {mistakeDialog}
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

function ArchiveSelect({
  label, value, onChange, children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-secondary">{label}</label>
      <div className="relative">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)}
          className="min-h-10 w-full appearance-none rounded-xl border border-[var(--surface-border-strong)] bg-primary-light px-3.5 pr-10 text-sm text-foreground outline-none transition-colors hover:border-accent/45 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20">
          {children}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-secondary" />
      </div>
    </div>
  );
}

function ToggleButton({
  active,
  onClick,
  children,
  quiet = false,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  quiet?: boolean;
}) {
  const style = quiet
    ? `rounded-md px-3 py-1.5 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/40 ${active ? "bg-accent/12 text-accent" : "text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground"}`
    : `rounded-full px-3.5 py-1.5 font-medium transition-colors ${active ? "bg-accent text-primary" : "text-secondary hover:text-foreground"}`;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={style}>
      {children}
    </button>
  );
}

type GroupProps = {
  papers: PastPaper[];
  groupBy: GroupBy;
  storageKey?: string;
  order?: ArchiveFilters["order"];
  showQualifications?: boolean;
  onSit?: (paper: PastPaper) => void;
  onMistake?: (paper: PastPaper) => void;
  scores: Scores;
  saved: Scores;
  onScore: (paper: PastPaper, value: string) => void;
  onSave: (paper: PastPaper) => void;
  onRemove: (paper: PastPaper) => void;
};

function PaperGroups({
  papers,
  groupBy,
  storageKey,
  order = "newest",
  showQualifications,
  onSit,
  onMistake,
  scores,
  saved,
  onScore,
  onSave,
  onRemove,
}: GroupProps) {
  const groups = useMemo(() => {
    const map = new Map<string, PastPaper[]>();
    for (const paper of papers) {
      const key = groupBy === "year" ? archiveSittingKey(paper) : archivePaperGroup(paper, storageKey) || archiveYearLabel(archiveSittingKey(paper));
      (map.get(key) ?? map.set(key, []).get(key)!).push(paper);
    }
    const entries = [...map.entries()];
    entries.sort((a, b) =>
      groupBy === "year"
        ? compareArchiveSittings(a[0], b[0], order)
        : a[0].localeCompare(b[0], undefined, { numeric: true }),
    );
    return entries;
  }, [papers, groupBy, order, storageKey]);

  return (
    <div className="mt-6 space-y-8">
      {groups.map(([heading, groupPapers]) => {
        const completed = groupPapers.filter(
          (p) => hasRecordedScore(saved[pastPaperKey(p)]),
        ).length;
        return (
          <section key={heading}>
            <div className="flex items-baseline gap-3">
              <h3 className="text-xl font-bold text-foreground">{groupBy === "year" ? archiveYearLabel(heading) : heading}</h3>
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
                    quiet={Boolean(onSit)}
                    showYear={groupBy === "group"}
                    showQualification={showQualifications}
                    value={scores[key] ?? ""}
                    dirty={(scores[key] ?? "") !== (saved[key] ?? "")}
                    hasSaved={(saved[key] ?? "") !== ""}
                    onChange={(v) => onScore(paper, v)}
                    onSave={() => onSave(paper)}
                    onRemove={() => onRemove(paper)}
                    onSit={onSit && writtenPaper(paper) ? () => onSit(paper) : undefined}
                    onMistake={onMistake && writtenPaper(paper) ? () => onMistake(paper) : undefined}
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
  showQualification,
  value,
  dirty,
  hasSaved,
  onChange,
  onSave,
  onRemove,
  onSit,
  onMistake,
  quiet = false,
}: {
  paper: PastPaper;
  showYear: boolean;
  showQualification?: boolean;
  value: string;
  dirty: boolean;
  hasSaved: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  onRemove: () => void;
  onSit?: () => void;
  onMistake?: () => void;
  quiet?: boolean;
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
    <div className={`flex flex-col rounded-2xl border p-4 ${quiet ? "border-[var(--surface-border)] bg-[var(--surface)]" : "border-white/10 bg-white/5"}`}>
      <p className="font-semibold text-foreground">{paper.title}</p>
      <p className="mt-0.5 text-sm text-secondary">
        {showQualification && paper.qualificationLevel ? `${paper.qualificationLevel === "as-level" ? "AS Level" : "A Level"} · ` : ""}{quiet || showYear ? paper.session : paper.group}{paper.modified ? ` · ${paper.modificationLabel ?? "Modified format"}` : ""}
      </p>
      {paper.code && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-secondary">
          <FileText className="size-3.5" aria-hidden="true" />
          {paper.code}{onSit && paper.durationMinutes ? ` · ${paper.durationMinutes} min` : ""}
        </p>
      )}

      <div className="mt-3 flex items-center gap-2">
        <label className={`flex flex-1 items-center justify-between gap-2 rounded-lg border py-2 text-sm ${quiet ? "border-[var(--surface-border)] px-2.5" : "border-dashed border-white/15 px-3"}`}>
          <span className={quiet ? "whitespace-nowrap text-secondary" : "text-secondary"}>Your score</span>
          <span className={quiet ? "flex shrink-0 items-center gap-1" : "flex items-center gap-1"}>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={paper.maxMarks}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="—"
              aria-label={`Your score for ${paper.title}`}
              className={`${quiet ? "w-8 tabular-nums" : "w-12"} bg-transparent text-right text-foreground placeholder:text-secondary focus:outline-none`}
            />
            <span className={quiet ? "whitespace-nowrap text-secondary" : "text-secondary"}>/ {paper.maxMarks ?? "—"}</span>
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
        {onSit && (
          <button type="button" onClick={onSit} className="inline-flex items-center justify-center gap-2 rounded-full border border-accent/25 bg-accent/8 px-3 py-2 text-sm font-semibold text-accent hover:bg-accent/15">
            <Clock3 className="size-4" aria-hidden="true" /> {paper.assessmentType === "free-response" ? "Practise section" : "Sit paper"}
          </button>
        )}
        {onMistake && <button type="button" onClick={onMistake} className="min-h-10 rounded-full px-3 text-sm font-medium text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground">Add to Mistake Bank</button>}
        <PaperButton href={paper.questionPaper} primary quiet={quiet}>
          {paper.questionPaperLabel ?? (/\.zip(?:$|[?#])/i.test(paper.questionPaper ?? "") ? "Exam materials (ZIP)" : /\.docx?(?:$|[?#])/i.test(paper.questionPaper ?? "") ? "Question paper (Word)" : paper.assessmentType === "free-response" ? "Free-response questions" : paper.assessmentType === "coursework" || /externally set|non.exam assessment|coursework/i.test(paper.title) ? "Official assessment task" : "Question Paper")}
        </PaperButton>
        <PaperButton href={paper.markScheme} quiet={quiet}>{paper.markSchemeLabel ?? (paper.assessmentType === "free-response" ? "Scoring guidelines" : "Mark Scheme")}</PaperButton>
        {paper.examinerReport && (
          <PaperButton href={paper.examinerReport} quiet={quiet}>
            Examiner&apos;s Report
          </PaperButton>
        )}
        {paper.extras?.map((extra) => (
          <PaperButton key={extra.label + extra.url} href={extra.url} quiet={quiet}>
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
  quiet = false,
  children,
}: {
  href?: string;
  primary?: boolean;
  quiet?: boolean;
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
        quiet
          ? (primary ? "bg-[var(--surface-strong)] text-foreground hover:bg-accent/10" : "text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground")
          : primary
            ? "bg-accent/15 text-accent hover:bg-accent/25"
            : "text-secondary hover:bg-white/5 hover:text-foreground"
      }`}
    >
      <Download className="size-4" aria-hidden="true" />
      {children}
    </a>
  );
}
