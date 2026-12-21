import { canHaveSubjectDefaults, emptySubjectDefaultOptions, studyFormats, studyTiers, type StudySubjectDefaults, type SubjectDefaultOptions } from "./studySubjectDefaults";
import type { PastPaper } from "./pastPapers";
import { defaultFsmqLegacyPeriod, fsmqPeriodForSelection, legacyPeriodForFsmqPaper, usesFsmqLegacyPeriods, type FsmqLegacyPeriod } from "./ocrFsmqPeriods";
import { findSharedPaper, sharedPaperParam } from "./sharedPaper";

/** Only sources that can run in the practice desk belong in a timed plan. */
export function canTimeArchivePaper(paper: PastPaper): boolean {
  return Boolean(paper.questionPaper && paper.assessmentType !== "coursework" &&
    !/\.(?:zip|docx?)(?:$|[?#])/i.test(paper.questionPaper) &&
    !/externally set|non.exam assessment|coursework/i.test(paper.title));
}

export type ArchiveFilters = {
  group: string;
  year: string;
  variant: string;
  qualification?: "as-level" | "a-level";
  order: "newest" | "oldest";
  query?: string;
};

const sessionMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const tierNames = ["Foundation", "Intermediate", "Higher", "Core", "Extended"];

const monthAliases: Record<string, number> = Object.fromEntries(
  sessionMonths.flatMap((month, index) => [[month.toLowerCase(), index], [month.slice(0, 3).toLowerCase(), index]]),
);
monthAliases.sept = 8;

function sessionMonth(session: string): number {
  const beforeYear = session.split(/\b(?:19|20)\d{2}\b/)[0];
  const tokens: string[] = beforeYear.toLowerCase().match(/[a-z]+/g) ?? [];
  // The published series is conventionally named for the last month:
  // May/June → June, October/November → November.
  const months = tokens.flatMap((token) => Object.hasOwn(monthAliases, token) ? [monthAliases[token]] : []);
  if (months.length) return months[months.length - 1];
  if (tokens.includes("winter")) return 0;
  if (tokens.includes("spring")) return 2;
  if (tokens.includes("summer")) return 5;
  if (tokens.includes("autumn") || tokens.includes("fall")) return 10;
  return -1;
}

export function compareTiers(a: string, b: string): number {
  const index = (tier: string) => tierNames.includes(tier) ? tierNames.indexOf(tier) : tierNames.length;
  return index(a) - index(b) || a.localeCompare(b);
}

const resourceKinds = ["specimen", "sample", "practice"] as const;
const archiveLabels = { specimen: "Specimen", sample: "Sample papers", practice: "Practice papers" } as const;

export function archiveYearKey(paper: PastPaper): string {
  if (paper.kind) return paper.kind === "past" ? String(paper.year) : paper.kind;
  if (/\bpractice papers?\b|^practice\b/i.test(paper.session)) return "practice";
  if (/\bspecimen\b|\bsample assessment materials\b|^sample set\b/i.test(paper.session)) return "specimen";
  if (/^sample\b/i.test(paper.session)) return "sample";
  return String(paper.year);
}

export function archiveYearLabel(key: string): string {
  return Object.hasOwn(archiveLabels, key) ? archiveLabels[key as keyof typeof archiveLabels] : key;
}

export function compareArchiveYears(a: string, b: string, order: ArchiveFilters["order"]): number {
  const aYear = /^\d{4}$/.test(a);
  const bYear = /^\d{4}$/.test(b);
  if (aYear && bYear) return (order === "oldest" ? 1 : -1) * (Number(a) - Number(b));
  if (aYear !== bYear) return aYear ? -1 : 1;
  return resourceKinds.indexOf(a as typeof resourceKinds[number]) - resourceKinds.indexOf(b as typeof resourceKinds[number]);
}

export function archiveSittingKey(paper: PastPaper): string {
  const kind = archiveYearKey(paper);
  if (!/^\d{4}$/.test(kind)) return kind;
  const label = paper.session.replace(/\s+/g, " ").trim();
  if (/^AP Exam Administration$/i.test(label)) return `${paper.year} AP administration`;
  if (/^(winter|spring|summer|autumn|fall)\b/i.test(label)) {
    const season = label.match(/^[a-z]+/i)![0].toLowerCase();
    return `${season === "fall" ? "Autumn" : season[0].toUpperCase() + season.slice(1)} ${paper.year}`;
  }
  const month = sessionMonth(label);
  if (month >= 0) return `${sessionMonths[month]} ${paper.year}`;
  if (!label || /^\d{4}$/.test(label)) return `${paper.year} (sitting not specified)`;
  return /\b(?:19|20)\d{2}\b/.test(label) ? label : `${label} ${paper.year}`;
}

export function isExamSitting(value: string): boolean {
  return !Object.hasOwn(archiveLabels, value);
}

export function compareArchiveSittings(a: string, b: string, order: ArchiveFilters["order"]): number {
  const aYear = Number(a.match(/\b(?:19|20)\d{2}\b/)?.[0]);
  const bYear = Number(b.match(/\b(?:19|20)\d{2}\b/)?.[0]);
  if (Number.isFinite(aYear) && Number.isFinite(bYear)) {
    return (order === "oldest" ? 1 : -1) * (aYear - bYear || sessionMonth(a) - sessionMonth(b)) || a.localeCompare(b);
  }
  if (Number.isFinite(aYear) !== Number.isFinite(bYear)) return Number.isFinite(aYear) ? -1 : 1;
  return compareArchiveYears(a, b, order) || a.localeCompare(b);
}

export type ArchiveFamily = "linear" | "modular" | "9-1" | "a-star-g" | "other";
type ArchiveKind = "edexcel" | "cambridge";
export type ArchiveFamilyProfile = { kind: ArchiveKind; families: ArchiveFamily[]; defaultFamily: ArchiveFamily };
const igcseEdexcel = /^igcse\/[^/]+\/edexcel(?:-[ab])?$/;
const igcseCambridge = /^igcse\/[^/]+\/cambridge$/;
export const archiveFamilyLabels: Record<ArchiveFamily, string> = {
  linear: "Linear", modular: "Modular", "9-1": "9–1", "a-star-g": "A*–G", other: "Other versions",
};

function cambridgeGrade(value?: string): ArchiveFamily | undefined {
  if (/^9\s*[-–—]\s*1\b/i.test(value ?? "")) return "9-1";
  if (/^A\*\s*[-–—]\s*G\b/i.test(value ?? "")) return "a-star-g";
}

export function archiveFamily(paper: PastPaper, kind: ArchiveKind): ArchiveFamily {
  if (kind === "cambridge") return cambridgeGrade(paper.variant) ?? "other";
  const code = paper.code?.trim().toUpperCase() ?? "";
  // Pearson published school units use 4W and their award/SAM codes use 4X.
  // Older linear codes take precedence over misleading imported “Modular” headings.
  if (/^4[WX][A-Z0-9]{2,}/.test(code)) return "modular";
  if (/^4[A-Z0-9]{2,}/.test(code)) return "linear";
  if (/^modular$/i.test(paper.variant ?? "") || /\(modular\)/i.test(paper.title)) return "modular";
  return "linear";
}

export function archiveFamilyProfile(storageKey: string, papers: PastPaper[]): ArchiveFamilyProfile | undefined {
  const kind = igcseEdexcel.test(storageKey) ? "edexcel" : igcseCambridge.test(storageKey) ? "cambridge" : undefined;
  if (!kind) return;
  const present = new Set(papers.map(paper => archiveFamily(paper, kind)));
  const primary = kind === "edexcel" ? ["linear", "modular"] as const : ["9-1", "a-star-g"] as const;
  if (!primary.every(family => present.has(family))) return;
  return {kind, families: [...primary, ...(present.has("other") ? ["other" as const] : [])], defaultFamily: primary[0]};
}

export function archiveTier(paper: PastPaper, profile?: ArchiveFamilyProfile): string {
  const value = paper.variant ?? "";
  if (profile?.kind === "cambridge" && cambridgeGrade(value)) return value.split(/\s+·\s+/).slice(1).join(" · ");
  if (profile?.kind === "edexcel" && /^(linear|modular)$/i.test(value)) return "";
  return value;
}

export function archiveDefaultOptions(storageKey: string, papers: PastPaper[]): SubjectDefaultOptions {
  if (!canHaveSubjectDefaults("/" + storageKey)) return emptySubjectDefaultOptions;
  const legacy = defaultLegacyArchive(papers);
  const current = papers.filter(p => !p.modified && Boolean(p.legacy) === legacy);
  const profile = archiveFamilyProfile(storageKey, papers);
  const available = new Set(current.map(p => archiveTier(p, profile)));
  const tiers = studyTiers.filter(tier => available.has(tier));
  const formats = studyFormats.filter(format => profile?.families.includes(format));
  return { tiers: tiers.length > 1 ? tiers : [], formats: formats.length > 1 ? formats : [] };
}

// Display/filter grouping is deliberately separate from pastPaperKey; old saved
// scores, mistake references and in-progress attempts must keep their raw keys.
export function archivePaperGroup(paper: PastPaper, storageKey?: string): string {
  const group = paper.group.trim();
  if (/^(?:sample|specimen|practice)(?:\s+(?:assessment\s+)?(?:materials?|papers?|sets?|resources?))?(?:\s*\(.*\))?$/i.test(group)) return "";
  if (!storageKey || !igcseEdexcel.test(storageKey)) return group;
  const title = paper.title.match(/\b(?:paper|unit)\s*0?(\d+)([a-z]{0,3})\b/i);
  const code = paper.code?.match(/\/(?:0)?(\d+)([a-z]{0,3})$/i);
  const modular = archiveFamily(paper, "edexcel") === "modular";
  // Modular unit 2 commonly has a component suffix of /1 (e.g. 4WCH2/1C).
  // The published title or unit qualification code is authoritative.
  const unit = paper.code?.match(/^4W(?:[A-Z]{2})?(\d)(?:[A-Z]|\/|$)/i);
  const number = modular ? title?.[1] ?? unit?.[1] ?? code?.[1] : title?.[1] ?? code?.[1];
  if (!number || !/^(?:Paper|Unit)\s*\d/i.test(group)) return group;
  const regional = /R$/i.test(code?.[2] ?? "") || /R$/i.test(title?.[2] ?? "");
  return `${modular ? "Unit" : "Paper"} ${Number(number)}${regional ? "R" : ""}`;
}

export function paperMatchesSearch(paper: PastPaper, query: string, storageKey?: string): boolean {
  let rest = query.toLowerCase();
  const text = [paper.title, paper.group, archivePaperGroup(paper, storageKey), paper.code,
    paper.session, paper.year, paper.variant, paper.modificationLabel, paper.qualificationLevel]
    .filter(Boolean).join(" ").toLowerCase();
  // “Paper 1” must not match Paper 2 just because the year includes a 1.
  const component = /\b(paper|unit|component|section)\s*(\d+[a-z]?)\b/g;
  const components = [...text.matchAll(component)].map((m) => m[1] + m[2]);
  if ([...rest.matchAll(component)].some((m) => !components.includes(m[1] + m[2]))) return false;
  rest = rest.replace(component, " ");
  const words = rest.match(/[a-z0-9]+/g) ?? [];
  const compactCode = (paper.code ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return words.every(word => text.includes(word) || compactCode.includes(word));
}

export function filterArchive(papers: PastPaper[], filters: ArchiveFilters, storageKey?: string, profile?: ArchiveFamilyProfile): PastPaper[] {
  const direction = filters.order === "oldest" ? 1 : -1;
  return papers.filter((paper) =>
    (!filters.query || paperMatchesSearch(paper, filters.query, storageKey)) &&
    (!filters.group || archivePaperGroup(paper, storageKey) === filters.group) &&
    (!filters.year || archiveSittingKey(paper) === filters.year || /^\d{4}$/.test(filters.year) && archiveYearKey(paper) === filters.year) &&
    (!filters.qualification || paper.qualificationLevel === filters.qualification) &&
    (!filters.variant || archiveTier(paper, profile) === filters.variant),
  ).sort((a, b) =>
    compareArchiveSittings(archiveSittingKey(a), archiveSittingKey(b), filters.order) ||
    direction * (a.year - b.year) ||
    direction * (sessionMonth(a.session) - sessionMonth(b.session)) ||
    archivePaperGroup(a, storageKey).localeCompare(archivePaperGroup(b, storageKey), undefined, { numeric: true }) ||
    compareTiers(archiveTier(a, profile), archiveTier(b, profile)) ||
    a.session.localeCompare(b.session),
  );
}

export const extraTimeOptions = [0, 25, 50] as const;

export function parseExtraTime(value: string): number | null {
  const text = value.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null;
  const percentage = Number(text);
  return Number.isFinite(percentage) && percentage >= 0 && percentage <= 200 ? percentage : null;
}

export function paperTimerSeconds(publishedMinutes: number | undefined, customMinutes: string, extraPercent: number): number {
  const hasPublishedTime = typeof publishedMinutes === "number" && Number.isFinite(publishedMinutes) && publishedMinutes > 0 && publishedMinutes <= 600;
  const minutes = hasPublishedTime ? publishedMinutes : Number(customMinutes);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 600 || (!hasPublishedTime && !Number.isInteger(minutes))) return 0;
  const extra = Number.isFinite(extraPercent) && extraPercent >= 0 && extraPercent <= 200 ? extraPercent : 0;
  return Math.round(minutes * 60 * (100 + extra) / 100);
}

export function secondsRemaining(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function formatClock(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export const defaultFilters: ArchiveFilters = { group: "", year: "", variant: "", order: "newest" };

export type ArchiveSelection = {
  legacy: boolean;
  legacyPeriod?: FsmqLegacyPeriod;
  modified: boolean;
  groupBy: "year" | "group";
  family?: ArchiveFamily;
  filters: ArchiveFilters;
};

export function defaultLegacyArchive(papers: PastPaper[]): boolean {
  return papers.some((paper) => paper.legacy) && !papers.some((paper) => !paper.legacy);
}

export function readArchiveSelection(params: URLSearchParams, papers: PastPaper[], storageKey?: string, profile?: ArchiveFamilyProfile, defaults?: StudySubjectDefaults): ArchiveSelection {
  const spec = params.get("spec");
  const oldTier = params.get("tier") ?? "";
  const requestedFamily = params.get("format") ?? (profile?.kind === "cambridge" ? cambridgeGrade(oldTier) : (["linear","modular"].includes(oldTier.toLowerCase()) ? oldTier.toLowerCase() : undefined));
  const datedFsmq = usesFsmqLegacyPeriods(storageKey);
  const allLegacy = defaultLegacyArchive(papers);
  const focusedPaper = datedFsmq ? findSharedPaper(papers, params.get(sharedPaperParam) ?? params.get("attempt") ?? params.get("retryPaper")) : undefined;
  const chosenPeriod = datedFsmq ? fsmqPeriodForSelection(params, focusedPaper) : undefined;
  const legacy = spec === "legacy" || (spec !== "current" && (allLegacy || Boolean(chosenPeriod))) || (datedFsmq && allLegacy);
  const legacyPeriod = datedFsmq && legacy ? chosenPeriod ?? defaultFsmqLegacyPeriod : undefined;
  // Older share URLs omitted the board default. A paper/unit selector can
  // recover the format when only one family uses that exact selector.
  const linkedGroup = params.get("paper");
  const groupFamilies = profile && linkedGroup ? profile.families.filter(option => papers.some(p =>
    Boolean(p.legacy) === legacy && archiveFamily(p, profile.kind) === option && archivePaperGroup(p, storageKey) === linkedGroup)) : [];
  const linkedFamily = !params.has("format") && !requestedFamily && groupFamilies.length === 1 ? groupFamilies[0] : undefined;
  const savedFamily = profile && !params.has("format") && !requestedFamily && papers.some(p =>
    Boolean(p.legacy) === legacy && !p.modified && archiveFamily(p, profile.kind) === defaults?.format)
    ? profile.families.find(option => option === defaults?.format) : undefined;
  const family = profile?.families.find(option => option === requestedFamily) ?? linkedFamily ?? savedFamily ?? profile?.defaultFamily;
  const familyPool = family && profile ? papers.filter(p => archiveFamily(p, profile.kind) === family) : papers;
  const pool = legacyPeriod ? familyPool.filter(p => legacyPeriodForFsmqPaper(p) === legacyPeriod) : familyPool;
  const modified = params.get("modified") === "1" && pool.some((p) => p.modified && Boolean(p.legacy) === legacy);
  const scope = pool.filter((p) => Boolean(p.legacy) === legacy && Boolean(p.modified) === modified);
  const group = params.get("paper") ?? "";
  const requestedSitting = params.get("session") ?? params.get("year") ?? "";
  const qualification = params.get("qualification");
  const selectedLevel = (qualification === "as-level" || qualification === "a-level") &&
    scope.some((p) => p.qualificationLevel === qualification) ? qualification : undefined;
  const available = selectedLevel ? scope.filter((p) => p.qualificationLevel === selectedLevel) : scope;
  const sittings = [...new Set(available.map(archiveSittingKey))];
  const year = sittings.includes(requestedSitting) ? requestedSitting :
    /^\d{4}$/.test(requestedSitting)
      ? sittings.filter((key) => key.includes(requestedSitting)).sort((a, b) => compareArchiveSittings(a, b, "newest"))[0] ?? ""
      : "";
  const explicitTier = profile?.kind === "cambridge" && cambridgeGrade(oldTier) ? oldTier.split(/\s+·\s+/).slice(1).join(" · ") : oldTier;
  const scopeForDefault = available.filter(p => (!group || archivePaperGroup(p, storageKey) === group) &&
    (!year || archiveSittingKey(p) === year));
  const variant = !params.has("tier") && defaults?.tier && scopeForDefault.some(p => archiveTier(p, profile) === defaults.tier)
    ? defaults.tier : explicitTier;
  return {
    legacy,
    ...(legacyPeriod ? {legacyPeriod} : {}),
    modified,
    groupBy: params.get("view") === "paper" ? "group" : "year",
    ...(family ? { family } : {}),
    filters: {
      group: available.some((p) => archivePaperGroup(p, storageKey) === group) ? group : "",
      year,
      variant: available.some((p) => archiveTier(p, profile) === variant) ? variant : "",
      ...(selectedLevel ? { qualification: selectedLevel } : {}),
      order: params.get("sort") === "oldest" ? "oldest" : "newest",
      ...(params.get("q")?.trim() ? { query: params.get("q")!.trim().slice(0, 100) } : {}),
    },
  };
}

export function writeArchiveSelection(url: URL, { legacy, legacyPeriod, modified, groupBy, family, filters }: ArchiveSelection, defaultLegacy = false, defaultFamily?: ArchiveFamily, keep: StudySubjectDefaults | "portable" = {}): URL {
  const next = new URL(url);
  const changes: Record<string, string> = {
    format: family && (family !== defaultFamily || keep === "portable" || keep.format) ? family : "",
    spec: legacy ? "legacy" : defaultLegacy ? "current" : "",
    ...(usesFsmqLegacyPeriods(next.pathname) ? {period: legacy ? legacyPeriod ?? "" : ""} : {}),
    modified: modified ? "1" : "",
    view: groupBy === "group" ? "paper" : "",
    tier: filters.variant || (keep === "portable" || keep.tier ? "all" : ""),
    paper: filters.group,
    year: "",
    session: filters.year,
    qualification: filters.qualification ?? "",
    sort: filters.order === "oldest" ? "oldest" : "",
    q: filters.query?.trim().slice(0, 100) ?? "",
  };
  for (const [key, value] of Object.entries(changes)) {
    if (next.searchParams.get(key) === value) continue;
    if (value) next.searchParams.set(key, value);
    else next.searchParams.delete(key);
  }
  return next;
}

export function hasRecordedScore(value: string | undefined): boolean {
  return typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value));
}

/** Supplemental answer documents are not part of a spoiler-free sitting. */
export function isSpoilerDocument(label: string) {
  return /\b(?:mark(?:ing)?[ -]*scheme|answer(?:ed|s)?(?![ -]+(?:book(?:let)?|sheet))|solutions?|(?:listening[ -]+)?transcripts?|examiner.?s?[ -]+reports?|scoring[ -]+guid(?:e|elines))\b/i.test(label);
}
