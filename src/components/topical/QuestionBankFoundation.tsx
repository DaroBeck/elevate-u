"use client";
import { findBankPracticeTopic } from "@/lib/checklistPractice";
import { useStudy } from "@/components/study/studyStorage";
import { questionBankDefaultFormat, questionBankDefaultTier } from "@/lib/studySubjectDefaults";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Minus, Plus, Search, SlidersHorizontal } from "lucide-react";
import {
  bankGroupsForTier, bankLeafIds, bankSelectionState, getBankPickerLabels, markBands, toggleBankSelection,
  type BankOutline, type BankFilterOption, type BankTopic, type buildBankQuestionStyles,
} from "@/lib/questionBank";
import {
  bankQuestionEra, bankQuestionStyles, bankQuestionType, bankQuestionTypes, filterBankQuestionRefs, getBankResultTags, indexedMarkBands, type BankQuestionFilter, type BankQuestionRef,
} from "@/lib/questionBankIndex";
import { parseShortcutFilters, type ShortcutFilters } from "@/lib/revisionShortcuts";
import { unpackQuestionRefs, type PackedQuestionRefs } from "@/lib/questionBankWire";
import { QuestionBankResults } from "./QuestionBankResults";
import styles from "./QuestionBankFoundation.module.css";

type Choice = { id: string; label: string };
type Counts = ReadonlyMap<string, number>;
const difficulty: Choice[] = [
  { id: "warm-up", label: "Warm-up" }, { id: "core", label: "Core" },
  { id: "stretch", label: "Stretch" }, { id: "challenge", label: "Challenge" },
];
const line = "border-[color:var(--bank-border)]";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--bank-label)]";
const control = `min-h-10 rounded-xl border ${line} bg-primary-light px-2.5 py-1.5 text-sm text-foreground ${focus}`;
const fieldLabel = `shrink-0 ${styles.fieldLabel}`;
const skillNames: Record<string, string> = {
  calculation: "Calculations", practical: "Practicals", "data-interpretation": "Data and graphs", "source-analysis": "Source analysis",
  proof: "Proof", modelling: "Modelling", comprehension: "Comprehension", translation: "Translation", extended: "Extended writing",
};
// The order styles appear in, when a course has them.
const styleOrder = ["calculation", "practical", "data-interpretation", "source-analysis", "comprehension", "translation", "proof", "modelling", "extended"];

const plural = (n: number, word: string) => `${n.toLocaleString("en-GB")} ${word}${n === 1 ? "" : "s"}`;

/** A sitting's exam year ("June 2024"); undated sets (sample, practice papers) sort after every dated one. */
const sittingYear = (sitting: string) => Number(sitting.match(/\b(\d{4})$/)?.[1] ?? 0);

function Count({ n }: { n?: number }) {
  return n === undefined ? null : <span className={`ml-1.5 ${styles.count}`}>{n.toLocaleString()}</span>;
}

function Segments({ label, items, value, change, counts, hideLabel }: {
  label: string; items: Choice[]; value: string; change: (value: string) => void; counts?: Counts; hideLabel?: boolean;
}) {
  return <div role="group" aria-label={label} className={`flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 ${label === "Level" ? "w-full sm:w-auto" : ""}`}>
    {!hideLabel && <span className={fieldLabel}>{label}</span>}
    <div className={`inline-flex max-w-full flex-wrap overflow-hidden rounded-xl border ${line} bg-primary-light ${label === "Level" ? styles.levelSegments : ""}`}>
      {items.map(item => <button key={item.id} type="button" aria-pressed={item.id === value}
        className={`min-h-10 border-r px-3 py-2 text-sm font-medium last:border-r-0 sm:px-4 hover:bg-[var(--surface)] ${line} ${focus} ${styles.segment}`}
        onClick={() => change(item.id)}>{item.label}<Count n={counts?.get(item.id)} /></button>)}
    </div>
  </div>;
}

function SelectFilter({ label, value, options, onChange }: {
  label: string; value: string; options: readonly Choice[]; onChange: (value: string) => void;
}) {
  return <label className="inline-flex min-w-0 max-w-full items-center gap-2">
    <span className={fieldLabel}>{label}</span>
    <span className="relative min-w-0 max-w-full">
      <select aria-label={label} className={`${control} max-w-full cursor-pointer appearance-none truncate pr-8`}
        value={value} onChange={e => onChange(e.target.value)}>
        {options.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2.5 top-3 size-3.5 text-secondary" />
    </span>
  </label>;
}

function Check({ label, number, state, toggle, withLabel = false, count }: {
  label: string; number?: string; state: boolean | "mixed"; toggle: () => void; withLabel?: boolean; count?: number;
}) {
  return <label className={`flex min-h-9 cursor-pointer items-center gap-2 ${withLabel ? "px-3 py-2.5" : "min-w-12 justify-center px-3"}`}>
    <input type="checkbox" aria-label={number ? `${number} ${label}` : label} checked={state === true}
      ref={el => { if (el) el.indeterminate = state === "mixed"; }}
      onChange={toggle} className={`size-4 shrink-0 cursor-pointer scheme-dark [[data-theme=light]_&]:scheme-light [[data-theme=cozy]_&]:scheme-light ${styles.checkbox} ${focus}`} />
    {withLabel && <span className="flex min-w-0 items-baseline gap-2 text-sm font-medium leading-snug">
      {number && <span className={styles.number}>{number}</span>}
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}<Count n={count} /></span>
    </span>}
  </label>;
}

