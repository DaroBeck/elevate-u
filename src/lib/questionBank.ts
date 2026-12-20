import type { CourseOverviewVariant, OverviewTopic } from "./courseOverview/model";
import type { PastPaper } from "./pastPapers";
import { archivePaperGroup, archiveSittingKey, archiveYearLabel, compareArchiveSittings, compareTiers } from "./paperPractice";

import { ocrBiologySubdivisions } from "./questionBankBiology";
import { edexcelChemistrySubdivisions } from "./questionBankChemistry";
import { meiMathsSubdivisions, meiMathsTopicKeys } from "./questionBankMaths";

type ExamLevel = "as-level" | "a-level";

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
export type BankGroup = { id: string; title: string; topics: BankTopic[]; topicIndex?: true };
export type BankOutline = { id: string; label: string; source?: string; groups: BankGroup[] };
export type BankFilterOption = { id: string; label: string; level?: ExamLevel; tiers?: string[] };

// Verified additions are loaded server-side for the exact route and specification variant.
export type BankSpecNode = { code?: string; title: string; matchTitle?: string; refineOnly?: true; children?: readonly BankSpecNode[] };
export type BankSpecDetails = Readonly<Record<string, {
  source: string; topics: Readonly<Record<string, readonly BankSpecNode[]>>; replaceSections?: readonly string[];
  /** Outline groups the bank leaves out, by title key: a summary the option groups list in full (AQA History). */
  hideGroups?: readonly string[];
  /** Groups the course overview doesn't list (withdrawn papers whose questions stay in the bank). */
  extraGroups?: readonly { id: string; title: string; topics: readonly BankSpecNode[] }[];
}>>;

// Normalise only typography and existing numeric prefixes; do not conflate similarly named topics.
export function bankTopicTitleKey(title: string) {
  return title.normalize("NFKD").toLowerCase()
    .replace(/^(?:(?:module|unit|topic|section)\s+)?(?:\d+(?:\.\d+)*|[a-z]{1,2}\d+)\s*[·.:–—-]?\s+(?=[a-z])/i, "")
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
}

function numberDisplay(node: BankSpecNode) {
  return node.code && !/^\d{1,2}$/.test(node.code) ? node.code : undefined;
}

function enrichBankTopic(
  group: BankGroup, detail: Readonly<Record<string, readonly BankSpecNode[]>>, replaceSections?: readonly string[],
): BankGroup {
  const leaf = group.topics.length === 1 && group.topics[0].id === group.id && !group.topics[0].children;
  const children = detail[bankTopicTitleKey(group.title)] ?? (leaf ? detail[bankTopicTitleKey(group.topics[0].title)] : undefined);
  const convert = (parentId: string, nodes: readonly BankSpecNode[], year?: BankTopic["year"]): BankTopic[] => nodes.map((node, index) => {
    const part = node.code ?? (bankTopicTitleKey(node.title).replace(/ /g, "-") || String(index + 1));
    const id = `${parentId}~${part}:${index + 1}`;
    return { id, title: node.title, displayNumber: numberDisplay(node), year, ...(node.children?.length ? {children: convert(id, node.children, year)} : {}) };
  });
  if ((leaf || replaceSections?.includes(bankTopicTitleKey(group.title))) && children?.length) return { ...group, topics: convert(group.id, children, group.topics[0].year) };
  if (!children?.length) return {
    ...group,
    topics: group.topics.map(topic => {
      const direct = detail[bankTopicTitleKey(topic.title)];
      return !topic.children?.length && direct?.length ? { ...topic, children: convert(topic.id, direct, topic.year) } : topic;
    }),
  };
  const byTitle = new Map(children.map(node => [bankTopicTitleKey(node.matchTitle ?? node.title), node]));
  const tops = group.topics.map(topic => {
    const hit = byTitle.get(bankTopicTitleKey(topic.title));
    return !hit || topic.children?.length ? topic : {
      ...topic, title: hit.refineOnly ? topic.title : hit.title, displayNumber: numberDisplay(hit) ?? topic.displayNumber,
      ...(hit.children?.length ? {children: convert(topic.id, hit.children, topic.year)} : {}),
    };
  });
  const previous = new Set(group.topics.map(topic => bankTopicTitleKey(topic.title)));
  return { ...group, topics: [...tops, ...convert(group.id, children.filter(node => !node.refineOnly && !previous.has(bankTopicTitleKey(node.matchTitle ?? node.title))))] };
}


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

