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
