import type { PastPaper } from "./pastPapers";

export type ArchiveFilters = {
  group: string;
  year: string;
  variant: string;
  order: "newest" | "oldest";
};

const sessionMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const tierNames = ["Foundation", "Intermediate", "Higher", "Core", "Extended"];

function sessionMonth(session: string): number {
  const first = session.split(" ")[0];
  return sessionMonths.indexOf(first);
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

export function filterArchive(papers: PastPaper[], filters: ArchiveFilters): PastPaper[] {
  const direction = filters.order === "oldest" ? 1 : -1;
  return papers.filter((paper) =>
    (!filters.group || paper.group === filters.group) &&
    (!filters.year || archiveYearKey(paper) === filters.year) &&
    (!filters.variant || paper.variant === filters.variant),
  ).sort((a, b) =>
    compareArchiveYears(archiveYearKey(a), archiveYearKey(b), filters.order) ||
    direction * (a.year - b.year) ||
    direction * (sessionMonth(a.session) - sessionMonth(b.session)) ||
    a.group.localeCompare(b.group, undefined, { numeric: true }) ||
    compareTiers(a.variant ?? "", b.variant ?? "") ||
    a.session.localeCompare(b.session),
  );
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
  modified: boolean;
  groupBy: "year" | "group";
  filters: ArchiveFilters;
};

export function defaultLegacyArchive(papers: PastPaper[]): boolean {
  return papers.some((paper) => paper.legacy) && !papers.some((paper) => !paper.legacy);
}

export function readArchiveSelection(params: URLSearchParams, papers: PastPaper[]): ArchiveSelection {
  const spec = params.get("spec");
  const legacy = spec === "legacy" || (spec !== "current" && defaultLegacyArchive(papers));
  const modified = params.get("modified") === "1" && papers.some((p) => p.modified && Boolean(p.legacy) === legacy);
  const scope = papers.filter((p) => Boolean(p.legacy) === legacy && Boolean(p.modified) === modified);
  const group = params.get("paper") ?? "";
  const year = params.get("year") ?? "";
  const variant = params.get("tier") ?? "";
  return {
    legacy,
    modified,
    groupBy: params.get("view") === "paper" ? "group" : "year",
    filters: {
      group: scope.some((p) => p.group === group) ? group : "",
      year: scope.some((p) => archiveYearKey(p) === year) ? year : "",
      variant: scope.some((p) => p.variant === variant) ? variant : "",
      order: params.get("sort") === "oldest" ? "oldest" : "newest",
    },
  };
}

export function writeArchiveSelection(url: URL, { legacy, modified, groupBy, filters }: ArchiveSelection, defaultLegacy = false): URL {
  const next = new URL(url);
  const changes: Record<string, string> = {
    spec: legacy ? "legacy" : defaultLegacy ? "current" : "",
    modified: modified ? "1" : "",
    view: groupBy === "group" ? "paper" : "",
    tier: filters.variant,
    paper: filters.group,
    year: filters.year,
    sort: filters.order === "oldest" ? "oldest" : "",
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
