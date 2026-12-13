import type { CourseOverviewVariant, OverviewTopic } from "./courseOverview/model";
import type { PastPaper } from "./pastPapers";
import { archivePaperGroup, archiveSittingKey, archiveYearLabel, compareArchiveSittings, compareTiers } from "./paperPractice";

type ExamLevel = "as-level" | "a-level";
import { ocrBiologySubdivisions } from "./questionBankBiology";

export type BankTopic = { id: string; title: string; displayNumber?: string; year?: "12" | "13"; children?: BankTopic[] };

export function bankLeafIds(topic: BankTopic): string[] {
  return topic.children?.length ? topic.children.flatMap(bankLeafIds) : [topic.id];
}

export function bankSelectionState(ids: readonly string[], selected: ReadonlySet<string>): boolean | "mixed" {
  const count = ids.filter(id => selected.has(id)).length;
  return count > 0 && count === ids.length ? true : count ? "mixed" : false;
}

export function toggleBankSelection(ids: readonly string[], selected: ReadonlySet<string>): Set<string> {
  const remove = bankSelectionState(ids, selected) === true;
  const next = new Set(selected);
  ids.forEach(id => remove ? next.delete(id) : next.add(id));
  return next;
}
export type BankGroup = { id: string; title: string; topics: BankTopic[] };
export type BankOutline = { id: string; label: string; source?: string; groups: BankGroup[] };
export type BankFilterOption = { id: string; label: string; level?: ExamLevel; tier?: string };

const ocrBiologyCodes: Record<string, string[]> = {
  "1": ["1.1.1", "1.1.2", "1.1.3", "1.1.4"], "2": ["2.1.1", "2.1.2", "2.1.3", "2.1.4", "2.1.5", "2.1.6"],
  "3": ["3.1.1", "3.1.2", "3.1.3"], "4": ["4.1.1", "4.2.1", "4.2.2"],
  "5": ["5.1.1", "5.1.2", "5.1.3", "5.1.4", "5.1.5", "5.2.1", "5.2.2"],
  "6": ["6.1.1", "6.1.2", "6.1.3", "6.2.1", "6.3.1", "6.3.2"],
};

const gcseMathsSections: Record<string, string[]> = {
  Number: ["Structure and calculation", "Fractions, decimals and percentages", "Measures and accuracy"],
  Algebra: ["Notation, vocabulary and manipulation", "Graphs", "Solving equations and inequalities", "Sequences"],
  "Geometry and measures": ["Properties and constructions", "Mensuration and calculation", "Vectors"],
};

function titleFor(topic: OverviewTopic) {
  return [topic.number, topic.title].filter(Boolean).join(" · ");
}