function foldBankOptions(groups: BankGroup[], variant: CourseOverviewVariant) {
  const grouped = new Map<string, BankGroup[]>();
  for (const group of groups) {
    const key = bankTopicTitleKey(group.title);
    grouped.set(key, [...(grouped.get(key) ?? []), group]);
  }
  const byOption = new Map<string, Set<string>>();
  for (const option of variant.options ?? []) for (const choice of option.choices) {
    const key = bankTopicTitleKey(choice.title);
    const codes = byOption.get(key) ?? new Set();
    codes.add(choice.code.toLowerCase());
    byOption.set(key, codes);
  }
  const markers = new Map<string, string>();
  const remaining: BankGroup[] = [];
  for (const [index, option] of (variant.options ?? []).entries()) {
    const marker = /\bminor\b/i.test(option.label) ? "Minor option"
      : /\bmajor\b/i.test(option.label) ? "Major option" : "Optional";
    const topics: BankTopic[] = [];
    option.choices.forEach((choice, i) => {
      const key = bankTopicTitleKey(choice.title);
      const matches = grouped.get(key);
      // A title shared by different units or by multiple entry options is not
      // enough to prove the rows are interchangeable.
      if (matches?.length === 1 && byOption.get(key)?.size === 1) {
        markers.set(matches[0].id, marker);
      } else {
        topics.push({ id: `option-${index + 1}:${i + 1}`, title: choice.title, displayNumber: choice.code || undefined });
      }
    });
    if (topics.length) remaining.push({ id: `option-${index + 1}`, title: option.label, topics });
  }
  return {
    groups: groups.map(group => {
      const marker = markers.get(group.id);
      if (!marker) return group;
      const mark = (title: string) => `${title.replace(/\s+(?:minor|major)$/i, "")} (${marker})`;
      const key = bankTopicTitleKey(group.title);
      return { ...group, title: mark(group.title), topics: group.topics.map(topic =>
        topic.id === group.id && bankTopicTitleKey(topic.title) === key ? { ...topic, title: mark(topic.title) } : topic) };
    }),
    optionGroups: remaining,
  };
}

/** ElevateU's subdivisions under each topic: for each outline topic, the keys of
 * the subdivision lists it takes (Edexcel Chemistry "2A"; MEI Maths "P9"). The
 * children's display numbers ("2A.3", "P9.3") are what questions are tagged with. */
function withSubdivisions(group: BankGroup, lists: Record<string, readonly string[]>, keysFor: (topic: BankTopic, group: BankGroup) => string[]): BankGroup {
  return {
    ...group,
    topics: group.topics.map(topic => {
      if (topic.children?.length) return topic;
      const children = keysFor(topic, group).flatMap(section => (lists[section] ?? []).map((title, j) => ({
        id: `${topic.id}:${section}.${j + 1}`, displayNumber: `${section}.${j + 1}`, title, year: topic.year,
      })));
      return children.length ? { ...topic, children } : topic;
    }),
  };
}

/** Edexcel Chemistry: a topic or section's own list; a topic with no sections in the
 * outline (AS "2") takes its sections' lists. */
function chemistryKeys(topic: BankTopic, group: BankGroup) {
  const key = topic.displayNumber ?? (topic.id === group.id ? group.id : undefined);
  if (!key) return [];
  return edexcelChemistrySubdivisions[key] ? [key]
    : Object.keys(edexcelChemistrySubdivisions).filter(k => new RegExp(`^${key}[A-E]$`).test(k));
}

const meiMathsKeys = (topic: BankTopic) => {
  const key = meiMathsTopicKeys[topic.title];
  return key ? [key] : [];
};

