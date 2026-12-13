"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { BookOpen, ChevronDown, ChevronRight, Filter, Layers, LibraryBig, Minus, Plus, RotateCcw } from "lucide-react";
import { markBands, type BankOutline, type BankFilterOption } from "@/lib/questionBank";

type Choice = { id: string; label: string };
const difficulty = [
  { id: "warm-up", label: "Warm-up" }, { id: "core", label: "Core" },
  { id: "stretch", label: "Stretch" }, { id: "challenge", label: "Challenge" },
];
const chipStyle = "min-h-9 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const chipTone = (on: boolean) => on
  ? "border-accent/65 bg-accent/15 text-accent"
  : "border-[var(--surface-border)] bg-[var(--surface)] text-foreground hover:border-accent/50 hover:bg-accent/5";
function Chips({ label, options, active, onClick }: {
  label: string; options: readonly Choice[]; active: string[]; onClick: (id: string) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(option => <button key={option.id} type="button" aria-pressed={active.includes(option.id)}
          onClick={() => onClick(option.id)} className={`${chipStyle} ${chipTone(active.includes(option.id))}`}>
          {option.label}
        </button>)}
      </div>
    </fieldset>
  );
}

function SelectFilter({ label, value, options, onChange }: {
  label: string; value: string; options: readonly Choice[]; onChange: (value: string) => void;
}) {
  return (
    <label className="grid min-w-0 gap-2 text-sm font-semibold text-foreground">
      {label}
      <span className="relative">
        <select className="h-10 w-full appearance-none truncate rounded-xl border border-[var(--surface-border)] bg-primary-light pl-3 pr-8 font-normal focus-visible:outline-2 focus-visible:outline-accent"
          value={value} onChange={e => onChange(e.target.value)}>
          {options.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2.5 top-3 size-4 text-secondary" />
      </span>
    </label>
  );
}

type Props = {
  outlines: BankOutline[]; level: string; hasAs: boolean; alternateOutlines: BankOutline[];
  papers: BankFilterOption[]; sittings: BankFilterOption[]; tiers: BankFilterOption[]; subjectPath: string; children?: ReactNode;
};

export function QuestionBankFoundation({ outlines, alternateOutlines, level, hasAs, papers, sittings, tiers, subjectPath, children }: Props) {
  const aLevel = level === "a-level";
  const [year, setYear] = useState("all");
  const [examLevel, setExamLevel] = useState("all");
  const [spec, setSpec] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [difficultyChoice, setDifficulty] = useState<string[]>([]);
  const [bands, setBands] = useState<string[]>([]);
  const [paper, setPaper] = useState("all");
  const [sitting, setSitting] = useState("all");
  const [tier, setTier] = useState("all");
  const [specEra, setSpecEra] = useState("current");
  const [calculation, setCalculation] = useState("all");
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("all");
  const [sort, setSort] = useState("newest");
  const displayOutlines = examLevel === "as-level" && aLevel ? alternateOutlines : outlines;
  const outline = displayOutlines.find(item => item.id === spec) ?? displayOutlines[0];
  const paperOptions = papers.filter(p => examLevel === "all" || !p.level || p.level === examLevel);
  const groups = (outline?.groups ?? []).map(g => ({
    ...g, topics: g.topics.filter(t => year === "all" || !t.year || t.year === year),
  })).filter(g => g.topics.length);
  const toggle = (items: string[], id: string) => items.includes(id) ? items.filter(item => item !== id) : [...items, id];
  const clearTopics = () => { setChosen([]); setOpenGroups([]); };
  function reset() {
    setYear("all"); setExamLevel("all"); setSpec(""); clearTopics(); setDifficulty([]);
    setBands([]); setPaper("all"); setSitting("all"); setTier("all"); setSpecEra("current");
    setCalculation("all"); setSearch(""); setShow("all"); setSort("newest");
  }
  return (
    <div className="mt-8">
      <section aria-labelledby="bank-filter-heading" className="overflow-hidden rounded-3xl border border-accent/20 bg-[var(--surface)] shadow-sm">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-accent/15 bg-gradient-to-br from-accent/15 to-accent/5 px-4 py-5 sm:px-7">
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-accent/15 p-2.5 text-accent"><LibraryBig className="size-5" aria-hidden="true" /></span>
            <div>
              <h2 id="bank-filter-heading" className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Find questions by topic</h2>
              <p className="mt-1 text-sm text-secondary">Choose from the specification, then narrow down by paper and question type.</p>
            </div>
          </div>
          <button type="button" onClick={reset} className={`${chipStyle} ${chipTone(false)} inline-flex items-center gap-2`}>
            <RotateCcw className="size-3.5" aria-hidden="true" /> Reset filters
          </button>
        </header>

        <div className="space-y-6 p-4 sm:p-7">
          {aLevel && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Chips label="School year" options={[{id:"all",label:"Both years"},{id:"12",label:"Year 12"}, ...(examLevel === "as-level" ? [] : [{id:"13",label:"Year 13"}])]}
                active={[year]} onClick={id => { if (id !== year) { setYear(id); clearTopics(); } }} />
              {hasAs && <Chips label="Level" options={[{id:"all",label:"A Level and AS"},{id:"a-level",label:"A Level"},{id:"as-level",label:"AS"}]}
                active={[examLevel]} onClick={id => {
                  if (id !== examLevel) { setExamLevel(id); setSpec(""); setPaper("all"); clearTopics(); if (id === "as-level") setYear("all"); }
                }} />}
            </div>
          )}
          {displayOutlines.length > 1 && (
            <SelectFilter label="Course specification" value={outline?.id ?? ""} options={displayOutlines.map(o => ({ id: o.id, label: o.label }))}
              onChange={id => { setSpec(id); clearTopics(); }} />
          )}
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 className="text-sm font-semibold text-foreground">Topics</h3>
              {chosen.length > 0 && <button type="button" onClick={() => setChosen([])} className="text-xs font-medium text-accent hover:underline">{chosen.length} selected · clear</button>}
            </div>
            {aLevel && year !== "all" && <p className="text-xs text-secondary">Shared or unassigned topics still appear. The teaching order can vary by school.</p>}
            {!groups.length && <p className="rounded-xl border border-[var(--surface-border)] p-3 text-sm text-secondary">No topic outline is available for this selection.</p>}
            {groups.map(group => {
              const expanded = openGroups.includes(group.id);
              const selected = group.topics.filter(t => chosen.includes(t.id)).length;
              const leaf = group.topics.length === 1 && group.topics[0].title === group.title;
              return (
                <div key={group.id} className="overflow-hidden rounded-xl border border-accent/15 bg-accent/[0.035]">
                  <button type="button" aria-expanded={leaf ? undefined : expanded} aria-pressed={leaf ? selected > 0 : undefined}
                    onClick={() => leaf ? setChosen(toggle(chosen, group.topics[0].id)) : setOpenGroups(toggle(openGroups, group.id))}
                    className={`flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-accent/10 sm:px-4 ${selected ? "text-accent" : "text-foreground"}`}>
                    <span className="flex-1">{group.title}</span>
                    {!leaf && <span className="text-xs text-secondary">{selected ? `${selected} selected` : `${group.topics.length} ${group.topics.length === 1 ? "topic" : "topics"}`}</span>}
                    {expanded || (leaf && selected) ? <Minus className="size-4 shrink-0" aria-hidden="true" /> : <Plus className="size-4 shrink-0" aria-hidden="true" />}
                  </button>
                  {expanded && !leaf && <div className="flex flex-wrap gap-2 border-t border-accent/15 p-3 sm:px-4">
                    <button type="button" className={`${chipStyle} ${chipTone(selected === group.topics.length)}`} aria-pressed={selected === group.topics.length}
                      onClick={() => {
                        const rest = chosen.filter(id => !group.topics.some(t => t.id === id));
                        setChosen(selected === group.topics.length ? rest : [...rest, ...group.topics.map(t => t.id)]);
                      }}>All in this topic</button>
                    {group.topics.map(topic => <button key={topic.id} type="button" aria-pressed={chosen.includes(topic.id)}
                      onClick={() => setChosen(toggle(chosen, topic.id))} className={`${chipStyle} ${chipTone(chosen.includes(topic.id))} text-left`}>{topic.title}</button>)}
                  </div>}
                </div>
              );
            })}
            {outline?.source && <a href={outline.source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 py-1 text-xs font-medium text-accent hover:underline">
              Official specification <ChevronRight className="size-3" aria-hidden="true" />
            </a>}
          </div>
          <Chips label="Difficulty" options={difficulty} active={difficultyChoice} onClick={id => setDifficulty(toggle(difficultyChoice, id))} />
          <details className="group rounded-xl border border-[var(--surface-border)]">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-accent sm:px-4">
              <Filter className="size-4 text-accent" aria-hidden="true" /> More filters
              <ChevronDown className="ml-auto size-4 text-secondary transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-5 border-t border-[var(--surface-border)] p-3 sm:p-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tiers.length > 0 && <SelectFilter label="Tier" value={tier} options={[{id:"all",label:"All tiers"},...tiers]} onChange={setTier} />}
                <SelectFilter label="Paper" value={paper} options={[{id:"all",label:"All papers"},...paperOptions]} onChange={setPaper} />
                <SelectFilter label="Exam sitting" value={sitting} options={[{id:"all",label:"All sittings"},...sittings]} onChange={setSitting} />
                <SelectFilter label="Sort" value={sort} options={[{id:"newest",label:"Newest first"},{id:"oldest",label:"Oldest first"},{id:"marks-low",label:"Fewest marks first"},{id:"marks-high",label:"Most marks first"}]} onChange={setSort} />
                <SelectFilter label="Calculations" value={calculation} onChange={setCalculation} options={[{id:"all",label:"Include all"},{id:"only",label:"Calculations only"},{id:"exclude",label:"Leave out calculations"}]} />
                <SelectFilter label="Show" value={show} onChange={setShow} options={[{id:"all",label:"All questions"},{id:"not-attempted",label:"Not attempted"},{id:"completed",label:"Completed"}]} />
                <label className="grid gap-2 text-sm font-semibold text-foreground">Search
                  <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Question keywords"
                    className="h-10 min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 font-normal focus-visible:outline-2 focus-visible:outline-accent" />
                </label>
              </div>
              <Chips label="Specification" options={[{id:"current",label:"Current specification"},{id:"legacy",label:"Legacy papers"},{id:"all",label:"Both"}]}
                active={[specEra]} onClick={setSpecEra} />
              <Chips label="Question type · by marks" options={markBands} active={bands} onClick={id => setBands(toggle(bands, id))} />
            </div>
          </details>
        </div>
      </section>

      <section aria-label="Question results" className="mt-5 flex flex-col items-start gap-3 rounded-2xl border border-dashed border-accent/25 bg-accent/[0.04] p-5 sm:flex-row sm:items-center">
        <Layers className="size-6 shrink-0 text-accent" aria-hidden="true" />
        <div className="flex-1">
          <h2 className="text-sm font-semibold text-foreground">Questions coming later</h2>
          <p className="mt-1 text-sm text-secondary">This bank isn’t populated yet. You can still open full past papers for this course.</p>
        </div>
        <Link href={`${subjectPath}/past-papers`} className={`${chipStyle} ${chipTone(false)} inline-flex shrink-0 items-center gap-2`}>
          <BookOpen className="size-4" aria-hidden="true" /> View past papers
        </Link>
      </section>
      {children && <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-secondary">{children}</div>}
    </div>
  );
}
