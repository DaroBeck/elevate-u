"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { studyDataChanged } from "@/lib/accountStudyScope";
import { archiveViewChanged, rememberArchiveView } from "@/lib/archiveReturn";

import { ArrowUpRight, ChevronDown, Clock3, FileText, Flag, Headphones, Link2, Search, X } from "lucide-react";
import { isPlayableAudio } from "@/lib/paperAudio";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { archiveFamily, archiveFamilyLabels, archiveFamilyProfile, archivePaperGroup, archiveTier, archiveSittingKey, archiveYearLabel, compareArchiveSittings, isExamSitting, compareTiers, defaultFilters, defaultLegacyArchive, filterArchive, hasRecordedScore, paperMatchesSearch, readArchiveSelection, writeArchiveSelection, type ArchiveFamily, type ArchiveFilters } from "@/lib/paperPractice";
import { paperQualificationSections, papersByMatrixColumn, paperCellTitle, sittingMatrixLayout } from "@/lib/pastPaperMatrix";
import { checklistChange, checklistSnapshot, markPaperManually, notifyChecklistChanged, paperAttemptKey, paperScoresKey, rememberDeskPapers, rememberPaperScoreLabels, storeAutomaticCompletions, storePaperScoreLabel } from "@/lib/paperChecklist";
import { PaperReviewDialog } from "@/components/study/PaperReviewDialog";
import { paperDocuments, paperReportLabel } from "@/lib/resourceInbox";
import { ReportResource } from "@/components/subjects/ReportResource";
import { TableDensityControl, useTableDensity } from "@/components/ui/TableDensity";
import { TimedPaperSession } from "./TimedPaperSession";
import { PaperPackDownloads, PaperPackLink } from "./PaperPackDownloads";
import { forgetExactPaper, rememberExactStudy } from "@/components/study/ExactResume";
import { readPinnedSubjectDefaults, recordStudyVisit } from "@/components/study/studyStorage";
import { comparablePaperScores, paperModes, isPaperMode, readPaperScoreHistory, recordPaperScore, removeLatestPaperScore, type PaperMode, type PaperScoreAttempt, type PaperScoreHistory } from "@/lib/paperScoreHistory";
import { isSpoilerDocument } from "@/lib/paperPractice";
import { archiveDocumentStatuses, archiveDocumentStatusLabel } from "@/lib/paperDocumentAvailability";
import { findSharedPaper, sharedPaperParam, sharedPaperUrl } from "@/lib/sharedPaper";
import { cleanPaperHref, cleanPaperTarget, cleanQuestionRef } from "@/lib/cleanRetry";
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
  const [sharedKey, setSharedKey] = useState<string | null>(null);
  useEffect(() => {
    const readKey = () => setSharedKey(new URLSearchParams(window.location.search).get(sharedPaperParam));
    const frame = requestAnimationFrame(readKey);
    window.addEventListener("popstate", readKey);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("popstate", readKey); };
  }, []);
  const sharedPaper = data && findSharedPaper(data.papers, sharedKey);
  function clearSharedPaper() {
    const url = new URL(window.location.href);
    url.searchParams.delete(sharedPaperParam);
    window.history.replaceState(null, "", url);
    setSharedKey(null);
  }
  const [shareFeedback, setShareFeedback] = useState("");
  const [manualLink, setManualLink] = useState("");
  const [availableMinutes, setAvailableMinutes] = useState("120");
  const density = useTableDensity();
  const [noSpoilers, setNoSpoilers] = useState(false);
  const [scoreMode, setScoreMode] = useState<PaperMode>("untimed");
  const [scoreHistory, setScoreHistory] = useState<PaperScoreHistory>({});

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const view = JSON.parse(localStorage.getItem("elevateu:paper-view:v1") ?? "{}");
        if (view.noSpoilers === true) setNoSpoilers(true);
        if (isPaperMode(view.scoreMode)) setScoreMode(view.scoreMode);
        if (typeof view.minutes === "string" && /^(?:[1-9]\d{0,2})$/.test(view.minutes)) setAvailableMinutes(view.minutes);
      } catch { /* preferences are optional */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function saveView(preferences: { noSpoilers?: boolean; scoreMode?: PaperMode; minutes?: string }) {
    try {
      localStorage.setItem("elevateu:paper-view:v1", JSON.stringify({ density, noSpoilers, scoreMode, minutes: availableMinutes, ...preferences }));
    } catch { /* preferences are optional */ }
  }
  const viewControls = <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-secondary">
    <TableDensityControl value={density} />
    <label className="inline-flex min-h-11 items-center gap-1.5">
      <input type="checkbox" checked={noSpoilers} className="size-4 accent-accent" onChange={e => {
        const value = e.target.checked; setNoSpoilers(value); saveView({ noSpoilers: value });
      }} /> No spoilers
    </label>
    <label className="inline-flex min-h-11 items-center gap-1.5">Log scores as
      <select value={scoreMode} className="min-h-11 max-w-full rounded border border-[var(--surface-border)] bg-primary p-1.5 text-foreground" onChange={e => {
        if (isPaperMode(e.target.value)) { setScoreMode(e.target.value); saveView({ scoreMode: e.target.value }); }
      }}>{Object.entries(paperModes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
    </label>
    {noSpoilers && <span>Mark schemes and reports appear after you finish a practice session. Downloads are limited to questions-only packs.</span>}
  </div>;
  const [checklistReady, setChecklistReady] = useState(false);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [finishedSessions, setFinishedSessions] = useState<Set<string>>(() => new Set());
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [checklistFeedback, setChecklistFeedback] = useState("");
  const [activePaper, setActivePaper] = useState<PastPaper | null>(null);
  const [retryPaper, setRetryPaper] = useState<{ paper: PastPaper; question?: string }>();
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
      <ReportResource key={pastPaperKey(reportPaper)} target={{...reportTarget, level:reportPaper.qualificationLevel??reportTarget.level, paperKey:pastPaperKey(reportPaper)}} initialItem={paperReportLabel(reportPaper)} documents={paperDocuments(reportPaper, noSpoilers && !finishedSessions.has(pastPaperKey(reportPaper)))} inline />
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
      setScoreHistory(readPaperScoreHistory(localStorage, storageKey));
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      // ignore malformed storage
    }
  }, [lsKey, storageKey]);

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
        setFinishedSessions(snapshot.finishedSessions);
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
    const params = new URLSearchParams(window.location.search);
    if (cleanPaperTarget(params) || params.has(sharedPaperParam)) return;
    const key = params.get("attempt");
    if (!key || key.length > 1300) return;
    const paper = archivePapers.find(p => writtenPaper(p) && pastPaperKey(p) === key);
    if (!paper) return;
    try {
      const attempt = JSON.parse(window.localStorage.getItem(paperAttemptKey(storageKey, key)) ?? "null");
      // Only resume a timer actually started in this browser; never start a new one.
      if (attempt && !Number.isFinite(attempt.finishedAt) && (Number.isFinite(attempt.endsAt) || (isPaperMode(attempt.mode) && attempt.mode !== "timed" && Number.isFinite(attempt.startedAt)))) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restore a saved practice session after reading browser storage
        setActivePaper(paper);
      }
    } catch { /* No usable saved attempt. */ }
  }, [archivePapers, pilot, storageKey]);

  useEffect(() => {
    if (!archivePapers) return;
    const params = new URLSearchParams(window.location.search);
    if (params.has(sharedPaperParam)) return;
    const key = cleanPaperTarget(params);
    if (!key) return;
    const paper = archivePapers.find(p => writtenPaper(p) && pastPaperKey(p) === key);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- match the explicit clean-retry URL against this archive
    if (paper) setRetryPaper({paper, question:cleanQuestionRef(params.get("retryQuestion"))});
  }, [archivePapers]);

  const cleanRetrySession = retryPaper && <TimedPaperSession key={"retry:"+pastPaperKey(retryPaper.paper)} paper={retryPaper.paper}
    storageKey={storageKey} subject={studySubject} freshRetry retryQuestion={retryPaper.question} onScoreSaved={(key,value) => {
      setSaved(prev => ({ ...prev, [key]: value }));
      setScores(prev => ({ ...prev, [key]: value }));
      setScoreHistory(readPaperScoreHistory(localStorage,storageKey));
    }} onClose={() => {
      const url = new URL(window.location.href);
      url.searchParams.delete("retryPaper");
      url.searchParams.delete("retryQuestion");
      url.searchParams.delete("attempt");
      window.history.replaceState(null,"",url);
      setRetryPaper(undefined);
    }} />;
  function rememberAttempt(paper: PastPaper, started: boolean) {
    if (!studySubject) return;
    const url = new URL(window.location.href);
    if (started) url.searchParams.set("attempt", pastPaperKey(paper));
    else url.searchParams.delete("attempt");
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
    if(started) rememberExactStudy("paper",url.pathname,pastPaperKey(paper),[paper.title,paper.session,paper.code].filter(Boolean).join(" · "));
    else forgetExactPaper(url.pathname,pastPaperKey(paper));
    recordStudyVisit(studySubject, url.pathname + url.search, started ? paper.title : "Past Papers", true);
  }

  useEffect(() => {
    if (!pilot || !archivePapers) return;
    let defaultsSignature = "";
    function loadFilters() {
      if (!archivePapers) return;
      const defaults = readPinnedSubjectDefaults("/" + storageKey);
      defaultsSignature = JSON.stringify(defaults) ?? "";
      const params = new URLSearchParams(window.location.search);
      const selection = readArchiveSelection(params, archivePapers, storageKey, familyProfile, defaults);
      setHideCompleted(params.get("unfinished") === "1");
      setFilters(selection.filters);
      setGroupBy(selection.groupBy);
      setLegacy(selection.legacy);
      setFamily(selection.family);
      setShowModified(selection.modified);
      setLocationReady(true);
    }
    function handleStudyChange() {
      const next = JSON.stringify(readPinnedSubjectDefaults("/" + storageKey)) ?? "";
      if (next !== defaultsSignature) loadFilters();
    }
    loadFilters();
    window.addEventListener("popstate", loadFilters);
    window.addEventListener(studyDataChanged, handleStudyChange);
    return () => {
      window.removeEventListener("popstate", loadFilters);
      window.removeEventListener(studyDataChanged, handleStudyChange);
    };
  }, [archivePapers, pilot, storageKey, familyProfile]);

  useEffect(() => {
    if (!pilot || !locationReady || sharedKey !== null) return;
    const url = new URL(window.location.href);
    const defaults = readPinnedSubjectDefaults("/" + storageKey);
    const next = writeArchiveSelection(url, { legacy, modified: showModified, groupBy, family: activeFamily, filters }, defaultLegacy, familyProfile?.defaultFamily, defaults);
    // Opening an archive with no explicit filter should not turn a personal
    // default into a permanent override. A copied link still records it.
    if (!url.searchParams.has("tier") && defaults?.tier === filters.variant) next.searchParams.delete("tier");
    if (!url.searchParams.has("format") && defaults?.format === activeFamily) next.searchParams.delete("format");
    if (hideCompleted) next.searchParams.set("unfinished", "1");
    else next.searchParams.delete("unfinished");
    try {
      rememberArchiveView(window.sessionStorage, "/" + storageKey, next.searchParams);
      window.dispatchEvent(new Event(archiveViewChanged));
    }
    catch { /* Private browsing can block access to sessionStorage. */ }
    if (next.href !== url.href) window.history.replaceState(null, "", next);
  }, [activeFamily, defaultLegacy, familyProfile, filters, groupBy, hideCompleted, legacy, locationReady, pilot, sharedKey, showModified, storageKey]);

  async function copyFilterLink() {
    const next = writeArchiveSelection(new URL(window.location.href), { legacy, modified: showModified, groupBy, family: activeFamily, filters }, defaultLegacy, familyProfile?.defaultFamily, "portable");
    next.searchParams.delete("attempt");
    next.searchParams.delete(sharedPaperParam);
    next.searchParams.delete("retryPaper");
    next.searchParams.delete("retryQuestion");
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
    try {
      const result = recordPaperScore(localStorage, storageKey, key, score, scoreMode, crypto.randomUUID());
      setScoreHistory(result.history);
      setSaved(prev => ({ ...prev, [key]: result.latest ?? score }));
    } catch {
      setChecklistFeedback("This browser couldn’t save your score.");
      return;
    }
    storePaperScoreLabel(storageKey, paper, true);
    setReviewPaper(paper);
    notifyChecklistChanged();
    setChecklistFeedback("");
  }

  function removeScore(paper: PastPaper) {
    const key = pastPaperKey(paper);
    try {
      const result = removeLatestPaperScore(localStorage, storageKey, key);
      setScoreHistory(result.history);
      for (const update of [setScores, setSaved]) update(prev => {
        const values = { ...prev };
        if (result.latest === undefined) delete values[key];
        else values[key] = result.latest;
        return values;
      });
      storePaperScoreLabel(storageKey, paper, result.latest !== undefined);
    } catch {
      setChecklistFeedback("This browser couldn’t remove your saved score.");
      return;
    }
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
  const searchMatches = (p: PastPaper) => !filters.query || paperMatchesSearch(p, filters.query, storageKey);
  const showPaper = (p: PastPaper) => (!hideCompleted || !checked.has(pastPaperKey(p))) && searchMatches(p);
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
          <DocumentLink href={link.url}
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-accent hover:underline">
            {link.label}<ArrowUpRight className="size-4" aria-hidden="true" />
          </DocumentLink>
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
          <DocumentLink href={data.source.url}
            className="mt-3 inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-accent hover:underline">
            {data.source.label}<ArrowUpRight className="size-4" aria-hidden="true" />
          </DocumentLink>
        )}
        {officialCollections}
      </div>
    );
  }

  const groupProps = {
    noSpoilers, finishedSessions, density, scoreHistory,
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

  const sharedPaperNotice = sharedKey !== null && <section className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3" aria-label="Shared paper">
    <div>
      <h2 className="font-semibold">{sharedPaper ? "Shared paper" : "This shared paper couldn’t be found"}</h2>
      <p className="text-sm text-secondary">{sharedPaper ? [
        archiveSittingKey(sharedPaper), sharedPaper.title, sharedPaper.code, sharedPaper.variant, sharedPaper.legacy && "Legacy specification",
      ].filter(Boolean).join(" · ") : "It may have been moved or renamed. Find it in the full archive."}</p>
    </div>
    <button type="button" className={action} onClick={clearSharedPaper}>Show full archive</button>
  </section>;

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
    const specificTierCount = availableTiers.filter(t => ["Foundation", "Intermediate", "Higher", "Core", "Extended"].includes(t)).length;
    const needsTier = !filters.variant && specificTierCount > 1;
    const nextQualification = filters.qualification || (combinedLevel ? "a-level" : undefined);
    const recommendation = checklistReady && !needsTier
      ? nextArchivePaper(matchedPapers, checked, Number(availableMinutes), writtenPaper, nextQualification)
      : undefined;
    return (
      <div className="mt-6">
        {sharedPaperNotice}
        {sharedPaper && <div className="mt-3">{viewControls}<PaperTable {...groupProps} papers={[sharedPaper]} groupBy="group" /></div>}
        {!sharedPaper && <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:px-5">
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {search}
            {hideCompletedControl}
          </div>
          {viewControls}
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
              <DocumentLink href={data.source.url} className="inline-flex items-center gap-1.5 rounded-md text-sm text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
                {data.source.label}<ArrowUpRight className="size-3.5" aria-hidden="true" />
              </DocumentLink>
            )}
          </div>
          {legacy && (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-secondary">
              <p>Older papers may differ in content and format.</p>
              {data.legacySource && (
                <DocumentLink href={data.legacySource.url} className="inline-flex items-center gap-1 text-accent underline-offset-4 hover:underline">
                  {data.legacySource.label}<ArrowUpRight className="size-3.5" aria-hidden="true" />
                </DocumentLink>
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
        </div>}

        {!sharedPaper && <div className="mt-3"><PaperPackDownloads course={storageKey} papers={data.papers} noSpoilers={noSpoilers} /></div>}
        {checklistStatus}
      {paperReport}
      {reviewPaper && <PaperReviewDialog scoreSaved scoreContext={{ archive: storageKey, score: { key: pastPaperKey(reviewPaper), label: reviewPaper.title, value: saved[pastPaperKey(reviewPaper)] ?? "", max: reviewPaper.maxMarks, mode: scoreHistory[pastPaperKey(reviewPaper)]?.at(-1)?.mode } }} scheme={{ url: noSpoilers && !finishedSessions.has(pastPaperKey(reviewPaper)) ? undefined : reviewPaper.markScheme, label: reviewPaper.markSchemeLabel ?? (reviewPaper.assessmentType === "free-response" ? "Scoring guidelines" : undefined) }} source={{
        title: [reviewPaper.title, archiveSittingKey(reviewPaper), reviewPaper.code, reviewPaper.variant].filter(Boolean).join(" · "),
        subject: studySubject ? [studySubject.level, studySubject.name, studySubject.board].filter(Boolean).join(" · ") : "",
        href: studySubject && writtenPaper(reviewPaper) ? cleanPaperHref(studySubject.path,pastPaperKey(reviewPaper)) : undefined,
        paperUrl: reviewPaper.questionPaper,
      }} close={() => setReviewPaper(null)} />}
        {!sharedPaper && pilotScope.some(p => !p.assessmentType && writtenPaper(p) && p.durationMinutes) && (
          <section aria-label="Next unfinished paper" className="mt-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Next unfinished paper</h2>
              <label className="flex items-center gap-2 text-xs text-secondary">
                Time budget (min)
                <input type="number" inputMode="numeric" min={1} step={1} value={availableMinutes} placeholder="e.g. 90"
                  className="h-10 w-20 rounded-md border border-[var(--surface-border)] bg-primary px-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                  onChange={event => { setAvailableMinutes(event.target.value); saveView({ minutes: event.target.value }); }} />
              </label>
            </div>
            <div aria-live="polite">
              {recommendation ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-secondary">
                    <strong className="text-foreground">{recommendation.title}</strong>
                    {" · "}{archiveYearLabel(archiveSittingKey(recommendation))}{" · "}{recommendation.durationMinutes} min
                    {combinedLevel && recommendation.qualificationLevel === "a-level" ? " · A Level" : combinedLevel && recommendation.qualificationLevel === "as-level" ? " · AS Level" : ""}
                  </p>
                  <button type="button" className={action + " border-accent/30 bg-accent/10 text-accent"}
                    onClick={() => setActivePaper(recommendation)}>Sit next unfinished</button>
                </div>
              ) : <p className="mt-1 text-xs text-secondary">
                {needsTier ? "Choose your tier above so the suggestion matches your exam."
                  : !availableMinutes ? "Enter how much time you have for a full paper."
                  : !checklistReady ? "Checking which papers you’ve completed…"
                  : "No unfinished paper in this view has a confirmed duration that fits. Try changing your time or filters."}
              </p>}
            </div>
          </section>
        )}
        {!sharedPaper && (archiveResult.length > 0 ? (
          <PaperGroups papers={archiveResult} totalsPapers={matchedPapers} order={filters.order} {...groupProps} />
        ) : (
          <p className="mt-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-6 text-center text-sm text-secondary">
            {!pilotScope.length ? (legacy ? "No verified legacy papers are linked here yet." : "No verified current papers are linked here yet.") : hideCompleted && matchedPapers.length ? "You’ve completed every paper in this view." : "No papers match these filters."}
          </p>
        ))}
        {cleanRetrySession}
        {!retryPaper && activePaper && <TimedPaperSession key={pastPaperKey(activePaper)} paper={activePaper} storageKey={storageKey} subject={studySubject} examDeskEnabled={examDeskEnabled} noSpoilers={noSpoilers} onRemember={(started) => rememberAttempt(activePaper, started)} onScoreSaved={(key, value) => { setSaved(prev => ({ ...prev, [key]: value })); setScores(prev => ({ ...prev, [key]: value })); setScoreHistory(readPaperScoreHistory(localStorage, storageKey)); }} onClose={() => { const url = new URL(window.location.href); url.searchParams.delete("attempt"); if (url.href !== window.location.href) window.history.replaceState(null, "", url); setActivePaper(null); }} />}
      </div>
    );
  }

  return (
    <div className="mt-6">
      {sharedPaperNotice}
      {sharedPaper && <PaperTable {...groupProps} papers={[sharedPaper]} groupBy="group" />}
      {!sharedPaper && <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 focus-visible:outline-accent">{search}{hideCompletedControl}</div>}
      {cleanRetrySession}
      {checklistStatus}
      {paperReport}
      {reviewPaper && <PaperReviewDialog scoreSaved scoreContext={{ archive: storageKey, score: { key: pastPaperKey(reviewPaper), label: reviewPaper.title, value: saved[pastPaperKey(reviewPaper)] ?? "", max: reviewPaper.maxMarks, mode: scoreHistory[pastPaperKey(reviewPaper)]?.at(-1)?.mode } }} scheme={{ url: noSpoilers && !finishedSessions.has(pastPaperKey(reviewPaper)) ? undefined : reviewPaper.markScheme, label: reviewPaper.markSchemeLabel ?? (reviewPaper.assessmentType === "free-response" ? "Scoring guidelines" : undefined) }} source={{
        title: [reviewPaper.title, archiveSittingKey(reviewPaper), reviewPaper.code, reviewPaper.variant].filter(Boolean).join(" · "),
        subject: studySubject ? [studySubject.level, studySubject.name, studySubject.board].filter(Boolean).join(" · ") : "",
        href: studySubject && writtenPaper(reviewPaper) ? cleanPaperHref(studySubject.path,pastPaperKey(reviewPaper)) : undefined,
        paperUrl: reviewPaper.questionPaper,
      }} close={() => setReviewPaper(null)} />}
      {sharedPaper ? viewControls : <>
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

      {viewControls}
      {showModified && !hasModified ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
          <p className="text-sm text-secondary">
            No modified papers for this subject yet. Modified (enlarged, braille,
            coloured-paper, etc.) versions will appear here when available.
          </p>
        </div>
      ) : (
        currentPapers.some(showPaper) ? <PaperGroups papers={currentPapers.filter(showPaper)} totalsPapers={currentPapers.filter(searchMatches)} {...groupProps} /> :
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
          <PaperGroups papers={legacyPapers.filter(showPaper)} totalsPapers={legacyPapers.filter(searchMatches)} {...groupProps} />
        </div>
      )}
      </>}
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
  totalsPapers?: PastPaper[];
  noSpoilers: boolean;
  finishedSessions: ReadonlySet<string>;
  density: "compact" | "comfortable";
  scoreHistory: PaperScoreHistory;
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

function PaperGroups(props: GroupProps) {
  const sections = paperQualificationSections(props.papers, props.totalsPapers ?? props.papers, props.storageKey);
  if (!sections.length) return <PaperTable {...props} />;
  return <div className="mt-7 space-y-8">
    {sections.map(({ label, papers, totals }) => (
      <PaperTable key={label} {...props} papers={papers} totalsPapers={totals} showQualifications={false} label={label} />
    ))}
  </div>;
}

function PaperTable({
  papers,
  totalsPapers = papers,
  noSpoilers, finishedSessions, density, scoreHistory,
  label,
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
}: GroupProps & { label?: string }) {
  const headingFor = (paper: PastPaper) => groupBy === "year" ? archiveSittingKey(paper)
    : archivePaperGroup(paper, storageKey) || archiveYearLabel(archiveSittingKey(paper));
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

  // Hiding finished cards should not change the paper columns or a sitting's
  // done/total count. Other filters still scope both the layout and progress.
  const { columns, regularOnly } = useMemo(() => groupBy === "year"
    ? sittingMatrixLayout(papers, totalsPapers, storageKey)
    : {columns: [], regularOnly: false}, [groupBy, papers, totalsPapers, storageKey]);
  const completionByHeading = new Map<string, { done: number; total: number }>();
  for (const paper of totalsPapers) {
    const heading = headingFor(paper);
    const tally = completionByHeading.get(heading) ?? { done: 0, total: 0 };
    tally.total++;
    if (checked.has(pastPaperKey(paper))) tally.done++;
    completionByHeading.set(heading, tally);
  }
  // Compact widths keep the text, forms and checkboxes usable in every cell.
  // Larger module/variant catalogues use the same cards with sitting headings.
  const matrix = columns.length > 0;
  const card = (paper: PastPaper, showYear: boolean, column?: string, distinguish = false) => {
    const key = pastPaperKey(paper);
    return <PaperRow
      key={key}
      paper={paper}
      course={storageKey}
      done={checked.has(key)}
      onToggleDone={done => onToggleDone(paper, done)}
      showYear={showYear}
      column={column}
      noSpoilers={noSpoilers && !finishedSessions.has(key)} hidePack={noSpoilers} compact={density === "compact"} history={scoreHistory[key] ?? []}
      distinguish={distinguish}
      showQualification={showQualifications}
      value={scores[key] ?? ""}
      dirty={(scores[key] ?? "") !== (saved[key] ?? "")}
      hasSaved={(saved[key] ?? "") !== ""}
      onChange={value => onScore(paper, value)}
      onSave={() => onSave(paper)}
      onReview={() => onReview(paper)}
      onRemove={() => onRemove(paper)}
      onReport={onReport ? () => onReport(paper) : undefined}
      onSit={onSit && writtenPaper(paper) ? () => onSit(paper) : undefined}
    />;
  };

  const countsFor = (heading: string, groupPapers: PastPaper[]) =>
    completionByHeading.get(heading) ?? { done: 0, total: groupPapers.length };
  const inTable = ([heading]: [string, PastPaper[]]) => matrix && isExamSitting(heading) === regularOnly;
  return <section className={label ? "min-w-0" : "mt-5 min-w-0"} aria-label={label ?? "Past papers"}>
    {label && <h2 className="mb-3 text-xl font-bold text-foreground">{label}</h2>}
    {!groups.length && <p className="text-sm text-secondary">{totalsPapers.length} / {totalsPapers.length} done · No unfinished papers in this view.</p>}
    {matrix && <div className="overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]">
      <table role="table" aria-label={label ?? "Past papers by sitting"} className="block w-full table-fixed border-collapse lg:table" data-density={density}>
        <colgroup className="hidden lg:table-column-group">
          <col className="w-[clamp(7rem,19%,12rem)]" />
          {columns.map(column => <col key={column} />)}
        </colgroup>
        <thead role="rowgroup" className="hidden border-b border-[var(--surface-border)] bg-[var(--surface-strong)] text-xs font-semibold uppercase tracking-wide text-secondary lg:table-header-group">
          <tr role="row">
            <th scope="col" className="px-3 py-3 text-left">Sitting</th>
            {columns.map(column => <th scope="col" className="break-words px-3 py-3 text-left" key={column}>{column}</th>)}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block lg:table-row-group">
          {groups.filter(inTable).map(([heading, groupPapers]) => {
            const counts = countsFor(heading, groupPapers);
            const buckets = papersByMatrixColumn(groupPapers, storageKey);
            return <tr key={heading} role="row" className="block border-b border-[var(--surface-border)] align-top last:border-b-0 lg:table-row">
              <th scope="row" role="rowheader" className="flex items-baseline justify-between gap-2 bg-[var(--surface-strong)] px-3 py-2.5 text-left lg:table-cell lg:bg-transparent lg:py-4">
                <span className="break-words text-sm font-bold text-foreground">{archiveYearLabel(heading)}</span>
                <span className="block whitespace-nowrap text-xs font-normal tabular-nums text-secondary">{counts.done} / {counts.total} done</span>
              </th>
              {columns.map(column => {
                const items = buckets.get(column);
                return items?.length
                  ? <td key={column} role="cell" className={"block min-w-0 px-2 py-1.5 lg:table-cell lg:px-1.5 " + (density === "compact" ? "py-1" : "py-2 lg:py-3")}>
                      <ul className={density === "compact" ? "space-y-1" : "space-y-2"}>{items.map(paper => card(paper, false, column, items.some(other =>
                        other !== paper && paperCellTitle(other.title, column) === paperCellTitle(paper.title, column) &&
                        other.variant === paper.variant && other.modificationLabel === paper.modificationLabel && other.code !== paper.code)))}</ul>
                    </td>
                  : <td key={column} role="cell" className="hidden px-3 py-4 text-secondary/60 lg:table-cell">
                      <span aria-hidden="true">—</span><span className="sr-only">No {column} shown for {archiveYearLabel(heading)}</span>
                    </td>;
              })}
            </tr>;
          })}
        </tbody>
      </table>
    </div>}
    <div className={matrix ? "mt-4 space-y-4" : "space-y-4"}>
      {groups.filter(group => !inTable(group)).map(([heading, groupPapers]) => {
        const counts = countsFor(heading, groupPapers);
        return <section key={heading} className="min-w-0 overflow-hidden rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-[var(--surface-border)] bg-[var(--surface-strong)] px-3 py-2.5">
            <h3 className="break-words text-sm font-bold text-foreground">{groupBy === "year" ? archiveYearLabel(heading) : heading}</h3>
            <span className="text-xs tabular-nums text-secondary">{counts.done} / {counts.total} done</span>
          </div>
          <ul className={`grid min-w-0 p-2 sm:grid-cols-2 xl:grid-cols-3 ${density === "compact" ? "gap-1.5" : "gap-3"}`}>{groupPapers.map(paper => card(paper, groupBy === "group" || !isExamSitting(heading)))}</ul>
        </section>;
      })}
    </div>
  </section>;
}

const action = "inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-md border border-[var(--surface-border)] px-2.5 py-1.5 text-xs font-semibold leading-tight text-foreground transition-colors hover:border-accent/40 hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-accent";

function PaperRow({
  paper, course, done, noSpoilers, hidePack, compact, history, onToggleDone, showYear, showQualification, column, distinguish, value, dirty, hasSaved, onChange, onSave, onRemove, onSit, onReport, onReview,
}: {
  paper: PastPaper;
  course?: string;
  done: boolean;
  noSpoilers: boolean;
  hidePack: boolean;
  compact: boolean;
  history: PaperScoreAttempt[];
  onToggleDone: (done: boolean) => void;
  showYear: boolean;
  column?: string;
  distinguish?: boolean;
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
  const cellTitle = paperCellTitle(paper.title, column);
  const metadata = [
    showQualification && paper.qualificationLevel ? (paper.qualificationLevel === "as-level" ? "AS Level" : "A Level") : null,
    showYear ? paper.session : null,
    !column || distinguish ? paper.code : null,
    paper.variant?.toLowerCase() !== cellTitle.toLowerCase() ? paper.variant : undefined,
    paper.modified ? (paper.modificationLabel ?? "Modified format") : null,
    !column && onSit && paper.durationMinutes ? `${paper.durationMinutes} min` : null,
  ].filter(Boolean);
  const markScheme = noSpoilers ? undefined : paper.markScheme;
  const examinerReport = noSpoilers ? undefined : paper.examinerReport;
  const extras = paper.extras?.filter(doc => !noSpoilers || !isSpoilerDocument(doc.label));
  const secondaryDocs = examinerReport || extras?.length;
  const documentStatuses = archiveDocumentStatuses(paper, noSpoilers);
  const comparisons = comparablePaperScores(history);
  const [playing, setPlaying] = useState<string>();
  const [paperShareFeedback, setPaperShareFeedback] = useState("");
  const [paperManualLink, setPaperManualLink] = useState("");
  async function copyPaperLink() {
    const link = sharedPaperUrl(new URL(window.location.href), paper);
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setPaperManualLink("");
      setPaperShareFeedback("Paper link copied");
    } catch {
      setPaperManualLink(link);
      setPaperShareFeedback("Copy the paper link below");
    }
  }
  const listening = extras?.find(extra => extra.url === playing);
  return (
    <li className={"min-w-0 rounded-xl border border-[var(--surface-border)] bg-primary/40 " + (compact ? "px-2 py-1" : "px-3 py-3")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {column && <p className="break-words pt-1 text-xs font-bold text-secondary lg:hidden">{column}</p>}
          {paper.questionPaper
            ? <DocumentLink href={paper.questionPaper}
                aria-label={`${qp}: ${title}`}
                className="inline-flex min-h-11 max-w-full items-center gap-1.5 break-words rounded text-sm font-bold leading-tight text-foreground underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">
                <span>{qp === "Question paper" && column ? "Paper" : qp}</span><ArrowUpRight className="size-3 shrink-0 text-secondary" aria-hidden="true" />
              </DocumentLink>
            : <p className="py-2 text-sm font-bold">Supporting material</p>}
          {cellTitle && <p className="break-words text-xs leading-tight text-secondary">{cellTitle}</p>}
          {metadata.length > 0 && <p className="mt-0.5 break-words text-[11px] leading-tight text-secondary">{metadata.join(" · ")}</p>}
        </div>
        <label className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--surface-strong)]" title={done ? "Completed · uncheck to undo" : "Mark as done"}>
          <input type="checkbox" checked={done} onChange={event => onToggleDone(event.target.checked)}
            aria-label={`Done: ${paper.title}, ${paper.session}${paper.code ? `, ${paper.code}` : ""}`}
            className="size-5 cursor-pointer rounded accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
        </label>
      </div>
      {(markScheme || secondaryDocs) && <div className="flex min-w-0 flex-wrap items-center gap-x-2" role="group" aria-label={`Supporting documents for ${title}`}>
        <PaperButton href={markScheme} secondary label={`${paper.markSchemeLabel ?? (freeResponse ? "Scoring guidelines" : "Mark scheme")}: ${title}`}>{paper.markSchemeLabel ?? (freeResponse ? "Scoring guidelines" : "Mark scheme")}</PaperButton>
        <PaperButton href={examinerReport} secondary label={`Examiner’s report: ${title}`}>{column ? "Report" : "Examiner’s report"}</PaperButton>
        {extras?.map(extra => isPlayableAudio(extra.url)
          ? <button key={extra.label + extra.url} type="button" aria-pressed={playing === extra.url} aria-controls={playing === extra.url ? `audio-${extra.url}` : undefined}
              onClick={() => setPlaying(playing === extra.url ? undefined : extra.url)}
              className={secondaryAction + (playing === extra.url ? " !text-accent" : "")}>
              <Headphones className="size-3.5 shrink-0 text-accent" aria-hidden="true" /> {extra.label}
            </button>
          : <PaperButton key={extra.label + extra.url} href={extra.url} secondary>{extra.label}</PaperButton>)}
      </div>}
      {documentStatuses.length > 0 && <details className="text-xs text-secondary">
        <summary className="min-h-11 cursor-pointer py-3 font-medium">Document availability</summary>
        <ul className="space-y-1.5 pb-2">
          {documentStatuses.map(({document, state, source, checkedOn}) => <li key={document}>
            {document === "questionPaper" ? qp : document === "markScheme" ? (paper.markSchemeLabel ?? (freeResponse ? "Scoring guidelines" : "Mark scheme")) : "Examiner’s report"}: {archiveDocumentStatusLabel[state]}
            {source && <>{checkedOn && <span> ({checkedOn})</span>}{" · "}<DocumentLink href={source} className="font-semibold text-accent underline">Board source</DocumentLink></>}
          </li>)}
        </ul>
      </details>}
      {listening && <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] p-2">
        <p className="mb-1.5 text-xs font-semibold text-secondary">{listening.label}</p>
        <audio id={`audio-${listening.url}`} controls autoPlay preload="metadata" src={listening.url} className="w-full"
          aria-label={`${listening.label} for ${title}`} />
      </div>}
      <div className="flex min-w-0 flex-wrap items-center gap-x-2">
        {onSit && <button type="button" onClick={onSit} className={secondaryAction + " font-semibold !text-accent"}>
          <Clock3 className="size-3.5 shrink-0" aria-hidden="true" /> {freeResponse ? "Practise section" : "Sit it"}
        </button>}
        {course && (hidePack ? paper.questionPaper && /\.pdf(?:$|[?#])/i.test(paper.questionPaper) : paper.questionPaper || markScheme || secondaryDocs) && <PaperPackLink course={course} paper={paper} questionsOnly={hidePack} />}
        {course && <button type="button" onClick={copyPaperLink} className={secondaryAction} aria-label={`Copy link to ${title}`}>
          <Link2 className="size-3.5 shrink-0" aria-hidden="true" /> Share paper
        </button>}
        {onReport && <button type="button" onClick={onReport} className={secondaryAction}
          aria-haspopup="dialog" aria-label={`Report a resource issue for ${title}`}>
          <Flag className="size-3.5 shrink-0" aria-hidden="true" /> Report issue
        </button>}
      </div>
      {paperShareFeedback && <p role="status" className="text-xs text-secondary">{paperShareFeedback}</p>}
      {paperManualLink && <input aria-label="Shareable paper link" readOnly value={paperManualLink}
        onFocus={event => event.target.select()} className="min-h-11 w-full rounded border border-[var(--surface-border)] bg-primary px-2 text-sm" />}
      <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1 border-t border-[var(--surface-border)] pt-1">
          <form aria-label={`Record score for ${title}`} onSubmit={event => { event.preventDefault(); if (canSave) onSave(); }}
            className="flex min-h-8 min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
            <label className="inline-flex items-center gap-1.5 whitespace-nowrap text-secondary">
              <span>Score</span>
              <input type="number" inputMode="decimal" step="any" min={0} max={paper.maxMarks} value={value} placeholder="—"
                onChange={event => onChange(event.target.value)} aria-label={`Your score for ${title}`}
                className="h-11 w-14 rounded border border-[var(--surface-border)] bg-primary px-1.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-accent" />
              {paper.maxMarks ? <span>/ {paper.maxMarks}</span> : null}
            </label>
            <button type="submit" aria-label={hasSaved ? `Log another score for ${title}` : `Save score for ${title}`} disabled={!canSave}
              className="min-h-11 min-w-11 rounded px-1 font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent disabled:text-secondary disabled:no-underline">
              {hasSaved ? "Log attempt" : column ? "Save" : "Save score"}
            </button>
            {hasSaved && !dirty && pct !== null && <span className="text-secondary">{pct}%</span>}
            {hasSaved && <button type="button" onClick={onRemove} title="Remove latest saved attempt" aria-label={`Remove latest score for ${title}`}
              className="grid size-11 shrink-0 place-items-center rounded text-secondary hover:text-red-400 focus-visible:outline-2 focus-visible:outline-accent">
              <X className="size-3.5" aria-hidden="true" />
            </button>}
          </form>
          {hasSaved && onReview && <button type="button" onClick={onReview} className={action}
            aria-haspopup="dialog" aria-label={`Review ${title}`}>Review paper</button>}
        </div>
      {history.length > 0 && <details className="text-xs text-secondary">
        <summary className="min-h-11 cursor-pointer py-2 font-medium text-accent">Score history · {history.length}</summary>
        <p className="mb-1">Only attempts with the same mode are compared. Earlier unlabelled scores stay separate.</p>
        {comparisons.map(({ mode, first, latest, change }) => <p key={mode}>
          {paperModes[mode]}: first {first.value} · latest {latest.value} ({change >= 0 ? "+" : ""}{change} marks)
        </p>)}
        <ol className="space-y-0.5 pb-2 pl-4">{history.map(attempt => <li key={attempt.id}>
          {attempt.value}{paper.maxMarks !== undefined ? ` / ${paper.maxMarks}` : ""} · {attempt.mode ? paperModes[attempt.mode] : "Earlier score"}
        </li>)}</ol>
      </details>}
    </li>
  );
}

const secondaryAction = "inline-flex min-h-11 min-w-11 max-w-full items-center gap-1 break-words rounded px-1.5 text-xs text-secondary underline-offset-4 hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent";

function PaperButton({ href, primary = false, secondary = false, label, children }: { href?: string; primary?: boolean; secondary?: boolean; label?: string; children: React.ReactNode }) {
  if (!href) return null;
  return (
    <DocumentLink href={href} aria-label={label}
      className={secondary ? secondaryAction : action + (primary ? " bg-[var(--surface-strong)]" : "")}>
      {primary && <FileText className="size-3.5 shrink-0 text-accent" aria-hidden="true" />}
      {children}
    </DocumentLink>
  );
}