export function buildBankOutline(
  variants: CourseOverviewVariant[] | undefined, level: string, subject: string, board: string, details: BankSpecDetails = {},
): BankOutline[] {
  const rows = (variants ?? []).filter(variant => variant.topics?.length || variant.options?.some(option => option.choices.length));
  const ocrBiology = subject === "biology" && board === "ocr-a" && ["as-level", "a-level"].includes(level);
  const edexcelChemistry = subject === "chemistry" && board === "edexcel" && ["as-level", "a-level"].includes(level);
  const meiMaths = subject === "mathematics" && board === "ocr-b" && ["as-level", "a-level"].includes(level);
  const edexcelMaths = subject === "mathematics" && board === "edexcel";
  const isGCSENumberedMaths = level === "gcse" && edexcelMaths;
  const edexcelSixth = edexcelMaths && ["as-level", "a-level"].includes(level);

  // Foundation and Higher share a topic hierarchy; tier is a paper filter, not a second syllabus.
  const sharedTier = rows.length > 1 && rows.every(v => /(^|· )(Foundation|Higher)( tier)?$/i.test(v.name) &&
    v.code === rows[0].code && JSON.stringify(v.topics?.map(({ title, subtopics }) => [title, subtopics])) ===
    JSON.stringify(rows[0].topics?.map(({ title, subtopics }) => [title, subtopics])));
  return (sharedTier ? [rows[0]] : rows).map(variant => {
    const raw = variant.topics ?? [];
    const distinction = details[variant.id];
    const expand = (groups: BankGroup[]) => distinction ? groups.map(group => enrichBankTopic(group, distinction.topics, distinction.replaceSections)) : groups;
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
      const folded = foldBankOptions(expand(groups), variant);
      return { id: variant.id, label: variant.name, source: distinction?.source ?? variant.sources.at(-1)?.href, groups: [...folded.groups, ...folded.optionGroups] };
    }

    const seenGroups = new Set<string>();
    const groups = raw.map((topic, index): BankGroup => {
      const baseId = topic.number ?? String(index + 1);
      const groupId = seenGroups.has(baseId) ? `${baseId}~${index + 1}` : baseId;
      seenGroups.add(groupId);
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
            ...(code && !subdivisions ? { displayNumber: code } : {}),
            ...(subdivisions ? { children: subdivisions.map((label, j) => ({ id: `${id}:${j + 1}`, displayNumber: `${code}.${j + 1}`, title: label })) } : {}),
          };
        }) : [{ id: groupId, title: topic.title, year }],
      };
    });
    const pearsonFurther = subject === "further-mathematics" && board === "edexcel" && ["as-level", "a-level"].includes(level);
    const core = pearsonFurther ? groups.filter((_, index) => raw[index].assessedIn.every(id => id === "p1" || id === "p2")) : [];
    const paperGroups = core.length ? [
      { id: "core-pure", title: "Core Pure", topics: core.flatMap(group => group.topics) },
      ...groups.filter(group => !core.includes(group)),
    ] : groups;
    const folded = foldBankOptions(expand(paperGroups), variant);
    const enriched = edexcelChemistry ? folded.groups.map(g => withSubdivisions(g, edexcelChemistrySubdivisions, chemistryKeys))
      : meiMaths ? folded.groups.map(g => withSubdivisions(g, meiMathsSubdivisions, meiMathsKeys)) : folded.groups;
    // an option group (a paper's choice of studies) takes its studies' parts like any other group
    const optionGroups = distinction ? folded.optionGroups.map(g => enrichBankTopic(g, distinction.topics, distinction.replaceSections)) : folded.optionGroups;
    const flat = enriched.length > 1 && enriched.every(g => g.topics.length === 1 && g.topics[0].id === g.id && !g.topics[0].children?.length);
    const topicGroups = flat ? [{
      id: "specification-topics", title: "Specification topics", topicIndex: true as const,
      topics: enriched.flatMap(g => g.topics.map(topic => ({ ...topic, title: g.title }))),
    }] : enriched;
    const extra = (distinction?.extraGroups ?? []).map((group): BankGroup => {
      const convert = (parentId: string, nodes: readonly BankSpecNode[], year?: BankTopic["year"]): BankTopic[] => nodes.map((node, index) => {
        const id = `${parentId}~${node.code ?? bankTopicTitleKey(node.title).replace(/ /g, "-")}:${index + 1}`;
        return { id, title: node.title, displayNumber: numberDisplay(node), year, ...(node.children?.length ? { children: convert(id, node.children) } : {}) };
      });
      return { id: group.id, title: group.title, topics: convert(group.id, group.topics, level === "as-level" ? "12" : undefined) };
    });
    const hidden = new Set(distinction?.hideGroups ?? []);
    const shown = topicGroups.filter(group => !hidden.has(bankTopicTitleKey(group.title)));
    return { id: variant.id, label: sharedTier ? variant.code : variant.name, source: distinction?.source ?? variant.sources.at(-1)?.href, groups: [...shown, ...optionGroups, ...extra] };
  });
}

type BankPickerLabel = { title: string; number?: string };

