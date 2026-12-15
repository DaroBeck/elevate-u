"use client";

import { ArrowUpRight, Check, ChevronDown, Clock3, FileText, Flag, Link2, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { archiveFamily, archiveFamilyLabels, archiveFamilyProfile, archivePaperGroup, archiveTier, archiveSittingKey, archiveYearLabel, compareArchiveSittings, isExamSitting, compareTiers, defaultFilters, defaultLegacyArchive, filterArchive, hasRecordedScore, paperMatchesSearch, readArchiveSelection, writeArchiveSelection, type ArchiveFamily, type ArchiveFilters } from "@/lib/paperPractice";
import { checklistChange, checklistSnapshot, markPaperManually, notifyChecklistChanged, paperAttemptKey, paperScoresKey, rememberDeskPapers, rememberPaperScoreLabels, storeAutomaticCompletions, storePaperScoreLabel } from "@/lib/paperChecklist";
import { PaperReviewDialog } from "@/components/study/PaperReviewDialog";
import { paperDocuments, paperReportLabel } from "@/lib/resourceInbox";
import { ReportResource } from "@/components/subjects/ReportResource";
import { TimedPaperSession } from "./TimedPaperSession";
import { recordStudyVisit } from "@/components/study/studyStorage";
import { nextArchivePaper } from "@/lib/nextArchivePaper";
import type { StudySubject } from "@/lib/studyWorkspace";
import {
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
  const [availableMinutes, setAvailableMinutes] = useState("");
  const [checklistReady, setChecklistReady] = useState(false);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [checklistFeedback, setChecklistFeedback] = useState("");
  const [activePaper, setActivePaper] = useState<PastPaper | null>(null);
  const [reviewPaper, setReviewPaper] = useState<PastPaper | null>(null);
  const [reportPaper, setReportPaper] = useState<PastPaper | null>(null);
  const reportDialog = useRef<HTMLDialogElement>(null);
  const reportHeading = useId();
  const [reportLevel, reportSubject, reportBoard] = storageKey.split("/");
  const reportTarget = studySubject ? { level: reportLevel, subject: reportSubject, board: reportBoard, section: "past-papers" } : undefined;
  useEffect(() => {
    const dialog = reportDialog.current;
    if (reportPaper && dialog && !dialog.open) dialog.showModal();
  }, [reportPaper]);
  const paperReport = reportTarget && reportPaper && (
    <dialog ref={reportDialog} aria-labelledby={reportHeading} onClose={() => setReportPaper(null)}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-auto rounded-2xl border border-[var(--surface-border-strong)] bg-primary-light p-4 text-foreground backdrop:bg-black/70 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={reportHeading} className="text-base font-bold">Report a missing or broken resource</h2>
        <button type="button" aria-label="Close resource report" className="grid size-11 shrink-0 place-items-center rounded-lg border border-[var(--surface-border)]" onClick={() => reportDialog.current?.close()}><X className="size-4" aria-hidden="true" /></button>
      </div>
      <ReportResource key={pastPaperKey(reportPaper)} target={{...reportTarget, level:reportPaper.qualificationLevel??reportTarget.level, paperKey:pastPaperKey(reportPaper)}} initialItem={paperReportLabel(reportPaper)} documents={paperDocuments(reportPaper)} inline />
    </dialog>
  );
  // `scores` = current (possibly-unsaved) values; `saved` = what's persisted.
  const [scores, setScores] = useState<Scores>({});
  const [saved, setSaved] = useState<Scores>({});

  const lsKey = paperScoresKey(storageKey);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(lsKey);
      const parsed: Scores = raw ? JSON.parse(raw) ?? {} : {};
      /* eslint-disable react-hooks/set-state-in-effect -- hydrating saved scores from localStorage on mount */
      setScores(parsed);
      setSaved(parsed);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      // ignore malformed storage
    }
  }, [lsKey]);

  const archivePapers = data?.papers;
  useEffect(() => {
    if (!archivePapers?.length) return;
    rememberDeskPapers(storageKey, archivePapers);
    rememberPaperScoreLabels(storageKey, archivePapers, saved);
    let timer: number | undefined;
    function refresh() {
      window.clearTimeout(timer);
      try {
        const now = Date.now();
        const snapshot = checklistSnapshot(window.localStorage, storageKey, archivePapers ?? [], saved, now);
        storeAutomaticCompletions(storageKey, snapshot.automatic);
        setChecked(snapshot.done);
        if (snapshot.nextDeadline !== undefined) {
          timer = window.setTimeout(refresh, Math.min(2_147_483_647, Math.max(0, snapshot.nextDeadline - now + 25)));
        }
      } catch { /* Storage can be disabled; the rest of the archive still works. */ } finally { setChecklistReady(true); }
    }
    timer = window.setTimeout(refresh, 0);
    window.addEventListener(checklistChange, refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(checklistChange, refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [archivePapers, saved, storageKey]);

  function toggleDone(paper: PastPaper, done: boolean) {
    const key = pastPaperKey(paper);
    let persisted = false;
    try { persisted = markPaperManually(storageKey, key, done); } catch { /* Device storage is optional. */ }
    if (!persisted) setChecked((previous) => {
      const current = new Set(previous);
      if (done) current.add(key);
      else current.delete(key);
      return current;
    });
    setChecklistFeedback(persisted ? "" : "Checklist changes cannot be saved in this browser.");
  }

  const familyProfile = useMemo(() => pilot && archivePapers ? archiveFamilyProfile(storageKey, archivePapers) : undefined, [archivePapers, pilot, storageKey]);
  const activeFamily = family && familyProfile?.families.includes(family) ? family : familyProfile?.defaultFamily;
  useEffect(() => {
    if (!pilot || !archivePapers) return;
    const key = new URLSearchParams(window.location.search).get("attempt");
    if (!key || key.length > 1300) return;
    const paper = archivePapers.find(p => writtenPaper(p) && pastPaperKey(p) === key);
    if (!paper) return;
    try {
      const attempt = JSON.parse(window.localStorage.getItem(paperAttemptKey(storageKey, key)) ?? "null");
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
    const score = scores[key]?.trim() ?? "";
    if (!hasRecordedScore(score) || Number(score) < 0 ||
      (paper.maxMarks !== undefined && Number(score) > paper.maxMarks)) return;
    const next = { ...saved, [key]: score };
    try {
      localStorage.setItem(lsKey, JSON.stringify(next));
    } catch {
      setChecklistFeedback("This browser couldn’t save your score.");
      return;
    }
    storePaperScoreLabel(storageKey, paper, true);
    setSaved(next);
    setReviewPaper(paper);
    notifyChecklistChanged();
    setChecklistFeedback("");
  }

  function removeScore(paper: PastPaper) {
    const key = pastPaperKey(paper);
    const next = { ...saved };
    delete next[key];
    try {
      localStorage.setItem(lsKey, JSON.stringify(next));
    } catch {
      setChecklistFeedback("This browser couldn’t remove your saved score.");
      return;
    }
    setScores((current) => {
      const inputs = { ...current };
      delete inputs[key];
      return inputs;
    });
    storePaperScoreLabel(storageKey, paper, false);
    setSaved(next);
    notifyChecklistChanged();
    setChecklistFeedback("");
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
  const doneCount = matchedPapers.filter(p => checked.has(pastPaperKey(p))).length;
  const archiveResult = hideCompleted ? matchedPapers.filter(p => !checked.has(pastPaperKey(p))) : matchedPapers;
  const showPaper = (p: PastPaper) => (!hideCompleted || !checked.has(pastPaperKey(p))) &&
    (!filters.query || paperMatchesSearch(p, filters.query, storageKey));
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
    checked,
    onToggleDone: toggleDone,
    onScore: setScore,
    onSave: saveScore,
    onReview: setReviewPaper,
    onRemove: removeScore,
    onSit: pilot ? setActivePaper : undefined,
    onReport: reportTarget ? setReportPaper : undefined,
    showQualifications: combinedLevel,
  };

  const search = (
    <label className="relative block min-w-0 flex-[1_1_15rem]">
      <span className="sr-only">Find a paper</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-secondary" aria-hidden="true" />
      <input type="search" value={filters.query ?? ""} maxLength={100} placeholder="Find a paper by name, code or sitting"
        onChange={event => setFilters({ ...filters, query: event.target.value })}
        className="min-h-11 w-full rounded-xl border border-[var(--surface-border-strong)] bg-primary-light pl-9 pr-3 text-sm text-foreground placeholder:text-secondary focus-visible:outline-2 focus-visible:outline-accent" />
    </label>
  );
  const hideCompletedControl = (
    <label className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm text-secondary">
      <input type="checkbox" className="size-4 accent-accent" checked={hideCompleted} onChange={event => setHideCompleted(event.target.checked)} />
      Hide completed papers
    </label>
  );
  const checklistStatus = checklistFeedback && <p className="mt-2 text-sm text-secondary" role="status">{checklistFeedback}</p>;

  if (pilot) {
    const hasFilters = filters.query || filters.group || filters.year || filters.variant || filters.order !== "newest" || filters.qualification || hideCompleted;
    const setSpecification = (isLegacy: boolean) => {
      setLegacy(isLegacy);
      setShowModified(false);
      setFilters(defaultFilters);
    };
    const needsTier = !filters.variant && availableTiers.some(t => ["Foundation", "Intermediate", "Higher", "Core", "Extended"].includes(t));
    const recommendation = checklistReady && !needsTier
      ? nextArchivePaper(matchedPapers, checked, Number(availableMinutes), writtenPaper)
      : undefined;
    return (
      <div className="mt-6">
        <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:px-5">
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {search}
            {hideCompletedControl}
          </div>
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
          {data.hostedCopyNote && <p className="mt-2 text-xs text-secondary">{data.hostedCopyNote}</p>}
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
              {hasModified && (
                <label className="flex items-center gap-2 text-sm text-secondary">
                  <input type="checkbox" checked={showModified} onChange={(event) => { setShowModified(event.target.checked); setFilters(defaultFilters); }} />
                  Modified papers only
                </label>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm tabular-nums text-secondary" role="status">
                {doneCount} of {matchedPapers.length} done{hideCompleted ? ` · ${archiveResult.length} shown` : ""}
              </p>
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

        {checklistStatus}
      {paperReport}
      {reviewPaper && <PaperReviewDialog scoreSaved scoreContext={{ archive: storageKey, score: { key: pastPaperKey(reviewPaper), label: reviewPaper.title, value: saved[pastPaperKey(reviewPaper)] ?? "", max: reviewPaper.maxMarks } }} scheme={{ url: reviewPaper.markScheme, label: reviewPaper.markSchemeLabel ?? (reviewPaper.assessmentType === "free-response" ? "Scoring guidelines" : undefined) }} source={{
        title: [reviewPaper.title, archiveSittingKey(reviewPaper), reviewPaper.code, reviewPaper.variant].filter(Boolean).join(" · "),
        subject: studySubject ? [studySubject.level, studySubject.name, studySubject.board].filter(Boolean).join(" · ") : "",
        href: studySubject ? studySubject.path + "/past-papers" : undefined,
        paperUrl: reviewPaper.questionPaper,
      }} close={() => setReviewPaper(null)} />}
        {pilotScope.some(p => !p.assessmentType && writtenPaper(p) && p.durationMinutes) && (
          <section aria-label="Next unsat paper" className="mt-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">My next unsat paper</h2>
              <label className="flex items-center gap-2 text-xs text-secondary">
                Time available (min)
                <input type="number" inputMode="numeric" min={1} step={1} value={availableMinutes} placeholder="e.g. 90"
                  className="h-10 w-20 rounded-md border border-[var(--surface-border)] bg-primary px-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                  onChange={event => setAvailableMinutes(event.target.value)} />
              </label>
            </div>
            <div aria-live="polite">
              {recommendation ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-secondary">
                    <strong className="text-foreground">{recommendation.title}</strong>
                    {" · "}{archiveYearLabel(archiveSittingKey(recommendation))}{" · "}{recommendation.durationMinutes} min
                  </p>
                  <button type="button" className={action + " border-accent/30 bg-accent/10 text-accent"}
                    onClick={() => setActivePaper(recommendation)}>Sit paper</button>
                </div>
              ) : <p className="mt-1 text-xs text-secondary">
                {needsTier ? "Choose your tier above so the suggestion matches your exam."
                  : !availableMinutes ? "Enter how much time you have for a full paper."
                  : !checklistReady ? "Checking which papers you’ve completed…"
                  : "No unsat paper in this view has a confirmed duration that fits. Try changing your time or filters."}
              </p>}
            </div>
          </section>
        )}
        {archiveResult.length > 0 ? (
          <PaperGroups papers={archiveResult} order={filters.order} {...groupProps} />
        ) : (
          <p className="mt-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-6 text-center text-sm text-secondary">
            {!pilotScope.length ? (legacy ? "No verified legacy papers are linked here yet." : "No verified current papers are linked here yet.") : hideCompleted && matchedPapers.length ? "You’ve completed every paper in this view." : "No papers match these filters."}
          </p>
        )}
        {activePaper && <TimedPaperSession key={pastPaperKey(activePaper)} paper={activePaper} storageKey={storageKey} subject={studySubject} examDeskEnabled={examDeskEnabled} onRemember={(started) => rememberAttempt(activePaper, started)} onClose={() => { const url = new URL(window.location.href); url.searchParams.delete("attempt"); if (url.href !== window.location.href) window.history.replaceState(null, "", url); setActivePaper(null); }} />}
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">{search}{hideCompletedControl}</div>
      {checklistStatus}
      {paperReport}
      {reviewPaper && <PaperReviewDialog scoreSaved scoreContext={{ archive: storageKey, score: { key: pastPaperKey(reviewPaper), label: reviewPaper.title, value: saved[pastPaperKey(reviewPaper)] ?? "", max: reviewPaper.maxMarks } }} scheme={{ url: reviewPaper.markScheme, label: reviewPaper.markSchemeLabel ?? (reviewPaper.assessmentType === "free-response" ? "Scoring guidelines" : undefined) }} source={{
        title: [reviewPaper.title, archiveSittingKey(reviewPaper), reviewPaper.code, reviewPaper.variant].filter(Boolean).join(" · "),
        subject: studySubject ? [studySubject.level, studySubject.name, studySubject.board].filter(Boolean).join(" · ") : "",
        href: studySubject ? studySubject.path + "/past-papers" : undefined,
        paperUrl: reviewPaper.questionPaper,
      }} close={() => setReviewPaper(null)} />}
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
        currentPapers.some(showPaper) ? <PaperGroups papers={currentPapers.filter(showPaper)} {...groupProps} /> :
          <p className="mt-6 text-sm text-secondary">No current papers match this view.</p>
      )}

      {legacyPapers.some(showPaper) && (
        <div className="mt-12">
          <h2 className="text-lg font-bold text-foreground">
            Legacy / Old Specification
          </h2>
          <p className="mt-1 text-sm text-secondary">
            These papers are from a withdrawn specification and may not match the
            current course.
          </p>
          <PaperGroups papers={legacyPapers.filter(showPaper)} {...groupProps} />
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
  onReport?: (paper: PastPaper) => void;
  scores: Scores;
  saved: Scores;
  checked: ReadonlySet<string>;
  onToggleDone: (paper: PastPaper, done: boolean) => void;
  onScore: (paper: PastPaper, value: string) => void;
  onSave: (paper: PastPaper) => void;
  onReview: (paper: PastPaper) => void;
  onRemove: (paper: PastPaper) => void;
};

function PaperGroups({
  papers,
  groupBy,
  storageKey,
  order = "newest",
  showQualifications,
  onSit,
  onReport,
  scores,
  saved,
  checked,
  onToggleDone,
  onScore,
  onSave,
  onReview,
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
    <div className="mt-5 space-y-5">
      {groups.map(([heading, groupPapers]) => {
        const completed = groupPapers.filter(p => checked.has(pastPaperKey(p))).length;
        return (
          <section key={heading} className="overflow-hidden rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-[var(--surface-border)] bg-[var(--surface-strong)] px-3 py-2.5 sm:px-4">
              <h3 className="text-base font-bold text-foreground">{groupBy === "year" ? archiveYearLabel(heading) : heading}</h3>
              <span className="text-xs tabular-nums text-secondary">
                {completed} / {groupPapers.length} done
              </span>
            </div>
            <ul className="divide-y divide-[var(--surface-border)]">
              {groupPapers.map((paper) => {
                const key = pastPaperKey(paper);
                return (
                  <PaperRow
                    key={key}
                    paper={paper}
                    done={checked.has(key)}
                    onToggleDone={done => onToggleDone(paper, done)}
                    showYear={groupBy === "group" || !isExamSitting(heading)}
                    showQualification={showQualifications}
                    value={scores[key] ?? ""}
                    dirty={(scores[key] ?? "") !== (saved[key] ?? "")}
                    hasSaved={(saved[key] ?? "") !== ""}
                    onChange={(v) => onScore(paper, v)}
                    onSave={() => onSave(paper)}
                    onReview={() => onReview(paper)}
                    onRemove={() => onRemove(paper)}
                    onReport={onReport ? () => onReport(paper) : undefined}
                    onSit={onSit && writtenPaper(paper) ? () => onSit(paper) : undefined}
                  />
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

const action = "inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-md border border-[var(--surface-border)] px-2.5 py-1.5 text-xs font-semibold leading-tight text-foreground transition-colors hover:border-accent/40 hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-accent";

function PaperRow({
  paper, done, onToggleDone, showYear, showQualification, value, dirty, hasSaved, onChange, onSave, onRemove, onSit, onReport, onReview,
}: {
  paper: PastPaper;
  done: boolean;
  onToggleDone: (done: boolean) => void;
  showYear: boolean;
  showQualification?: boolean;
  value: string;
  dirty: boolean;
  hasSaved: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  onRemove: () => void;
  onReview?: () => void;
  onSit?: () => void;
  onReport?: () => void;
}) {
  const num = value.trim() === "" ? NaN : Number(value);
  const canSave = Number.isFinite(num) && num >= 0 && (paper.maxMarks === undefined || num <= paper.maxMarks);
  const title = [paper.title, paper.session, paper.code].filter(Boolean).join(", ");
  const pct = paper.maxMarks && canSave ? Math.round((num / paper.maxMarks) * 100) : null;
  const freeResponse = paper.assessmentType === "free-response";
  const qp = paper.questionPaperLabel ?? (/\.zip(?:$|[?#])/i.test(paper.questionPaper ?? "") ?
    "Exam materials (ZIP)" : /\.docx?(?:$|[?#])/i.test(paper.questionPaper ?? "") ? "Question paper (Word)" :
    freeResponse ? "Free-response questions" : paper.assessmentType === "coursework" ||
      /externally set|non.exam assessment|coursework/i.test(paper.title) ? "Official assessment task" : "Question paper");
  const metadata = [
    showQualification && paper.qualificationLevel ? (paper.qualificationLevel === "as-level" ? "AS Level" : "A Level") : null,
    showYear ? paper.session : null,
    paper.code,
    paper.modified ? (paper.modificationLabel ?? "Modified format") : null,
    onSit && paper.durationMinutes ? `${paper.durationMinutes} min` : null,
  ].filter(Boolean);
  const secondaryDocs = paper.examinerReport || paper.extras?.length || onReport;
  return (
    <li className="grid min-w-0 grid-cols-[2.25rem_minmax(0,1fr)] gap-x-1 px-2 py-2.5 sm:gap-x-2 sm:px-3 lg:grid-cols-[2.25rem_minmax(9rem,1fr)_minmax(0,4fr)] lg:items-start">
      <label className="inline-flex min-h-10 cursor-pointer items-center justify-center self-start" title={done ? "Completed · uncheck to undo" : "Mark as done"}>
        <input type="checkbox" checked={done} onChange={event => onToggleDone(event.target.checked)}
          aria-label={`Done: ${paper.title}, ${paper.session}${paper.code ? `, ${paper.code}` : ""}`}
          className="size-5 cursor-pointer rounded accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
      </label>
      <div className="min-w-0 self-center">
        <p className="break-words text-sm font-semibold leading-snug text-foreground">{paper.title}</p>
        {(metadata.length > 0 || done) && (
          <p className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-xs leading-relaxed text-secondary">
            {metadata.length > 0 && <span>{metadata.join(" · ")}</span>}
            {done && <span className="inline-flex items-center gap-0.5 font-semibold text-accent"><Check className="size-3" aria-hidden="true" /> Done</span>}
          </p>
        )}
      </div>
      <div className="col-span-2 mt-2 min-w-0 sm:col-span-1 sm:col-start-2 lg:col-start-3 lg:mt-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <PaperButton href={paper.questionPaper} primary>{qp}</PaperButton>
          <PaperButton href={paper.markScheme}>{paper.markSchemeLabel ?? (freeResponse ? "Scoring guidelines" : "Mark scheme")}</PaperButton>
          {onSit && (
            <button type="button" onClick={onSit} className={action + " border-accent/30 bg-accent/10 text-accent"}>
              <Clock3 className="size-3.5 shrink-0" aria-hidden="true" /> {freeResponse ? "Practise section" : "Sit paper"}
            </button>
          )}
          <form aria-label={`Record score for ${title}`} onSubmit={event => { event.preventDefault(); if (dirty && canSave) onSave(); }}
            className="col-span-2 flex min-h-10 min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 rounded-md border border-[var(--surface-border)] px-2 py-0.5 text-xs">
            <label className="inline-flex items-center gap-1.5 whitespace-nowrap text-secondary">
              <span>Score</span>
              <input type="number" inputMode="decimal" step="any" min={0} max={paper.maxMarks} value={value} placeholder="—"
                onChange={event => onChange(event.target.value)} aria-label={`Your score for ${title}`}
                className="h-8 w-14 rounded border border-[var(--surface-border)] bg-primary px-1.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-accent" />
              {paper.maxMarks ? <span>/ {paper.maxMarks}</span> : null}
            </label>
            <button type="submit" disabled={!dirty || !canSave}
              className="min-h-8 rounded px-1 font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent disabled:text-secondary disabled:no-underline">
              {hasSaved && !dirty ? "Saved" : "Save score"}
            </button>
            {hasSaved && !dirty && pct !== null && <span className="text-secondary">{pct}%</span>}
            {hasSaved && <button type="button" onClick={onRemove} title="Remove score" aria-label={`Remove score for ${title}`}
              className="grid size-8 shrink-0 place-items-center rounded text-secondary hover:text-red-400 focus-visible:outline-2 focus-visible:outline-accent">
              <X className="size-3.5" aria-hidden="true" />
            </button>}
          </form>
          {hasSaved && onReview && <button type="button" onClick={onReview} className={action}
            aria-haspopup="dialog" aria-label={`Review ${title}`}>Review paper</button>}
        </div>
        {secondaryDocs && <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0" role="group" aria-label="Additional files and reporting">
          <PaperButton href={paper.examinerReport} secondary>Examiner’s report</PaperButton>
          {paper.extras?.map(extra => <PaperButton key={extra.label + extra.url} href={extra.url} secondary>{extra.label}</PaperButton>)}
          {onReport && <button type="button" onClick={onReport} className={secondaryAction}
            aria-haspopup="dialog" aria-label={`Report a resource issue for ${title}`}>
            <Flag className="size-3.5 shrink-0" aria-hidden="true" /> Report issue
          </button>}
        </div>}
      </div>
    </li>
  );
}

const secondaryAction = "inline-flex min-h-9 max-w-full items-center gap-1 rounded px-0.5 text-xs text-secondary underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent";

function PaperButton({ href, primary = false, secondary = false, children }: { href?: string; primary?: boolean; secondary?: boolean; children: React.ReactNode }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className={secondary ? secondaryAction : action + (primary ? " bg-[var(--surface-strong)]" : "")}>
      {primary && <FileText className="size-3.5 shrink-0 text-accent" aria-hidden="true" />}
      {children}
    </a>
  );
}
