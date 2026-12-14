"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, Minus, Plus } from "lucide-react";
import {
  bankGroupsForTier, bankLeafIds, bankSelectionState, getBankPickerLabels, markBands, toggleBankSelection,
  type BankOutline, type BankFilterOption, type BankTopic, type buildBankQuestionStyles,
} from "@/lib/questionBank";
import {
  filterBankQuestionRefs, groupBankQuestionRefs, indexedMarkBands, questionPdfPage, type BankQuestionRef,
} from "@/lib/questionBankIndex";
import styles from "./QuestionBankFoundation.module.css";

type Choice = { id: string; label: string };
const difficulty: Choice[] = [
  { id: "warm-up", label: "Warm-up" }, { id: "core", label: "Core" },
  { id: "stretch", label: "Stretch" }, { id: "challenge", label: "Challenge" },
];
const line = "border-[color:var(--bank-border)]";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--bank-label)]";
const control = `min-h-10 rounded-xl border ${line} bg-primary-light px-2.5 py-1.5 text-sm text-foreground ${focus}`;
const fieldLabel = `shrink-0 ${styles.fieldLabel}`;

function Segments({ label, items, value, change }: {
  label: string; items: Choice[]; value: string; change: (value: string) => void;
}) {
  return <div role="group" aria-label={label} className={`flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 ${label === "Level" ? "w-full sm:w-auto" : ""}`}>
    <span className={fieldLabel}>{label}</span>
    <div className={`inline-flex max-w-full flex-wrap overflow-hidden rounded-xl border ${line} bg-primary-light ${label === "Level" ? styles.levelSegments : ""}`}>
      {items.map(item => <button key={item.id} type="button" aria-pressed={item.id === value}
        className={`min-h-10 border-r px-3 py-2 text-sm font-medium last:border-r-0 sm:px-4 hover:bg-[var(--surface)] ${line} ${focus} ${styles.pressed}`}
        onClick={() => change(item.id)}>{item.label}</button>)}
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

function Check({ label, number, state, toggle, withLabel = false }: {
  label: string; number?: string; state: boolean | "mixed"; toggle: () => void; withLabel?: boolean;
}) {
  return <label className={`flex min-h-9 cursor-pointer items-center gap-2 ${withLabel ? "px-3 py-2.5" : "min-w-12 justify-center px-3"}`}>
    <input type="checkbox" aria-label={number ? `${number} ${label}` : label} checked={state === true}
      ref={el => { if (el) el.indeterminate = state === "mixed"; }}
      onChange={toggle} className={`size-4 shrink-0 cursor-pointer scheme-dark [[data-theme=light]_&]:scheme-light ${styles.checkbox} ${focus}`} />
    {withLabel && <span className="flex min-w-0 items-baseline gap-2 text-sm font-medium leading-snug">
      {number && <span className={styles.number}>{number}</span>}
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </span>}
  </label>;
}

function Subtopics({ topic, labels, chosen, toggle }: {
  topic: BankTopic; labels: ReturnType<typeof getBankPickerLabels>["topics"]; chosen: ReadonlySet<string>; toggle: (ids: string[]) => void;
}) {
  const parent = labels.get(topic.id)?.title ?? topic.title;
  return <div role="group" aria-label={`Subtopics of ${parent}`}
    className={`grid min-w-0 gap-x-4 rounded-2xl border border-dashed ${line} ${styles.detail} px-1.5 py-2 sm:grid-cols-2 sm:px-3`}>
    {topic.children?.map(child => {
      const label = labels.get(child.id);
      return <Check key={child.id} label={label?.title ?? child.title} number={label?.number}
        state={chosen.has(child.id)} toggle={() => toggle([child.id])} withLabel />;
    })}
  </div>;
}

function TopicRows({ groupId, topics, labels, activeId, chosen, choose, toggleTopic }: {
  groupId: string; topics: BankTopic[]; labels: ReturnType<typeof getBankPickerLabels>["topics"];
  activeId?: string; chosen: ReadonlySet<string>; choose: (ids: string[]) => void; toggleTopic: (id: string) => void;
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
        <Check label={title} number={label?.number} state={selection} toggle={() => choose(ids)} withLabel />
        {topic.children?.length ? <button type="button" aria-label={`Subtopics of ${title}`} aria-expanded={innerOpen}
          aria-controls={innerOpen ? panelId(topic.id) : undefined} onClick={() => toggleTopic(topic.id)}
          className={`grid w-10 shrink-0 place-items-center rounded-r-[0.85rem] border-l border-dashed ${line} text-secondary hover:bg-[var(--surface)] ${focus}`}>
          {innerOpen ? <Minus className="size-3.5" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
        </button> : null}
      </div>;
      return active && topic.id === afterId ? [
        chip,
        <div key={`detail-${active.id}`} id={panelId(active.id)} className="min-w-0 flex-none basis-full">
          <Subtopics topic={active} labels={labels} chosen={chosen} toggle={choose} />
        </div>,
      ] : [chip];
    })}
  </div>;
}