function pickerTopicTitle(title: string) {
  // Remove existing display prefixes, not meaningful numbers in the title.
  // The original title, board reference and stable key remain on the outline.
  return title.replace(/^(?:(?:module|unit|topic|theme|section|component)\s+)?(?:[A-Z]\d{0,3}|\d{1,3})(?:\.\d+)*\s+·\s+/i, "")
    .replace(/^\d+(?:\.\d+)+\s+(?=\S)/, "");
}

/** Number the unfiltered tree, so tier changes and expansion never shift labels. */
export function getBankPickerLabels(groups: readonly BankGroup[]) {
  const sections = new Map<string, BankPickerLabel>();
  const topics = new Map<string, BankPickerLabel>();
  let section = 0;
  function visit(topic: BankTopic, paths: readonly number[]) {
    topics.set(topic.id, { title: pickerTopicTitle(topic.title), number: paths.join(".") });
    // .0 is the main heading's display suffix, not a child level.
    const parent = paths.at(-1) === 0 ? paths.slice(0, -1) : paths;
    topic.children?.forEach((child, index) => visit(child, [...parent, index + 1]));
  }
  for (const group of groups) {
    const title = pickerTopicTitle(group.title);
    if (group.topicIndex) {
      // This is just the expandable list wrapper, not a topic in the syllabus.
      sections.set(group.id, { title });
      group.topics.forEach(topic => visit(topic, [++section, 0]));
      continue;
    }
    section += 1;
    sections.set(group.id, { title, number: `${section}.0` });
    group.topics.forEach((topic, index) => visit(topic, [
      section, group.topics.length === 1 && !topic.children?.length && pickerTopicTitle(topic.title) === title ? 0 : index + 1,
    ]));
  }
  return { sections, topics };
}

export const markBands = [
  { id: "2-5", label: "2–5 marks", min: 2, max: 5 },
  { id: "6-9", label: "6–9 marks", min: 6, max: 9 },
  { id: "10-17", label: "10–17 marks", min: 10, max: 17 },
] as const;

const namedTiers = ["Foundation", "Intermediate", "Higher", "Core", "Extended"] as const;
type NamedTier = typeof namedTiers[number];

export function archiveBankTier(paper: PastPaper, knownRoute: boolean) {
  const field = [paper.variant, paper.title].filter(Boolean).join(" ");
  // Core/Extended are Cambridge tier labels, but "Core Pure" and "Extended
  // Response" elsewhere are not tiers.
  for (const tier of namedTiers) {
    if (new RegExp(`(?:^|[ ·(–-])${tier}(?: Tier)?(?:$|[ )·–-])`, "i").test(field) &&
      (!knownRoute || !["Core", "Extended"].includes(tier) ||
        new RegExp(`(?:\\b${tier} tier\\b|\\(${tier}\\))`, "i").test(field) ||
        paper.variant?.split(" · ").at(-1)?.toLowerCase() === tier.toLowerCase())) return tier;
  }
}

export function buildBankPaperFilters(archive: PastPaper[], storageKey?: string, variants: CourseOverviewVariant[] = []) {
  const papers = new Map<string, BankFilterOption>();
  const sittings = new Map<string, BankFilterOption>();
  const tiers = new Set<NamedTier>();
  const tieredLevel = !storageKey || /^(?:gcse|igcse|o-level)\//.test(storageKey);
  if (tieredLevel) for (const variant of variants) {
    const declared = namedTiers.find(tier => new RegExp(`(?:^|[· (–-])${tier}(?: tier)?\\)?$`, "i").test(variant.name));
    if (declared) tiers.add(declared);
    // Some boards document both tiers in a single course overview, including
    // AQA 8461. The tier still exists without indexed past papers.
    for (const family of [["Foundation", "Higher"], ["Core", "Extended"]] as const) {
      if (!family.every(tier => new RegExp(`\\b${tier}\\b`, "i").test(variant.summary))) continue;
      if (!/\btier|entered|entry rout/i.test(variant.summary)) continue;
      for (const tier of family) tiers.add(tier);
      if (family[0] === "Foundation" && /\bIntermediate\b/i.test(variant.summary)) tiers.add("Intermediate");
    }
  }
  for (const paper of archive) {
    if (!paper.questionPaper || paper.modified) continue;
    const level = paper.qualificationLevel;
    const tier = tieredLevel ? archiveBankTier(paper, Boolean(storageKey)) : undefined;
    const group = archivePaperGroup(paper, storageKey);
    if (group) {
      const label = group + (level === "as-level" ? " (AS)" : "");
      const id = [level, group].join(":");
      const previous = papers.get(id);
      const tierId = tier?.toLowerCase();
      // Keep an ambiguous paper available rather than hiding it from a tier.
      const paperTiers = tierId && (!previous || previous.tiers) ? [...new Set([...(previous?.tiers ?? []), tierId])] : undefined;
      papers.set(id, { id, label, level, ...(paperTiers ? { tiers: paperTiers } : {}) });
    }
    const sitting = archiveSittingKey(paper);
    if (!sittings.has(sitting)) sittings.set(sitting, { id: sitting, label: archiveYearLabel(sitting) });
    if (tier && !paper.legacy) tiers.add(tier);
  }
  const properPapers = [...papers.values()].sort((a,b) => a.label.localeCompare(b.label, "en", { numeric: true }));
  return {
    papers: properPapers,
    sittings: [...sittings.values()].sort((a,b) => compareArchiveSittings(a.id, b.id, "newest")),
    tiers: [...tiers].sort(compareTiers).map(t => ({ id: t.toLowerCase(), label: t })),
  };
}

