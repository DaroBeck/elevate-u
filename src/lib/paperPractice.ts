import type { PastPaper } from "./pastPapers";

export type ArchiveFilters = {
  group: string;
  year: string;
  variant: string;
  order: "newest" | "oldest";
};

const sessionMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const tierNames = ["Foundation", "Intermediate", "Higher"];

function sessionMonth(session: string): number {
  const first = session.split(" ")[0];
  return sessionMonths.indexOf(first);
}

export function compareTiers(a: string, b: string): number {
  const index = (tier: string) => tierNames.includes(tier) ? tierNames.indexOf(tier) : tierNames.length;
  return index(a) - index(b) || a.localeCompare(b);
}

export function filterArchive(papers: PastPaper[], filters: ArchiveFilters): PastPaper[] {
  const direction = filters.order === "oldest" ? 1 : -1;
  return papers.filter((paper) =>
    (!filters.group || paper.group === filters.group) &&
    (!filters.year || String(paper.year) === filters.year) &&
    (!filters.variant || paper.variant === filters.variant),
  ).sort((a, b) =>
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
  const modified = params.get("modified") === "1" && papers.some((p) => p.modified);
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
      year: scope.some((p) => String(p.year) === year) ? year : "",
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
