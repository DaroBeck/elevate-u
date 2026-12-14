"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Minus, Plus } from "lucide-react";
import {
  bankGroupsForTier, bankLeafIds, bankSelectionState, markBands, toggleBankSelection,
  type BankOutline, type BankFilterOption, type BankTopic, type buildBankQuestionStyles,
} from "@/lib/questionBank";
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

function Subtopics({ topic, chosen, toggle }: { topic: BankTopic; chosen: ReadonlySet<string>; toggle: (ids: string[]) => void }) {
  return <div role="group" aria-label={`Subtopics of ${topic.title}`}
    className={`grid min-w-0 gap-x-4 rounded-2xl border border-dashed ${line} ${styles.detail} px-1.5 py-2 sm:grid-cols-2 sm:px-3`}>
    {topic.children?.map(child => <Check key={child.id}
      label={child.title} number={child.displayNumber} state={chosen.has(child.id)} toggle={() => toggle([child.id])} withLabel />)}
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

type Props = {
  outlines: BankOutline[]; level: string; hasAs: boolean; alternateOutlines: BankOutline[];
  papers: BankFilterOption[]; sittings: BankFilterOption[]; tiers: BankFilterOption[];
  subjectPath: string;
  questionStyles: ReturnType<typeof buildBankQuestionStyles>;
};

export function QuestionBankFoundation({ outlines, alternateOutlines, level, hasAs, papers, sittings, tiers, subjectPath, questionStyles }: Props) {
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
  const paperOptions = papers.filter(p => (examLevel === "all" || !p.level || p.level === examLevel) &&
    (tier === "all" || !p.tiers || p.tiers.includes(tier)));
  const showLevel = aLevel || level === "as-level";
  const showTier = !showLevel && tiers.length > 0;
  const groups = bankGroupsForTier(outline?.groups ?? [], tier).filter(g => g.topics.length);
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
          const leafOnly = group.topics.length === 1 && !group.topics[0].children && group.topics[0].title === group.title;
          const activeTopic = group.topics.find(t => t.id === expandedTopics[group.id]);
          const groupIds = group.topics.flatMap(bankLeafIds);
          const groupState = bankSelectionState(groupIds, chosen);
          const groupPanel = `bank-group-${group.id}`;
          return <div key={group.id} className="space-y-2.5">
            <div className={`flex min-h-[3.35rem] min-w-0 rounded-2xl border ${line} ${styles.module} ${groupState !== false ? styles.selected : ""}`}>
              {leafOnly ? <Check label={group.title} state={groupState} toggle={() => choose(groupIds)} withLabel /> : <>
                <div className={`flex shrink-0 border-r border-dashed ${line}`}>
                  <Check label={`All of ${group.title}`} state={groupState} toggle={() => choose(groupIds)} />
                </div>
                <button type="button" aria-expanded={expanded} aria-controls={groupPanel}
                  onClick={() => setOpenGroups(previous => toggle(previous, group.id))}
                  className={`flex min-h-[3.25rem] min-w-0 flex-1 items-center gap-3 rounded-r-2xl px-3 py-2 text-left hover:bg-[var(--surface)] sm:px-4 ${focus}`}>
                  <span className={`min-w-0 flex-1 leading-snug ${styles.moduleTitle}`}>{group.title}</span>
                  <span className="hidden shrink-0 text-sm text-secondary sm:inline">{group.topics.length} {group.topics.length === 1 ? "topic" : "topics"}</span>
                  {expanded ? <Minus className="size-4 shrink-0 text-secondary" aria-hidden="true" />
                    : <Plus className="size-4 shrink-0 text-secondary" aria-hidden="true" />}
                </button>
              </>}
            </div>
            {!leafOnly && <div id={groupPanel} hidden={!expanded} className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {expanded && group.topics.map(topic => {
                  const ids = bankLeafIds(topic);
                  const selection = bankSelectionState(ids, chosen);
                  const innerOpen = activeTopic?.id === topic.id;
                  const topicLabel = /^(\d+(?:\.\d+)+)\s+(.+)$/.exec(topic.title);
                  return <div key={topic.id} className={`flex min-h-11 min-w-0 max-w-full rounded-[0.85rem] border ${line} ${styles.topic} ${selection !== false ? styles.selected : ""}`}>
                    <Check label={topicLabel?.[2] ?? topic.title} number={topic.displayNumber ?? topicLabel?.[1]} state={selection} toggle={() => choose(ids)} withLabel />
                    {topic.children?.length ? <button type="button" aria-label={`Subtopics of ${topic.title}`} aria-expanded={innerOpen}
                      aria-controls={`bank-subtopics-${group.id}-${topic.id}`}
                      onClick={() => setExpandedTopics(previous => ({ ...previous, [group.id]: innerOpen ? undefined : topic.id }))}
                      className={`grid w-10 shrink-0 place-items-center rounded-r-[0.85rem] border-l border-dashed ${line} text-secondary hover:bg-[var(--surface)] ${focus}`}>
                      {innerOpen ? <Minus className="size-3.5" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
                    </button> : null}
                  </div>;
                })}
              </div>
              {expanded && group.topics.filter(t => t.children?.length).map(topic => (
                <div key={topic.id} id={`bank-subtopics-${group.id}-${topic.id}`} hidden={topic.id !== activeTopic?.id}>
                  {topic.id === activeTopic?.id && <Subtopics topic={topic} chosen={chosen} toggle={choose} />}
                </div>
              ))}
            </div>}
          </div>;
        })}
      </div>
      <div className="mt-4 space-y-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SelectFilter label="Paper" value={paper} options={[{id:"all",label:"All papers"},...paperOptions]} onChange={setPaper} />
          <SelectFilter label="Exam sitting" value={sitting} options={[{id:"all",label:"All sittings"},...sittings]} onChange={setSitting} />
          <SelectFilter label="Sort" value={sort} options={[{id:"newest",label:"Newest first"},{id:"oldest",label:"Oldest first"},{id:"marks-low",label:"Fewest marks first"},{id:"marks-high",label:"Most marks first"}]} onChange={setSort} />
          <label className="inline-flex min-w-0 max-w-full items-center gap-2"><span className={fieldLabel}>Search</span>
            <input type="search" className={`${control} w-40 max-w-full min-w-0`} value={search} onChange={e => setSearch(e.target.value)} placeholder="Question keywords" />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Segments label="Specification" items={[{id:"current",label:"Current"},{id:"legacy",label:"Legacy"},{id:"all",label:"Both"}]} value={specEra} change={setSpecEra} />
          <div role="group" aria-label="Difficulty" className="flex items-center gap-2">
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
          </div>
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
            <FilterChips label="Marks" items={markBands} selected={bands} change={id => setBands(previous => toggle(previous, id))} />
            <Segments label="Show" items={[{id:"parts",label:"Each part"},{id:"whole",label:"Whole questions"}]} value={show} change={setShow} />
          </div>
        </details>
      </div>
    </section>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg px-1 py-1 text-sm text-secondary">
      <p>No questions have been added to this bank yet.</p>
      <Link href={`${subjectPath}/past-papers`} className="rounded font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">View whole past papers →</Link>
    </div>
  </div>;
}
