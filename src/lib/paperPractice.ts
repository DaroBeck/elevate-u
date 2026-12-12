import type { PastPaper } from "./pastPapers";

export type ArchiveFilters = {
  group: string;
  year: string;
  variant: string;
  order: "newest" | "oldest";
};

export function filterArchive(papers: PastPaper[], filters: ArchiveFilters): PastPaper[] {
  const direction = filters.order === "oldest" ? 1 : -1;
  return papers.filter((paper) =>
    (!filters.group || paper.group === filters.group) &&
    (!filters.year || String(paper.year) === filters.year) &&
    (!filters.variant || paper.variant === filters.variant),
  ).sort((a, b) =>
    direction * (a.year - b.year) ||
    a.group.localeCompare(b.group, undefined, { numeric: true }) ||
    (a.variant ?? "").localeCompare(b.variant ?? "") ||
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

export function readArchiveSelection(params: URLSearchParams, papers: PastPaper[]): ArchiveSelection {
  const legacy = params.get("spec") === "legacy";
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

export function writeArchiveSelection(url: URL, { legacy, modified, groupBy, filters }: ArchiveSelection): URL {
  const next = new URL(url);
  const changes: Record<string, string> = {
    spec: legacy ? "legacy" : "",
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