/** Only hide topics explicitly marked Higher-only by the specification. */
export function bankGroupsForTier(groups: BankGroup[], tier: string): BankGroup[] {
  if (tier !== "foundation") return groups;
  const higherOnly = /\b(?:HT|Higher Tier) only\b/i;
  const removeHigher = (topic: BankTopic): BankTopic[] => {
    if (higherOnly.test(topic.title)) return [];
    if (!topic.children?.length) return [topic];
    const children = topic.children.flatMap(removeHigher);
    return children.length ? [{ ...topic, children }] : [topic];
  };
  return groups.flatMap(group => {
    if (higherOnly.test(group.title)) return [];
    const topics = group.topics.flatMap(removeHigher);
    return topics.length ? [{ ...group, topics }] : [];
  });
}

export function buildBankQuestionStyles(
  subject: string, variants: CourseOverviewVariant[] = [], archive: PastPaper[] = [],
) {
  const name = subject.replace(/^ap-/, "");
  const labScience = /^(?:biology|chemistry|physics|combined-science|double-award-science|single-award-science|science-double-award|science-single-award)(?:$|-)/.test(name);
  const quantitative = /^(?:mathematics|further-mathematics|additional-math|calculus|statistics|economics|accounting|computer-science)(?:$|-|s)/.test(name);
  const dataSubjects = /^(?:statistics|geography|environmental-science|economics|psychology)(?:$|-)/.test(name);
  const assessments = variants.flatMap(v => v.assessments);
  const examText = assessments.map(a => `${a.label} ${a.summary}`).join(" ");
  const requirements = variants.flatMap(v => v.requirements).map(r => r.label + " " + r.text).join(" ");
  const paperFormat = archive.filter(p => p.questionPaper && !p.modified && !p.legacy).flatMap(p => [p.title, p.questionPaperLabel ?? ""]).join(" ");
  const formats: BankFilterOption[] = [];
  const skills: BankFilterOption[] = [];
  const option = (id: string, label: string) => ({ id, label });
  if (/\bmultiple[- ]choice\b/i.test(examText + " " + paperFormat)) formats.push(option("multiple-choice", "Multiple choice"));
  if (/\bshort[- ]answer\b/i.test(examText)) formats.push(option("short-answer", "Short answer"));
  if (/\bstructured (?:questions|and short[- ]answer)\b/i.test(examText)) formats.push(option("structured", "Structured questions"));
  if (/\bfree[- ]response\b/i.test(examText + " " + paperFormat)) formats.push(option("free-response", "Free response"));
  if (/\b(?:extended (?:written )?(?:responses?|writing)|longer written responses?|essays?|open responses?)\b/i.test(examText)) formats.push(option("extended-response", "Extended response"));
  if (labScience || /\bpractical (?:skills|knowledge)\b.{0,55}\b(?:written|exam)|\bpractical (?:test|paper)|alternative to practical/i.test(examText + " " + requirements)) skills.push(option("practical", "Practicals"));
  if (labScience || quantitative || /\bcalculations?\b/i.test(examText)) skills.push(option("calculation", "Calculations"));
  if (labScience || dataSubjects || /\b(?:data interpretation|interpreting data)\b/i.test(examText)) skills.push(option("data-interpretation", "Data interpretation"));
  if (/\b(?:source-based|source analysis|analyse (?:the )?sources|response to sources)\b/i.test(examText)) skills.push(option("source-analysis", "Source analysis"));
  return { formats, skills };
}