export function buildBankOutline(
  variants: CourseOverviewVariant[] | undefined, level: string, subject: string, board: string,
): BankOutline[] {
  const rows = (variants ?? []).filter(variant => variant.topics?.length);
  const ocrBiology = subject === "biology" && board === "ocr-a" && ["as-level", "a-level"].includes(level);
  const edexcelMaths = subject === "mathematics" && board === "edexcel";
  const isGCSENumberedMaths = level === "gcse" && edexcelMaths;
  const edexcelSixth = edexcelMaths && ["as-level", "a-level"].includes(level);

  // Foundation and Higher share a topic hierarchy; tier is a paper filter, not a second syllabus.
  const sharedTier = rows.length > 1 && rows.every(v => /^(Foundation|Higher)( tier)?$/i.test(v.name) &&
    v.code === rows[0].code && JSON.stringify(v.topics?.map(({ title, subtopics }) => [title, subtopics])) ===
    JSON.stringify(rows[0].topics?.map(({ title, subtopics }) => [title, subtopics])));
  return (sharedTier ? [rows[0]] : rows).map(variant => {
    const raw = variant.topics ?? [];
    if (edexcelSixth) {
      const statistics = /^(Statistical|Data presentation|Probability|Hypothesis testing)/;
      const mechanics = /^(Quantities|Kinematics|Forces|Moments)/;
      const groups = [
        { id: "pure", title: "Pure mathematics", test: (t: OverviewTopic) => !statistics.test(t.title) && !mechanics.test(t.title) },
        { id: "statistics", title: "Statistics", test: (t: OverviewTopic) => statistics.test(t.title) },
        { id: "mechanics", title: "Mechanics", test: (t: OverviewTopic) => mechanics.test(t.title) },
      ].map((group) => ({
        id: group.id, title: group.title,
        topics: raw.filter(group.test).map(t => ({
          id: group.id + ":" + t.title.toLowerCase(),
          title: ({ "Coordinate geometry": "Co-ordinate geometry in the (x, y) plane", "Hypothesis testing": "Statistical hypothesis testing", "Quantities and units": "Quantities and units in mechanics" } as Record<string,string>)[t.title] ?? t.title,
          year: level === "a-level" && ["Numerical methods", "Moments"].includes(t.title) ? "13" as const
            : level === "as-level" ? "12" as const : undefined,
        })),
      })).filter(group => group.topics.length);
      return { id: variant.id, label: variant.name, source: variant.sources.at(-1)?.href, groups };
    }

    const groups = raw.map((topic, index): BankGroup => {
      const groupId = topic.number ?? String(index + 1);
      const codes = ocrBiology ? ocrBiologyCodes[groupId] : undefined;
      const sectionTitles = ocrBiology && groupId === "1" ? ["Planning", "Implementing", "Analysis", "Evaluation"]
        : topic.subtopics?.length ? topic.subtopics
        : isGCSENumberedMaths ? gcseMathsSections[topic.title] ?? [] : [];
      const year = ocrBiology ? (Number(groupId) === 1 && level === "a-level" ? undefined : Number(groupId) <= 4 ? "12" : "13")
        : level === "as-level" ? "12" : undefined;
      return {
        id: groupId,
        title: ocrBiology ? `Module ${groupId} · ${topic.title}` : titleFor(topic),
        topics: sectionTitles.length ? sectionTitles.map((title, i) => {
          const code = codes?.[i];
          const id = code ?? `${groupId}:${i + 1}`;
          const subdivisions = code ? ocrBiologySubdivisions[code] : undefined;
          return {
            id, title: code ? `${code} ${title}` : title, year,
            ...(subdivisions ? { children: subdivisions.map((label, j) => ({ id: `${id}:${j + 1}`, displayNumber: `${code}.${j + 1}`, title: label })) } : {}),
          };
        }) : [{ id: groupId, title: topic.title, year }],
      };
    });
    return { id: variant.id, label: sharedTier ? variant.code : variant.name, source: variant.sources.at(-1)?.href, groups };
  });
}

export const markBands = [
  { id: "2-5", label: "2–5 marks", min: 2, max: 5 },
  { id: "6-9", label: "6–9 marks", min: 6, max: 9 },
  { id: "10-17", label: "10–17 marks", min: 10, max: 17 },
] as const;

export function buildBankPaperFilters(archive: PastPaper[], storageKey?: string) {
  const papers = new Map<string, BankFilterOption>();
  const sittings = new Map<string, BankFilterOption>();
  const tiers = new Set<string>();
  for (const paper of archive) {
    if (!paper.questionPaper || paper.modified) continue;
    const level = paper.qualificationLevel;
    const tier = [paper.title, paper.variant ?? ""].join(" ").match(/\b(Foundation|Intermediate|Higher|Core|Extended)\b/i)?.[1];
    const group = archivePaperGroup(paper, storageKey);
    if (group) {
      const label = group + (level === "as-level" ? " (AS)" : "");
      const id = [level, group].join(":");
      papers.set(id, { id, label, level });
    }
    const sitting = archiveSittingKey(paper);
    if (!sittings.has(sitting)) sittings.set(sitting, { id: sitting, label: archiveYearLabel(sitting) });
    // The archive's titles retain tier metadata; one paper number can span both.
    if (tier) tiers.add(tier[0].toUpperCase() + tier.slice(1).toLowerCase());
  }
  const properPapers = [...papers.values()].sort((a,b) => a.label.localeCompare(b.label, "en", { numeric: true }));
  return {
    papers: properPapers,
    sittings: [...sittings.values()].sort((a,b) => compareArchiveSittings(a.id, b.id, "newest")),
    tiers: [...tiers].sort(compareTiers).map(t => ({ id: t.toLowerCase(), label: t })),
  };
}
