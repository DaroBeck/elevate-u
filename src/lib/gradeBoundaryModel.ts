export type GradeBoundaryTier = "Foundation" | "Intermediate" | "Higher";
export type GradeBoundaryScale = "raw" | "ums" | "scaled" | "points";

export type GradeBoundarySitting = {
  sitting: string;
  marks: readonly (number | null)[];
  tier?: GradeBoundaryTier;
  maxMark?: number;
  maxMarkUnavailable?: boolean;
  scale?: GradeBoundaryScale;
  option?: string;
  entryCode?: string;
  grades?: readonly string[];
  source: string;
  sourceLabel?: string;
} | {
  sitting: string;
  unavailable: string;
};

export type GradeBoundarySeries = {
  title: string;
  code: string;
  maxMark: number;
  grades: readonly string[];
  sittings: readonly GradeBoundarySitting[];
  summaryPdf: string;
  scope?: "qualification" | "unit";
  scale?: GradeBoundaryScale;
  boardName?: string;
  notes?: readonly string[];
};

type GradeBoundaryGroup = {
  scale: GradeBoundaryScale;
  tier?: GradeBoundaryTier;
  option?: string;
  grades: readonly string[];
  rows: GradeBoundarySitting[];
};

export function groupGradeBoundarySittings(series: GradeBoundarySeries): GradeBoundaryGroup[] {
  const groups = new Map<string, GradeBoundaryGroup>();
  for (const row of series.sittings) {
    const [scale, tier, option] = "marks" in row
      ? [row.scale ?? series.scale ?? "raw", row.tier, row.option] as const
      : [series.scale ?? "raw", undefined, undefined] as const;
    const grades = "marks" in row ? row.grades ?? series.grades : series.grades;
    const key = JSON.stringify([scale, tier, option, grades]);
    const group = groups.get(key) ?? { scale, tier, option, grades, rows: [] };
    group.rows.push(row);
    groups.set(key, group);
  }
  const tierRank = { Foundation: 0, Intermediate: 1, Higher: 2 } as const;
  return [...groups.values()].sort((a, b) =>
    (a.option ?? "").localeCompare(b.option ?? "") ||
    (a.tier ? tierRank[a.tier] : -1) - (b.tier ? tierRank[b.tier] : -1) ||
    a.scale.localeCompare(b.scale));
}
