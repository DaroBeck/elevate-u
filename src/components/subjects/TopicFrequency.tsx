"use client";
import Link from "next/link";
import { useState } from "react";
import type { TopicFrequencyScope } from "@/lib/topicFrequency";

const selectStyle="min-h-11 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary-light px-2";
const theadStyle="whitespace-nowrap px-3 py-2";
const bg=(count:number)=>count ? {backgroundColor:`color-mix(in srgb, var(--accent) ${count===1?14:count<=3?25:38}%, transparent)`} : undefined;
const levelLabels={all:"A Level and AS Level","a-level":"A Level only","as-level":"AS Level only"} as const;

export function TopicFrequency({scopes,coursePath}:{scopes:readonly TopicFrequencyScope[];coursePath:string}) {
  const [level,setLevel]=useState<TopicFrequencyScope["examLevel"]>("all");
  const [scopeId,setScope]=useState("");
  const [tierId,setTier]=useState("all");
  const [display,setDisplay]=useState<"sitting"|"paper">("sitting");
  const [selectedSitting,setSitting]=useState("");
  const [detail,setDetail]=useState(false);
  const [search,setSearch]=useState("");
  const choices=scopes.filter(s=>s.examLevel===level);
  const scope=choices.find(x=>x.id===scopeId) ?? choices[0] ?? scopes[0];
  const view=scope?.tiers.find(t=>t.id===tierId) ?? scope?.tiers[0];
  if(!scope || !view) return <section className="mt-6 rounded-xl border border-[var(--surface-border)] p-4">
    <h2 className="font-semibold">Not enough questions to show topic frequency yet</h2>
    <p className="mt-2 text-sm text-secondary">An unlisted paper may still contain these topics.</p>
    <Link className="mt-2 inline-flex min-h-11 items-center text-accent underline" href={coursePath+"/past-papers"}>Browse past papers</Link>
  </section>;
  const levelChoices=[...new Set(scopes.map(s=>s.examLevel))];
  const allSittings=[...new Set([...view.sittings,...view.missingSittings])];
  const sitting=allSittings.includes(selectedSitting) ? selectedSitting : allSittings[0] ?? "";
  const availablePapers=view.papers.flatMap((paper,index)=>paper.sitting===sitting?[{...paper,index}]:[]);
  const paperMode=display==="paper";
  const term=search.trim().toLowerCase();
  const topics=view.topics.filter(row=>(term || detail || !row.depth) &&
    (!term || [row.title,row.groupTitle,row.number].some(value=>value?.toLowerCase().includes(term))));
  const groups=[...new Set(topics.map(row=>row.groupId))];
  const columns=paperMode ? availablePapers : view.sittings;
  const bankHref=(row:typeof topics[number])=>coursePath+"/question-bank?"+new URLSearchParams({
    topicId:row.topicId,group:row.groupId,spec:scope.id,tier:view.id,...(scope.examLevel!=="all"&&{examLevel:scope.examLevel}),
  });
  return <section className="mt-6 min-w-0 max-w-full space-y-4">
    <p className="text-sm text-secondary">Counts are indexed question parts, not marks or predictions. A dash means no match in the Question Bank, not that a topic was absent from the paper.</p>
    <div className="flex flex-wrap gap-3">
      {levelChoices.length>1 && <label className="grid gap-1 text-sm font-semibold">Level
        <select value={scope.examLevel} onChange={e=>{setLevel(e.target.value as TopicFrequencyScope["examLevel"]);setScope("");setTier("all");setSitting("");}} className={selectStyle}>
          {levelChoices.map(id=><option value={id} key={id}>{levelLabels[id]}</option>)}
        </select>
      </label>}
      {choices.length>1 && <label className="grid gap-1 text-sm font-semibold">Topic outline<select value={scope.id} onChange={e=>{setScope(e.target.value);setTier("all");setSitting("");}} className={selectStyle}>
        {choices.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>}
      {scope.tiers.length>1 && <label className="grid gap-1 text-sm font-semibold">Tier<select value={view.id} onChange={e=>{setTier(e.target.value);setSitting("");}} className={selectStyle}>
        {scope.tiers.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>}
      {allSittings.length>0 && <label className="grid gap-1 text-sm font-semibold">Breakdown
        <select className={selectStyle} value={display} onChange={e=>setDisplay(e.target.value==="paper"?"paper":"sitting")}>
          <option value="sitting">By sitting</option><option value="paper">By paper</option>
        </select>
      </label>}
      {paperMode && allSittings.length>0 && <label className="grid gap-1 text-sm font-semibold">Sitting
        <select className={selectStyle} value={sitting} onChange={e=>setSitting(e.target.value)}>
          {allSittings.map(label=><option key={label}>{label}</option>)}
        </select>
      </label>}
    </div>
    <p role="status" className="text-sm font-medium">{view.sittings.length} {view.sittings.length===1?"sitting":"sittings"} with indexed questions{view.archiveSittings>0 && <> · {view.archiveSittings} {view.id==="all"?"in the current archive":"listed for this tier"}</>}</p>
    {view.missingSittings.length>0 && <details className="rounded-xl border border-[var(--surface-border)] p-3">
      <summary className="cursor-pointer text-sm font-medium">{view.missingSittings.length} archive {view.missingSittings.length===1?"sitting":"sittings"} not indexed</summary>
      <p className="mt-2 text-sm text-secondary">{view.missingSittings.join(" · ")}</p>
      <Link className="mt-1 inline-flex min-h-11 items-center text-sm text-accent underline" href={coursePath+"/past-papers"}>Browse the archive</Link>
    </details>}
    {!view.sittings.length ? <p className="text-sm font-medium">No indexed questions for this selection yet.</p> : <>
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid min-w-0 max-w-full gap-1 text-sm font-semibold">Find a topic
          <input className={selectStyle} value={search} onChange={e=>setSearch(e.target.value)} type="search" />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm font-medium"><input type="checkbox" checked={detail} onChange={e=>setDetail(e.target.checked)}/> Show subtopics</label>
      </div>
      {paperMode && !availablePapers.length && <p className="text-sm text-secondary">No paper-level data for {sitting}.</p>}
      {!topics.length ? <p className="text-sm text-secondary">No topics match that search.</p> :
        <div role="region" tabIndex={0} aria-label="Scrollable topic frequency table" className="relative min-w-0 max-w-full overflow-x-auto rounded-xl border border-[var(--surface-border)] focus-visible:outline-2 focus-visible:outline-accent">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">{paperMode?`Question Bank counts by topic and paper, ${sitting}`:"Question Bank counts by topic and sitting"}</caption>
            <thead><tr><th scope="col" className="sticky left-0 bg-primary-light px-3 py-2 text-left">Topic</th><th scope="col" className={theadStyle}>Total parts</th><th scope="col" className={theadStyle}>Sittings</th>
              {columns.map((column)=><th scope="col" className={theadStyle} key={typeof column==="string"?column:column.id}>
                {typeof column==="string"?column:<>{column.label}{column.qualLevel && <span className="block text-xs text-secondary">{column.qualLevel==="as-level"?"AS Level":"A Level"}</span>}{!column.known&&<span className="block text-xs text-secondary">Not indexed</span>}</>}
              </th>)}
            </tr></thead>
            {groups.map(groupId=><tbody key={groupId}>
              <tr className="border-t border-[var(--surface-border)] bg-[var(--surface)]">
                <th scope="rowgroup" className="sticky left-0 max-w-48 bg-[var(--surface)] px-3 py-2 text-left text-xs font-semibold text-secondary">{topics.find(row=>row.groupId===groupId)?.groupTitle}</th>
                <td colSpan={2+columns.length} aria-hidden="true" />
              </tr>
              {topics.filter(row=>row.groupId===groupId).map(topic=><tr key={topic.id} className="border-t border-[var(--surface-border)]">
                <th scope="row" className="sticky left-0 min-w-36 max-w-[12rem] bg-primary-light py-2 pr-3 text-left font-medium" style={{paddingLeft:`${.75+Math.min(topic.depth,3)*.5}rem`}}>
                  {topic.number && <span className="mr-1 text-xs tabular-nums text-secondary">{topic.number}</span>}
                  {topic.total>0 ? <Link href={bankHref(topic)} prefetch={false} className="text-accent underline underline-offset-2">{topic.title}<span className="sr-only">: view matching questions</span></Link> : topic.title}
                </th>
                <td className="whitespace-nowrap px-3 py-2 text-center font-semibold tabular-nums" style={bg(topic.total)}>{topic.total || "—"}</td>
                <td className="whitespace-nowrap px-3 py-2 text-center tabular-nums">{topic.hits.filter(Boolean).length} / {view.sittings.length}</td>
                {columns.map((column,i)=>{
                  const count=typeof column==="string"?topic.hits[i]:topic.paperHits[column.index];
                  const note=typeof column==="string"||column.known?"No match in Question Bank":"Paper not indexed";
                  return <td key={typeof column==="string"?column:column.id} className="px-3 py-2 text-center tabular-nums" style={bg(count)}>
                    {count || <><span aria-hidden="true">—</span><span className="sr-only">{note}</span></>}
                  </td>;
                })}
              </tr>)}
            </tbody>)}
          </table>
        </div>}
    </>}
  </section>;
}