function Subtopics({ topic, labels, chosen, toggle, counts }: {
  topic: BankTopic; labels: ReturnType<typeof getBankPickerLabels>["topics"]; chosen: ReadonlySet<string>; toggle: (ids: string[]) => void; counts?: Counts;
}) {
  const parent = labels.get(topic.id)?.title ?? topic.title;
  return <div role="group" aria-label={`Subtopics of ${parent}`}
    className={`grid min-w-0 gap-x-4 rounded-2xl border border-dashed ${line} ${styles.detail} px-1.5 py-2 sm:grid-cols-2 sm:px-3`}>
    {topic.children?.map(child => {
      const label = labels.get(child.id);
      return <Check key={child.id} label={label?.title ?? child.title} number={label?.number} count={counts?.get(child.id) ?? (counts ? 0 : undefined)}
        state={chosen.has(child.id)} toggle={() => toggle([child.id])} withLabel />;
    })}
  </div>;
}

function TopicRows({ groupId, topics, labels, activeId, chosen, choose, toggleTopic, counts }: {
  groupId: string; topics: BankTopic[]; labels: ReturnType<typeof getBankPickerLabels>["topics"];
  activeId?: string; chosen: ReadonlySet<string>; choose: (ids: string[]) => void; toggleTopic: (id: string) => void; counts?: Counts;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<{ activeId: string; afterId: string } | null>(null);
  const active = topics.find(topic => topic.id === activeId && topic.children?.length);
  const activeTopicId = active?.id;

  useLayoutEffect(() => {
    const root = wrap.current;
    if (!root || !activeTopicId) return;
    const selectedId = activeTopicId;
    const chips = Array.from(root.querySelectorAll<HTMLElement>(":scope > [data-topic-chip]"));
    function placePanel() {
      if (!root) return;
      // Reconstruct how the chips wrap without counting the open panel. This
      // picks the whole row that contains the toggle, even after a resize.
      const width = root.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(root).columnGap) || 0;
      let used = 0;
      let hasActive = false;
      let afterId = selectedId;
      for (const chip of chips) {
        const chipWidth = chip.getBoundingClientRect().width;
        if (used && used + gap + chipWidth > width + 0.01) {
          if (hasActive) break;
          used = 0;
        }
        used += chipWidth + (used ? gap : 0);
        const id = chip.dataset.topicChip;
        if (id === selectedId) hasActive = true;
        if (hasActive && id) afterId = id;
      }
      setPlacement(previous => previous?.activeId === selectedId && previous?.afterId === afterId
        ? previous : { activeId: selectedId, afterId });
    }
    placePanel();
    const observer = new ResizeObserver(placePanel);
    observer.observe(root);
    chips.forEach(chip => observer.observe(chip));
    return () => observer.disconnect();
  }, [activeTopicId, topics]);

  const afterId = placement?.activeId === activeTopicId ? placement?.afterId : activeTopicId;
  const panelId = (id: string) => `bank-subtopics-${groupId}-${id}`;
  return <div ref={wrap} className="flex min-w-0 flex-wrap gap-2">
    {topics.flatMap(topic => {
      const ids = bankLeafIds(topic);
      const selection = bankSelectionState(ids, chosen);
      const innerOpen = activeTopicId === topic.id;
      const label = labels.get(topic.id);
      const title = label?.title ?? topic.title;
      const chip = <div key={`chip-${topic.id}`} data-topic-chip={topic.id}
        className={`flex min-h-11 min-w-0 max-w-full flex-none rounded-[0.85rem] border ${line} ${styles.topic} ${selection !== false ? styles.selected : ""}`}>
        <Check label={title} number={label?.number} state={selection} toggle={() => choose(ids)} withLabel
          count={counts?.get(topic.id) ?? (counts ? 0 : undefined)} />
        {topic.children?.length ? <button type="button" aria-label={`Subtopics of ${title}`} aria-expanded={innerOpen}
          aria-controls={innerOpen ? panelId(topic.id) : undefined} onClick={() => toggleTopic(topic.id)}
          className={`grid w-10 shrink-0 place-items-center rounded-r-[0.85rem] border-l border-dashed ${line} text-secondary hover:bg-[var(--surface)] ${focus}`}>
          {innerOpen ? <Minus className="size-3.5" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
        </button> : null}
      </div>;
      return active && topic.id === afterId ? [
        chip,
        <div key={`detail-${active.id}`} id={panelId(active.id)} className="min-w-0 flex-none basis-full">
          <Subtopics topic={active} labels={labels} chosen={chosen} toggle={choose} counts={counts} />
        </div>,
      ] : [chip];
    })}
  </div>;
}

function FilterChips({ label, items, selected, change, counts }: {
  label: string; items: readonly Choice[]; selected: string[]; change: (id: string) => void; counts?: Counts;
}) {
  return <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
    <span className={fieldLabel}>{label}</span>
    <div className="flex min-w-0 flex-wrap gap-1.5">
      {items.map(item => <button key={item.id} type="button" aria-pressed={selected.includes(item.id)}
        onClick={() => change(item.id)} className={`${control} hover:border-[color:var(--bank-label)] ${styles.pressed}`}>
        {item.label}<Count n={counts?.get(item.id)} />
      </button>)}
    </div>
  </div>;
}

function SkillRule({ label, value, change, count }: { label: string; value?: "only" | "exclude"; change: (v?: "only" | "exclude") => void; count?: number }) {
  return <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
    <span className={`shrink-0 text-sm font-semibold ${value ? styles.action : ""}`}>{label}</span>
    <div className={`inline-flex overflow-hidden rounded-xl border ${line} bg-primary-light`}>
      {([["only", "Only these"], ["exclude", "Leave out"]] as const).map(([id, text]) =>
        <button key={id} type="button" aria-pressed={value === id} onClick={() => change(value === id ? undefined : id)}
          className={`min-h-10 border-r px-3 py-2 text-sm font-medium last:border-r-0 hover:bg-[var(--surface)] ${line} ${focus} ${styles.segment}`}>
          <span aria-hidden="true" className="mr-1.5">{value === id ? "☑" : "☐"}</span>{text}{id === "only" && <Count n={count} />}</button>)}
    </div>
  </div>;
}

type Props = {
  outlines: BankOutline[]; level: string; hasAs: boolean; alternateOutlines: BankOutline[];
  papers: BankFilterOption[]; sittings: BankFilterOption[]; tiers: BankFilterOption[];
  subjectPath: string;
  questionRefs?: PackedQuestionRefs;
  questionStyles: ReturnType<typeof buildBankQuestionStyles>;
  /** Legacy eras of this course's past-paper archive, newest first. */
  legacyEras?: { id: string; label: string }[];
};

// Topic ids above each specification code, for counting questions per chip.
function topicIndex(outline: BankOutline | undefined) {
  const above = new Map<string, string[]>();
  const years = new Map<string, string>();
  for (const group of outline?.groups ?? []) {
    const visit = (topic: BankTopic, chain: string[], inherited?: string) => {
      const ids = [...chain, topic.id];
      const year = topic.year ?? inherited;
      if (topic.displayNumber) {
        // A code can sit in several groups (MEI Further Maths components share topics): count it in each.
        above.set(topic.displayNumber, [...(above.get(topic.displayNumber) ?? []), ...ids]);
        if (year) years.set(topic.displayNumber, year);
      }
      topic.children?.forEach(child => visit(child, ids, year));
    };
    group.topics.forEach(topic => visit(topic, [group.id]));
  }
  return { above, years };
}

function countBy(rows: BankQuestionRef[], key: (q: BankQuestionRef) => readonly string[] | string | undefined) {
  const out = new Map<string, number>();
  for (const q of rows) {
    const k = key(q);
    for (const id of new Set(typeof k === "string" ? [k] : k ?? [])) out.set(id, (out.get(id) ?? 0) + 1);
  }
  return out;
}

function paperTopicsFor(outline: BankOutline | undefined, labels = getBankPickerLabels(outline?.groups ?? [])) {
  return (outline?.groups ?? []).flatMap(group => group.topics.map(topic => {
    const leaves: BankTopic[] = [];
    const walk = (t: BankTopic) => t.children?.length ? t.children.forEach(walk) : leaves.push(t);
    walk(topic);
    const codes = leaves.flatMap(t => t.displayNumber ? [t.displayNumber] : []);
    return {
      key: topic.id, number: labels.topics.get(topic.id)?.number ?? "", title: labels.topics.get(topic.id)?.title ?? topic.title,
      module: group.id, moduleTitle: labels.sections.get(group.id)?.title ?? group.title,
      codes, ids: leaves.map(t => t.id),
    };
  })).filter(t => t.codes.length);
}


export function QuestionBankFoundation({ outlines, alternateOutlines, level, hasAs, papers, sittings, tiers, subjectPath, questionRefs: packedRefs, questionStyles, legacyEras = [] }: Props) {
  const questionRefs=useMemo(()=>packedRefs?unpackQuestionRefs(packedRefs):[],[packedRefs]);
  const aLevel = level === "a-level";
  const [examLevel, setExamLevel] = useState("all");
  const [schoolYear, setSchoolYear] = useState("all");
  const [spec, setSpec] = useState("");
  const [chosen, setChosen] = useState<Set<string>>(() => new Set());
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [expandedTopics, setExpandedTopics] = useState<Record<string, string | undefined>>({});
  const [difficultyChoice, setDifficulty] = useState<string[]>([]);
  const [bands, setBands] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [paper, setPaper] = useState("all");
  const [sitting, setSitting] = useState("all");
  const [tier, setTier] = useState("all");
  const [specEra, setSpecEra] = useState("current");
  const [formats, setFormats] = useState<string[]>([]);
  const [skillRules, setSkillRules] = useState<Record<string, "only" | "exclude">>({});
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("parts");
  const [hideRepeats, setHideRepeats] = useState(true);
  const [sort, setSort] = useState("newest");
  const [hidden, setHidden] = useState(false);
  const [panelOut, setPanelOut] = useState<number>();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    // Shown once the panel has scrolled up past the site header, just under it.
    const observer = new IntersectionObserver(([entry]) => {
      const below = Math.max(0, document.querySelector("body > header, header")?.getBoundingClientRect().bottom ?? 0);
      setPanelOut(!entry.isIntersecting && entry.boundingClientRect.top < 0 ? below : undefined);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const displayOutlines = examLevel === "as-level" && aLevel ? alternateOutlines : outlines;
  const outline = displayOutlines.find(item => item.id === spec) ?? displayOutlines[0];
  // Open the exact course option and topic from the checklist or Student Hub.
  useEffect(() => {
    const params=new URLSearchParams(window.location.search);
    const requested=params.get("examLevel");
    const examLevel=aLevel && (requested==="a-level" || (requested==="as-level" && hasAs)) ? requested : "all";
    const match=findBankPracticeTopic(examLevel==="as-level"?alternateOutlines:outlines,params);
    if (!match) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the URL after hydration
    setExamLevel(examLevel); setSpec(match.outline.id); setChosen(new Set(bankLeafIds(match.topic))); setOpenGroups([match.group.id]);
  }, [outlines,alternateOutlines,aLevel,hasAs]);
  const indexed = questionRefs.length > 0;
  const pictured = useMemo(() => questionRefs.some(q => q.images), [questionRefs]);
  const knownFormats = useMemo(() => {
    const labelsForFormat: Record<string,string> = {
      "multiple-choice":"Multiple choice", "short-answer":"Short answer", structured:"Structured question", "extended-response":"Extended response",
    };
    return indexed ? [...new Set(questionRefs.map(q=>q.format))].map(id=>({id,label:labelsForFormat[id] ?? id})) : questionStyles.formats;
  }, [indexed, questionRefs, questionStyles.formats]);
  const knownSkills = useMemo(() => indexed ? [...new Set(questionRefs.flatMap(bankQuestionStyles))]
    .sort((a, b) => (styleOrder.indexOf(a) + 1 || 99) - (styleOrder.indexOf(b) + 1 || 99))
    .map(id=>({id,label:skillNames[id] ?? id})) : questionStyles.skills, [indexed, questionRefs, questionStyles.skills]);
  const indexedAtLevel = useMemo(() => questionRefs.filter(q => bankQuestionEra(q) === specEra && (examLevel === "all" || q.qualLevel === examLevel)), [questionRefs, specEra, examLevel]);
  const paperOptions = useMemo(() => indexed ? [...new Map(indexedAtLevel.filter(q => tier === "all" || q.tier === tier).map(q => [q.paperId, {
    id:q.paperId, label:[q.paperLabel ?? q.paperCode, q.paperTitle].filter(Boolean).join(" · "),
  }])).values()].sort((a,b) => a.label.localeCompare(b.label)) : papers.filter(p => (examLevel === "all" || !p.level || p.level === examLevel) &&
    (tier === "all" || !p.tiers || p.tiers.includes(tier))), [indexed, indexedAtLevel, tier, papers, examLevel]);
  const availableSittings = useMemo(() => indexed ? [...new Set(indexedAtLevel.map(q=>q.sitting))]
    .sort((a,b)=>sittingYear(b)-sittingYear(a) || a.localeCompare(b, "en", { numeric: true }))
    .map(id=>({id,label:id})) : sittings, [indexed, indexedAtLevel, sittings]);
  const { above, years } = useMemo(() => topicIndex(outline), [outline]);
  const yearOf = useCallback((q: BankQuestionRef) => q.qualLevel === "as-level" ? "12" : q.codes.map(c => years.get(c)).find(Boolean), [years]);
  const hasYears = pictured && aLevel && years.size > 0;
  const hasTwins = useMemo(() => questionRefs.some(q => q.twin), [questionRefs]);

  const filters = useMemo<BankQuestionFilter>(() => ({
    topicIds: chosen, tier, paper, sitting, era: specEra, formats, skills: [], skillMode: "include", skillRules, bands, search, sort,
    difficulties: difficultyChoice, examLevel, questionTypes: types, schoolYear, yearOf, hideRepeats,
  }), [chosen, tier, paper, sitting, specEra, formats, skillRules, bands, search, sort, difficultyChoice, examLevel, types, schoolYear, yearOf, hideRepeats]);
  const matches = useMemo(() => indexed ? filterBankQuestionRefs(questionRefs, outline, filters) : [], [indexed, questionRefs, outline, filters]);
  // Counts need the identical set of rows, but not a sorted copy. Reuse the
  // already-computed result whenever an override wouldn't change its membership.
  const runCount = useCallback((change: Partial<BankQuestionFilter>) => filterBankQuestionRefs(questionRefs, outline, { ...filters, ...change }, { sort: false }),
    [questionRefs, outline, filters]);
  const topicCounts = useMemo(() => pictured ? countBy(chosen.size ? runCount({ ignoreTopics: true }) : matches, q => q.codes.flatMap(c => above.get(c) ?? [])) : undefined,
    [pictured, chosen, matches, runCount, above]);
  const yearCounts = useMemo(() => {
    if (!hasYears) return undefined;
    const rows = schoolYear === "all" ? matches : runCount({ schoolYear: "all" });
    return new Map([["all", rows.length], ...countBy(rows, yearOf)]);
  }, [hasYears, schoolYear, matches, runCount, yearOf]);
  const levelCounts = useMemo(() => {
    if (!pictured || !aLevel || !hasAs) return undefined;
    const rows = examLevel === "all" ? matches : runCount({ examLevel: "all" });
    return new Map([["all", rows.length], ...countBy(rows, q => q.qualLevel)]);
  }, [pictured, aLevel, hasAs, examLevel, matches, runCount]);
  const difficultyCounts = useMemo(() => pictured ? countBy(difficultyChoice.length ? runCount({ difficulties: [] }) : matches, q => q.difficulty) : undefined,
    [pictured, difficultyChoice, matches, runCount]);
  // Each specification's count: its questions, with every other filter that applies to it kept.
  const eraCounts = useMemo(() => pictured && legacyEras.length ? new Map(["current", ...legacyEras.map(era => era.id)]
    .map(era => [era, era === specEra ? matches.length : runCount({ era, paper: "all", sitting: "all" }).length] as const)) : undefined,
    [pictured, legacyEras, specEra, matches, runCount]);
  const typeCounts = useMemo(() => pictured ? countBy(types.length ? runCount({ questionTypes: [] }) : matches, bankQuestionType) : undefined,
    [pictured, types, matches, runCount]);
  const skillCounts = useMemo(() => pictured ? countBy(Object.keys(skillRules).length ? runCount({ skillRules: {} }) : matches, bankQuestionStyles) : undefined,
    [pictured, skillRules, matches, runCount]);
  // Questions printed on both tiers' papers that are listed once (with both tiers shown).
  const repeatCount = useMemo(() => tier === "all" && hideRepeats && hasTwins ? runCount({ hideRepeats: false }).length - matches.length : 0,
    [tier, hideRepeats, hasTwins, matches, runCount]);
  const first = questionRefs[0];
  const subjectTitle = [first?.boardName, first?.qualLevel === "as-level" ? "AS Level" : first?.qualLevel ? "A Level" : undefined, first?.subjectName]
    .filter(Boolean).join(" ") || "Practice paper";
  const skillRule = (skill: Choice) => <SkillRule key={skill.id} label={skill.label} value={skillRules[skill.id]}
    count={skillCounts && (skillCounts.get(skill.id) ?? 0)}
    change={value => setSkillRules(previous => {
      const next = { ...previous };
      if (value) next[skill.id] = value; else delete next[skill.id];
      return next;
    })} />;

  const showLevel = aLevel || level === "as-level";
  const availableTierIds = useMemo(() => new Set(questionRefs.flatMap(q => q.tier ? [q.tier] : [])), [questionRefs]);
  const activeTiers = useMemo(() => indexed ? tiers.filter(t => availableTierIds.has(t.id)) : tiers, [indexed, availableTierIds, tiers]);
  const extraTiers = useMemo(() => indexed ? [...availableTierIds]
    .filter(t => !activeTiers.some(x => x.id === t)).map(id => ({id,label:id[0].toUpperCase()+id.slice(1)})) : [], [indexed, availableTierIds, activeTiers]);
  const showTier = !showLevel && (activeTiers.length + extraTiers.length > 0);
  const savedDefaults = useStudy().subjects.find(s => s.path === subjectPath)?.defaults;
  const savedTier = savedDefaults?.tier, savedFormat = savedDefaults?.format;
  const preferenceOutlineIds = outlines.map(option => option.id).join("|");
  const preferenceTierIds = showTier ? [...activeTiers, ...extraTiers].map(option => option.id).sort().join("|") : "";
  useEffect(() => {
    if (!preferenceTierIds) return;
    const params = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional one-time browser default, not a filter lock
    setTier(questionBankDefaultTier(params, preferenceTierIds.split("|"), savedTier));
  }, [preferenceTierIds, savedTier, subjectPath]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const format = questionBankDefaultFormat(params, preferenceOutlineIds.split("|"), savedFormat);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore a course default once, without restricting the selector
    if (format) setSpec(format);
  }, [preferenceOutlineIds, savedFormat, subjectPath]);
  function updateCourseFilter(key: "tier" | "format", value: string) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
    if (key === "format") url.searchParams.delete("specCode");
    for (const name of ["item", "topicId", "topic", "spec", "group"]) url.searchParams.delete(name);
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }
  useEffect(() => {
    const saved = parseShortcutFilters(new URLSearchParams(window.location.search).get("shortcutFilters"));
    if (!saved) return;
    const options = saved.examLevel === "as-level" && aLevel ? alternateOutlines : outlines;
    if (!options.some(option=>option.id===saved.spec)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore only an explicitly pinned filter profile
    setExamLevel(saved.examLevel); setSchoolYear(saved.schoolYear); setSpec(saved.spec);
    setChosen(new Set(saved.topics)); setDifficulty(saved.difficulties); setBands(saved.bands); setTypes(saved.types);
    setPaper(saved.paper); setSitting(saved.sitting); setTier(saved.tier); setSpecEra(saved.era);
    setFormats(saved.formats); setSkillRules(saved.skillRules); setSearch(saved.search); setSort(saved.sort);
    setShow(saved.show); setHideRepeats(saved.hideRepeats);
  }, [outlines, alternateOutlines, aLevel, savedTier, savedFormat]);
  const shortcutFilters: ShortcutFilters = {topics:[...chosen].sort(),examLevel,schoolYear,spec:outline?.id??"",tier,paper,sitting,era:specEra,difficulties:difficultyChoice,bands,types,formats,skillRules,search,sort,show,hideRepeats};
  const unfilteredGroups = useMemo(() => outline?.groups ?? [], [outline]);
  const labels = useMemo(() => getBankPickerLabels(unfilteredGroups), [unfilteredGroups]);
  const resultTags = useMemo(() => getBankResultTags(outline, labels), [outline, labels]);
  // The spec's topics (2.1 Cell structure…) with their leaf codes, for making papers.
  const paperTopics = useMemo(() => paperTopicsFor(outline, labels), [outline, labels]);
  const asLevelPaperTopics = useMemo(() => aLevel && examLevel === "all"
    ? paperTopicsFor(alternateOutlines.find(option => option.id === spec) ?? alternateOutlines[0])
    : undefined, [aLevel, alternateOutlines, examLevel, spec]);
  // The filters in words, for naming a paper made from these questions.
  const filterInfo = (() => {
    const topics: { number: string; title: string }[] = [];
    for (const t of paperTopics) {
      if (t.ids.every(id => chosen.has(id))) topics.push({ number: t.number, title: t.title });
      else for (const id of t.ids) if (chosen.has(id)) {
        const label = labels.topics.get(id);
        topics.push({ number: label?.number ?? t.number, title: label?.title ?? t.title });
      }
    }
    const named = (items: readonly { id: string; label: string }[], ids: string[]) => items.filter(i => ids.includes(i.id)).map(i => i.label);
    const list = (words: string[]) => words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0] ?? "";
    const typeWords = named(bankQuestionTypes, types).map(t => t.replace(/ marks$/, " mark").replace("Multiple choice", "multiple choice"));
    const others = [
      typeWords.length > 0 && `Only ${list(typeWords)} questions`,
      examLevel !== "all" && (examLevel === "as-level" ? "AS level" : "A level"),
      schoolYear !== "all" && `Year ${schoolYear}`,
      paper !== "all" && `${paperOptions.find(p => p.id === paper)?.label} only`,
      sitting !== "all" && `${sitting} papers only`,
      difficultyChoice.length > 0 && `${list(named(difficulty, difficultyChoice))} difficulty`,
      ...Object.entries(skillRules).map(([id, rule]) => `${rule === "only" ? "Only" : "No"} ${(skillNames[id] ?? id).toLowerCase()}`),
      search.trim() && `Matching “${search.trim()}”`,
    ].filter((x): x is string => Boolean(x));
    return { topics, others, asLevelTopics: asLevelPaperTopics, scope: {
      subjectPath, tier, era: specEra, examLevel: level === "as-level" ? "as-level" : examLevel, paperId: paper, sitting,
      qualificationFormat: ["linear", "modular", "9-1", "a-star-g"].includes(outline?.id ?? "") ? outline?.id : undefined,
      schoolYear, yearOf,
    } };
  })();
  const groups = bankGroupsForTier(unfilteredGroups, tier).filter(g => g.topics.length)
    .filter(g => schoolYear === "all" || !hasYears || g.topics.some(t => !t.year || t.year === schoolYear));
  const toggle = (items: string[], id: string) => items.includes(id) ? items.filter(item => item !== id) : [...items, id];
  const choose = (ids: string[]) => setChosen(previous => toggleBankSelection(ids, previous));
  const clearTopics = () => { setChosen(new Set()); setOpenGroups([]); setExpandedTopics({}); };
  const moreActive = pictured ? 0 : types.length + bands.length + formats.length;
  function reset() {
    setExamLevel("all"); setSchoolYear("all"); setSpec(""); clearTopics(); setDifficulty([]); setTypes([]);
    setBands([]); setPaper("all"); setSitting("all"); setTier("all"); setSpecEra("current");
    setFormats([]); setSkillRules({}); setSearch(""); setShow("parts"); setSort("newest"); setHideRepeats(true);
  }
  const scrollToPanel = () => { setHidden(false); panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return <div data-qbank-foundation className="mt-5">
    {pictured && panelOut !== undefined && <div data-qbank-chrome style={{ top: panelOut }} className={`fixed inset-x-0 z-30 border-b ${line} bg-primary/95 backdrop-blur`}>
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 text-sm">
        <span className="min-w-0 truncate font-semibold">{subjectTitle}</span>
        <span className="text-secondary">· {matches.length.toLocaleString()} {matches.length === 1 ? "question" : "questions"}</span>
        <button type="button" onClick={scrollToPanel} className={`ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg border ${line} px-3 font-medium hover:bg-[var(--surface)] ${focus}`}>
          <SlidersHorizontal className="size-4" aria-hidden="true" /> Filters</button>
      </div>
    </div>}
    <section data-qbank-chrome ref={panel} aria-label="Question Bank filters" className={`scroll-mt-20 rounded-xl border ${line} ${styles.panel} p-3 sm:p-5`}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-expanded={!hidden} aria-controls="bank-filter-body" onClick={() => setHidden(!hidden)}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border ${line} bg-primary-light px-3 text-sm font-medium hover:bg-[var(--surface)] ${focus}`}>
          <SlidersHorizontal className="size-4" aria-hidden="true" /> {hidden ? "Show filters" : "Hide filters"}</button>
        <label className="relative min-w-0 flex-1 basis-60">
          <span className="sr-only">Search questions</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-secondary" />
          <input type="search" value={search} onChange={e => setSearch(e.target.value)}
            placeholder={pictured ? 'osmosis, "active transport"' : indexed ? "Topic, paper or question number" : "Question keywords"}
            className={`${control} min-h-11 w-full pl-9`} />
        </label>
        <button type="button" onClick={reset} className={`rounded px-1 py-1 text-xs font-medium ${styles.action} hover:underline ${focus}`}>Reset</button>
      </div>
      <div id="bank-filter-body" hidden={hidden} className="mt-4">
      {(showLevel || showTier || displayOutlines.length > 1 || hasYears) && <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        {hasYears && <Segments label="School year" items={[
          {id:"all",label:"Both years"},{id:"12",label:"Year 12"},{id:"13",label:"Year 13"},
        ]} value={schoolYear} counts={yearCounts} change={id => { setSchoolYear(id); clearTopics(); }} />}
        {aLevel && hasAs ? <Segments label="Level" counts={levelCounts} items={[
          {id:"all",label:"A Level and AS"},{id:"a-level",label:"A Level"},{id:"as-level",label:"AS"},
        ]} value={examLevel} change={id => {
          if (id !== examLevel) { setExamLevel(id); setSpec(""); setPaper("all"); clearTopics(); }
        }} /> : showLevel && <div role="group" aria-label="Level" className="flex items-center gap-2.5">
          <span className={fieldLabel}>Level</span>
          <span className={`inline-flex min-h-10 items-center rounded-xl border ${line} bg-primary-light px-3 text-sm`}>
            {aLevel ? "A Level" : "AS Level (Year 12)"}
          </span>
        </div>}
        {showTier && <Segments label="Tier" items={[{id:"all",label:"Both tiers"}, ...activeTiers, ...extraTiers]} value={tier}
          change={id => { if (id !== tier) { setTier(id); updateCourseFilter("tier", id); setPaper("all"); clearTopics(); } }} />}
        {showTier && hasTwins && tier === "all" && <p className="min-w-0 text-sm text-secondary">
          {hideRepeats ? <>{plural(repeatCount, "question")} {repeatCount === 1 ? "is" : "are"} on both the Foundation and the Higher paper, so each shows once.{" "}
            <button type="button" onClick={() => setHideRepeats(false)} className={`rounded font-semibold ${styles.action} hover:underline ${focus}`}>Show both copies</button></>
            : <>Questions on both papers show twice.{" "}
            <button type="button" onClick={() => setHideRepeats(true)} className={`rounded font-semibold ${styles.action} hover:underline ${focus}`}>Show each once</button></>}
        </p>}
        {displayOutlines.length > 1 && <SelectFilter label="Course specification" value={outline?.id ?? ""}
          options={displayOutlines.map(o => ({id:o.id,label:o.label}))} onChange={id => { setSpec(id); updateCourseFilter("format", id === "linear" || id === "modular" ? id : ""); clearTopics(); }} />}
      </div>}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className={fieldLabel}>Topics</h3>
          {chosen.size > 0 && <button type="button" onClick={() => setChosen(new Set())} className={`rounded px-1 text-xs font-medium ${styles.action} hover:underline ${focus}`}>Clear topic selection</button>}
        </div>
        {!groups.length && <p className="text-sm text-secondary">No topic outline is available for this selection.</p>}
        {groups.map(group => {
          const expanded = openGroups.includes(group.id);
          const shownGroup = labels.sections.get(group.id);
          const groupTitle = shownGroup?.title ?? group.title;
          const groupNumber = shownGroup?.number;
          const leafOnly = group.topics.length === 1 && !group.topics[0].children?.length &&
            Boolean(groupNumber && labels.topics.get(group.topics[0].id)?.number === groupNumber);
          const groupIds = group.topics.flatMap(bankLeafIds);
          const groupState = bankSelectionState(groupIds, chosen);
          const groupPanel = `bank-group-${group.id}`;
          const groupCount = topicCounts && (topicCounts.get(group.id) ?? 0);
          return <div key={group.id} className="space-y-2.5">
            <div className={`flex min-h-[3.35rem] min-w-0 rounded-2xl border ${line} ${styles.module} ${groupState !== false ? styles.selected : ""}`}>
              {leafOnly ? <Check label={groupTitle} number={groupNumber} state={groupState} toggle={() => choose(groupIds)} withLabel count={groupCount} /> : <>
                <div className={`flex shrink-0 border-r border-dashed ${line}`}>
                  <Check label={`All of ${groupTitle}`} state={groupState} toggle={() => choose(groupIds)} />
                </div>
                <button type="button" aria-expanded={expanded} aria-controls={groupPanel}
                  onClick={() => setOpenGroups(previous => toggle(previous, group.id))}
                  className={`flex min-h-[3.25rem] min-w-0 flex-1 items-center gap-3 rounded-r-2xl px-3 py-2 text-left hover:bg-[var(--surface)] sm:px-4 ${focus}`}>
                  <span className={`flex min-w-0 flex-1 items-baseline gap-2 leading-snug ${styles.moduleTitle}`}>
                    {groupNumber && <span className={styles.number}>{groupNumber}</span>}
                    <span className="min-w-0 [overflow-wrap:anywhere]">{groupTitle}</span>
                  </span>
                  {groupCount !== undefined && <span className={`shrink-0 ${styles.count}`}>{groupCount.toLocaleString()} {groupCount === 1 ? "question" : "questions"}</span>}
                  <span className="hidden shrink-0 text-sm text-secondary sm:inline">{group.topics.length} {group.topics.length === 1 ? "topic" : "topics"}</span>
                  {expanded ? <Minus className="size-4 shrink-0 text-secondary" aria-hidden="true" />
                    : <Plus className="size-4 shrink-0 text-secondary" aria-hidden="true" />}
                </button>
              </>}
            </div>
            {!leafOnly && <div id={groupPanel} hidden={!expanded} className="space-y-2">
              {expanded && <TopicRows groupId={group.id} topics={group.topics} labels={labels.topics} counts={topicCounts}
                activeId={expandedTopics[group.id]} chosen={chosen} choose={choose} toggleTopic={id =>
                  setExpandedTopics(previous => ({ ...previous, [group.id]: previous[group.id] === id ? undefined : id }))} />}
            </div>}
          </div>;
        })}
      </div>
      <div className={`mt-5 space-y-3.5 border-t-2 border-dashed ${line} pt-4`}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <SelectFilter label="Paper" value={paper} options={[{id:"all",label:"All papers"},...paperOptions]} onChange={setPaper} />
          <SelectFilter label="Year" value={sitting} options={[{id:"all",label:"All years"},...availableSittings]} onChange={setSitting} />
          <SelectFilter label="Sort" value={sort} options={[{id:"newest",label:"Newest first"},{id:"oldest",label:"Oldest first"},{id:"marks-low",label:"Fewest marks first"},{id:"marks-high",label:"Most marks first"}]} onChange={setSort} />
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Segments label="Specification" items={[{id:"current",label:"Current specification"},...legacyEras]} value={specEra} counts={eraCounts}
            change={era => { setSpecEra(era); setPaper("all"); setSitting("all"); }} />
          <div role="group" aria-label="Difficulty" className="flex flex-wrap items-center gap-2">
            <span className={fieldLabel} title={indexed ? "Estimated from marks, question type and skills" : undefined}>Difficulty</span>
            <div className="flex flex-wrap gap-1.5">
              {difficulty.map((item, index) => {
                const isOn = difficultyChoice.includes(item.id);
                return <button key={item.id} type="button" aria-pressed={isOn}
                  onClick={() => setDifficulty(previous => toggle(previous, item.id))}
                  className={`${control} inline-flex items-center gap-1.5 font-medium hover:border-[color:var(--bank-label)] ${styles.pressed}`}>
                  <span className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
                    {[5,8,11,14].map((height, bar) => <span key={height} style={{height}} className={`w-0.5 rounded-sm ${bar <= index ? styles.difficultyBar : "bg-current opacity-20"}`} />)}
                  </span>
                  {item.label}<Count n={difficultyCounts && (difficultyCounts.get(item.id) ?? 0)} />
                </button>;
              })}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          {pictured ? <FilterChips label="Question type" items={bankQuestionTypes.filter(t => typeCounts?.get(t.id) || types.includes(t.id))}
            selected={types} counts={typeCounts} change={id => setTypes(previous => toggle(previous, id))} />
            : <FilterChips label="Marks" items={indexed ? indexedMarkBands : markBands} selected={bands} change={id => setBands(previous => toggle(previous, id))} />}
          <Segments label="Show" items={[{id:"parts",label:"Each part"},{id:"whole",label:"Whole questions"}]} value={show} change={setShow} />
        </div>
        {knownSkills.length > 0 && <div role="group" aria-label="Question style" className="flex flex-wrap items-start gap-x-3 gap-y-2">
          <span className={`${fieldLabel} pt-2.5`}>Question style</span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-2.5">{knownSkills.map(skillRule)}</div>
        </div>}
        {showTier && hasTwins && <label className="flex w-fit cursor-pointer flex-wrap items-center gap-2 text-sm">
          <span className={fieldLabel}>Repeats</span>
          <input type="checkbox" checked={hideRepeats} disabled={tier !== "all"} onChange={e => setHideRepeats(e.target.checked)}
            className={`size-4 cursor-pointer scheme-dark [[data-theme=light]_&]:scheme-light [[data-theme=cozy]_&]:scheme-light ${styles.checkbox} ${focus}`} />
          <span className={tier !== "all" ? "text-secondary" : ""}>{tier === "all"
            ? <>Hide the {repeatCount.toLocaleString("en-GB")} that are on both the Foundation and Higher papers</>
            : "Questions on both papers only repeat when both tiers are shown"}</span>
        </label>}
        {!pictured && <details className="group">
          <summary className={`inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded px-1 text-sm font-semibold ${styles.action} ${focus}`}>
            More filters {moreActive > 0 && <span className="rounded-full bg-accent/20 px-1.5 text-xs">{moreActive}</span>}
            <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="space-y-3.5 pb-1 pt-3">
            {!pictured && knownFormats.length > 0 && <FilterChips label="Question format" items={knownFormats}
              selected={formats} change={id => setFormats(previous => toggle(previous, id))} />}
          </div>
        </details>}
      </div>
      </div>
    </section>
    {indexed ? <QuestionBankResults key={subjectPath} matches={matches} rows={questionRefs} whole={show === "whole"} subjectPath={subjectPath}
      tags={resultTags} picked={chosen} selectTag={tag => setChosen(new Set(tag.ids))} subject={subjectTitle} shortcutFilters={shortcutFilters} filterInfo={filterInfo} paperTopics={paperTopics} />
      : <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg px-1 py-1 text-sm text-secondary">
      <p>No questions with verified mark schemes yet.</p>
      <Link href={`${subjectPath}/past-papers`} className="rounded font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">View whole past papers →</Link>
    </div>}
  </div>;
}