function FilterChips({ label, items, selected, change }: {
  label: string; items: readonly Choice[]; selected: string[]; change: (id: string) => void;
}) {
  return <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
    <span className={fieldLabel}>{label}</span>
    <div className="flex min-w-0 flex-wrap gap-1.5">
      {items.map(item => <button key={item.id} type="button" aria-pressed={selected.includes(item.id)}
        onClick={() => change(item.id)} className={`${control} hover:border-[color:var(--bank-label)] ${styles.pressed}`}>
        {item.label}
      </button>)}
    </div>
  </div>;
}

function PublishedQuestionRefs({ matches, total, whole, subjectPath }: {
  matches: BankQuestionRef[]; total: number; whole: boolean; subjectPath: string;
}) {
  const cards = groupBankQuestionRefs(matches, whole);
  const sourceButton = "inline-flex min-h-10 items-center rounded-lg border border-white/20 px-3 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent";
  return <section aria-label="Past paper question results" className="mt-4 space-y-3">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-lg font-semibold">Cell biology past-paper pilot</h2>
        <p className="text-sm text-secondary" role="status">
          {whole
            ? `${cards.length} ${cards.length === 1 ? "question" : "questions"} with ${matches.length} matching indexed parts`
            : `${matches.length} of ${total} indexed question parts`}
        </p>
      </div>
      <Link href={`${subjectPath}/past-papers`} className="text-sm font-medium text-accent hover:underline">View whole past papers →</Link>
    </div>
    <p className="text-sm text-secondary">Links open AQA’s original PDFs. Use the question context link if a diagram, table or introduction appears on an earlier page.</p>
    {!cards.length && <p className="rounded-lg border border-white/15 p-3 text-sm text-secondary">No indexed questions match these filters. Try clearing a filter or selecting another Cell biology topic.</p>}
    {cards.map(parts => {
      const first = parts[0];
      const number = whole ? first.ref.split(".")[0] : first.ref;
      return <article key={first.id} className="rounded-xl border border-white/15 bg-primary-light p-3 sm:p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="font-semibold">{whole ? `Question ${number}` : first.title}</h3>
          <span className="text-xs text-secondary">{first.sitting} · Paper 1 · {first.tier === "higher" ? "Higher" : "Foundation"}</span>
        </div>
        {whole ? <ul className="mt-2 space-y-1 text-sm text-secondary">
          {parts.map(part => <li key={part.id}>
            <a href={questionPdfPage(part.questionPdf, part.questionPage)} target="_blank" rel="noopener noreferrer"
              className="font-medium text-accent hover:underline">Q{part.ref}</a>{` · ${part.title} · ${part.marks} ${part.marks === 1 ? "mark" : "marks"}`}
          </li>)}
        </ul> : <p className="mt-1 text-sm text-secondary">Q{number} · {first.marks} {first.marks === 1 ? "mark" : "marks"} · {first.paperCode}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <a className={sourceButton} target="_blank" rel="noopener noreferrer"
            href={questionPdfPage(first.questionPdf, whole ? first.contextPage : first.questionPage)}>
            {whole ? "Open whole question" : "Open question"} ↗
          </a>
          {!whole && first.contextPage < first.questionPage && <a className={sourceButton} target="_blank" rel="noopener noreferrer"
            href={questionPdfPage(first.questionPdf, first.contextPage)}>Question context ↗</a>}
          <a className={sourceButton} target="_blank" rel="noopener noreferrer"
            href={questionPdfPage(first.schemePdf, first.schemePage)}>{whole ? "Mark scheme (first listed part)" : "Open mark scheme"} ↗</a>
        </div>
      </article>;
    })}
  </section>;
}

type Props = {
  outlines: BankOutline[]; level: string; hasAs: boolean; alternateOutlines: BankOutline[];
  papers: BankFilterOption[]; sittings: BankFilterOption[]; tiers: BankFilterOption[];
  subjectPath: string;
  questionRefs?: BankQuestionRef[];
  questionStyles: ReturnType<typeof buildBankQuestionStyles>;
};

export function QuestionBankFoundation({ outlines, alternateOutlines, level, hasAs, papers, sittings, tiers, subjectPath, questionRefs = [], questionStyles }: Props) {
  const aLevel = level === "a-level";
  const [examLevel, setExamLevel] = useState("all");
  const [spec, setSpec] = useState("");
  const [chosen, setChosen] = useState<Set<string>>(() => new Set());
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [expandedTopics, setExpandedTopics] = useState<Record<string, string | undefined>>({});
  const [difficultyChoice, setDifficulty] = useState<string[]>([]);
  const [bands, setBands] = useState<string[]>([]);
  const [paper, setPaper] = useState("all");
  const [sitting, setSitting] = useState("all");
  const [tier, setTier] = useState("all");
  const [specEra, setSpecEra] = useState("current");
  const [formats, setFormats] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillMode, setSkillMode] = useState("include");
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("parts");
  const [sort, setSort] = useState("newest");

  const displayOutlines = examLevel === "as-level" && aLevel ? alternateOutlines : outlines;
  const outline = displayOutlines.find(item => item.id === spec) ?? displayOutlines[0];
  const indexed = questionRefs.length > 0;
  const paperOptions = papers.filter(p => (examLevel === "all" || !p.level || p.level === examLevel) &&
    (tier === "all" || !p.tiers || p.tiers.includes(tier)) &&
    (!indexed || questionRefs.some(q => q.paperId === p.id)));
  const availableSittings = indexed ? sittings.filter(s => questionRefs.some(q => q.sitting === s.id)) : sittings;
  const matches = indexed ? filterBankQuestionRefs(questionRefs, outline, {
    topicIds: chosen, tier, paper, sitting, era: specEra, formats, skills, skillMode, bands, search, sort,
  }) : [];
  const showLevel = aLevel || level === "as-level";
  const showTier = !showLevel && tiers.length > 0;
  const unfilteredGroups = outline?.groups ?? [];
  const labels = getBankPickerLabels(unfilteredGroups);
  const groups = bankGroupsForTier(unfilteredGroups, tier).filter(g => g.topics.length);
  const toggle = (items: string[], id: string) => items.includes(id) ? items.filter(item => item !== id) : [...items, id];
  const choose = (ids: string[]) => setChosen(previous => toggleBankSelection(ids, previous));
  const clearTopics = () => { setChosen(new Set()); setOpenGroups([]); setExpandedTopics({}); };
  function reset() {
    setExamLevel("all"); setSpec(""); clearTopics(); setDifficulty([]);
    setBands([]); setPaper("all"); setSitting("all"); setTier("all"); setSpecEra("current");
    setFormats([]); setSkills([]); setSkillMode("include"); setSearch(""); setShow("parts"); setSort("newest");
  }
  return <div className="mt-5">
    <section aria-label="Question Bank filters" className={`rounded-xl border ${line} ${styles.panel} p-3 sm:p-5`}>
      {(showLevel || showTier || displayOutlines.length > 1) && <div className={`mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-b ${line} pb-3`}>
        {aLevel && hasAs ? <Segments label="Level" items={[
          {id:"all",label:"A Level and AS"},{id:"a-level",label:"A Level (Year 13)"},{id:"as-level",label:"AS Level (Year 12)"},
        ]} value={examLevel} change={id => {
          if (id !== examLevel) { setExamLevel(id); setSpec(""); setPaper("all"); clearTopics(); }
        }} /> : showLevel && <div role="group" aria-label="Level" className="flex items-center gap-2.5">
          <span className={fieldLabel}>Level</span>
          <span className={`inline-flex min-h-10 items-center rounded-xl border ${line} bg-primary-light px-3 text-sm`}>
            {aLevel ? "A Level (Year 13)" : "AS Level (Year 12)"}
          </span>
        </div>}
        {showTier && <Segments label="Tier" items={[{id:"all",label:"All tiers"}, ...tiers]} value={tier}
          change={id => { if (id !== tier) { setTier(id); setPaper("all"); clearTopics(); } }} />}
        {displayOutlines.length > 1 && <SelectFilter label="Course specification" value={outline?.id ?? ""}
          options={displayOutlines.map(o => ({id:o.id,label:o.label}))} onChange={id => { setSpec(id); clearTopics(); }} />}
      </div>}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={fieldLabel}>Topics</h2>
          <div className="flex flex-wrap items-center gap-2">
            {chosen.size > 0 && <button type="button" onClick={() => setChosen(new Set())} className={`rounded px-1 text-xs font-medium ${styles.action} hover:underline ${focus}`}>Clear topic selection</button>}
            <button type="button" onClick={reset} className={`rounded px-1 py-1 text-xs font-medium ${styles.action} hover:underline ${focus}`}>Reset filters</button>
          </div>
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
          return <div key={group.id} className="space-y-2.5">
            <div className={`flex min-h-[3.35rem] min-w-0 rounded-2xl border ${line} ${styles.module} ${groupState !== false ? styles.selected : ""}`}>
              {leafOnly ? <Check label={groupTitle} number={groupNumber} state={groupState} toggle={() => choose(groupIds)} withLabel /> : <>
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
                  <span className="hidden shrink-0 text-sm text-secondary sm:inline">{group.topics.length} {group.topics.length === 1 ? "topic" : "topics"}</span>
                  {expanded ? <Minus className="size-4 shrink-0 text-secondary" aria-hidden="true" />
                    : <Plus className="size-4 shrink-0 text-secondary" aria-hidden="true" />}
                </button>
              </>}
            </div>
            {!leafOnly && <div id={groupPanel} hidden={!expanded} className="space-y-2">
              {expanded && <TopicRows groupId={group.id} topics={group.topics} labels={labels.topics}
                activeId={expandedTopics[group.id]} chosen={chosen} choose={choose} toggleTopic={id =>
                  setExpandedTopics(previous => ({ ...previous, [group.id]: previous[group.id] === id ? undefined : id }))} />}
            </div>}
          </div>;
        })}
      </div>
      <div className="mt-4 space-y-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SelectFilter label="Paper" value={paper} options={[{id:"all",label:"All papers"},...paperOptions]} onChange={setPaper} />
          <SelectFilter label="Exam sitting" value={sitting} options={[{id:"all",label:"All sittings"},...availableSittings]} onChange={setSitting} />
          <SelectFilter label="Sort" value={sort} options={[{id:"newest",label:"Newest first"},{id:"oldest",label:"Oldest first"},{id:"marks-low",label:"Fewest marks first"},{id:"marks-high",label:"Most marks first"}]} onChange={setSort} />
          <label className="inline-flex min-w-0 max-w-full items-center gap-2"><span className={fieldLabel}>Search</span>
            <input type="search" className={`${control} w-40 max-w-full min-w-0`} value={search} onChange={e => setSearch(e.target.value)} placeholder={indexed ? "Topic, paper or question number" : "Question keywords"} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Segments label="Specification" items={[{id:"current",label:"Current"},{id:"legacy",label:"Legacy"},{id:"all",label:"Both"}]} value={specEra} change={setSpecEra} />
          {!indexed && <div role="group" aria-label="Difficulty" className="flex items-center gap-2">
            <span className={fieldLabel}>Difficulty</span>
            <div className="flex flex-wrap gap-1.5">
              {difficulty.map((item, index) => {
                const isOn = difficultyChoice.includes(item.id);
                return <button key={item.id} type="button" aria-pressed={isOn}
                  onClick={() => setDifficulty(previous => toggle(previous, item.id))}
                  className={`${control} inline-flex items-center gap-1.5 font-medium hover:border-[color:var(--bank-label)] ${styles.pressed}`}>
                  <span className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
                    {[5,8,11,14].map((height, bar) => <span key={height} style={{height}} className={`w-0.5 rounded-sm ${bar <= index ? styles.difficultyBar : "bg-current opacity-20"}`} />)}
                  </span>
                  {item.label}
                </button>;
              })}
            </div>
          </div>}
        </div>
        <details className={`group border-t border-dashed ${line} pt-2`}>
          <summary className={`inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded px-1 text-sm font-semibold ${styles.action} ${focus}`}>
            More filters <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="space-y-3 pb-1 pt-2">
            {questionStyles.skills.length > 0 && <div className="space-y-2">
              <FilterChips label="Question skills" items={questionStyles.skills}
                selected={skills} change={id => setSkills(previous => toggle(previous, id))} />
              {skills.length > 0 && <SelectFilter label="Selected skills" value={skillMode}
                options={[{id:"include",label:"Include selected"},{id:"exclude",label:"Exclude selected"}]}
                onChange={setSkillMode} />}
            </div>}
            {questionStyles.formats.length > 0 && <FilterChips label="Question format" items={questionStyles.formats}
              selected={formats} change={id => setFormats(previous => toggle(previous, id))} />}
            <FilterChips label="Marks" items={indexed ? indexedMarkBands : markBands} selected={bands} change={id => setBands(previous => toggle(previous, id))} />
            <Segments label="Show" items={[{id:"parts",label:"Each part"},{id:"whole",label:"Whole questions"}]} value={show} change={setShow} />
          </div>
        </details>
      </div>
    </section>
    {indexed ? <PublishedQuestionRefs matches={matches} total={questionRefs.length} whole={show === "whole"} subjectPath={subjectPath} />
      : <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg px-1 py-1 text-sm text-secondary">
      <p>No questions have been added to this bank yet.</p>
      <Link href={`${subjectPath}/past-papers`} className="rounded font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">View whole past papers →</Link>
    </div>}
  </div>;
}
