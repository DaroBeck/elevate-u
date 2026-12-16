"use client";
import Link from "next/link";
import { useState } from "react";
import type { TopicFrequencyScope } from "@/lib/topicFrequency";

export function TopicFrequency({scopes,coursePath}:{scopes:readonly TopicFrequencyScope[];coursePath:string}) {
  const [scopeId,setScope]=useState(scopes[0]?.id ?? "");
  const [tierId,setTier]=useState("all");
  const scope=scopes.find(x=>x.id===scopeId) ?? scopes[0];
  const view=scope?.tiers.find(t=>t.id===tierId) ?? scope?.tiers[0];
  if(!scope || !view) return <section className="mt-6 rounded-xl border border-[var(--surface-border)] p-4">
    <h2 className="font-semibold">Not enough tagged questions for this course yet</h2>
    <p className="mt-2 text-sm text-secondary">An unindexed paper isn’t evidence that a topic didn’t come up.</p>
    <Link className="mt-2 inline-flex min-h-11 items-center text-accent underline" href={coursePath+"/past-papers"}>Browse past papers</Link>
  </section>;
  return <section className="mt-6 min-w-0 max-w-full space-y-4">
    <p className="text-sm text-secondary">Historical patterns, not predictions. This uses tagged Question Bank entries only, which may cover only part of a sitting. A dash means no matching tag was recorded, not that the topic was absent. Only tagged sittings are shown in the grid. The archive list below shows gaps in this index.</p>
    {scopes.length>1 && <p className="text-sm text-secondary">Changing the topic outline remaps the same course’s index. It does not isolate different specification versions.</p>}
    <div className="flex flex-wrap gap-3">
      {scopes.length>1 && <label className="grid gap-1 text-sm font-semibold">Topic outline<select value={scope.id} onChange={e=>{setScope(e.target.value);setTier("all");}} className="min-h-11 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary-light px-2">
        {scopes.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>}
      {scope.tiers.length>1 && <label className="grid gap-1 text-sm font-semibold">Tier<select value={view.id} onChange={e=>setTier(e.target.value)} className="min-h-11 rounded-lg border border-[var(--surface-border)] bg-primary-light px-2">
        {scope.tiers.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>}
    </div>
    <p role="status" className="text-sm font-medium">{view.sittings.length} {view.sittings.length===1?"sitting":"sittings"} with matching tags shown. Each cell counts matching question entries, not marks.</p>
    {view.archiveSittings > 0 && <p className="text-sm text-secondary">Compared with {view.archiveSittings} current {view.id==="all"?"archive sittings":"archive sittings labelled for this tier"}. This does not measure complete paper coverage.</p>}
    {view.missingSittings.length>0 && <details className="rounded-xl border border-[var(--surface-border)] p-3">
      <summary className="cursor-pointer text-sm font-medium">{view.missingSittings.length} archive {view.missingSittings.length===1?"sitting":"sittings"} without matching tags</summary>
      <p className="mt-2 text-sm text-secondary">{view.missingSittings.join(" · ")}</p>
      <Link className="mt-1 inline-flex min-h-11 items-center text-sm text-accent underline" href={coursePath+"/past-papers"}>Browse the archive</Link>
    </details>}
    {view.sittings.length===0 ? <p className="text-sm font-medium">No questions are tagged for this view yet.</p> : <div role="region" tabIndex={0} aria-label="Scrollable topic frequency table" className="relative min-w-0 max-w-full overflow-x-auto rounded-xl border border-[var(--surface-border)] focus-visible:outline-2 focus-visible:outline-accent">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Past topic appearances by sitting with matching tags</caption>
        <thead><tr><th scope="col" className="sticky left-0 bg-primary-light px-3 py-2 text-left">Topic</th><th scope="col" className="whitespace-nowrap px-3 py-2">Tagged sittings</th>{view.sittings.map(s=><th key={s} scope="col" className="whitespace-nowrap px-3 py-2">{s}</th>)}</tr></thead>
        <tbody>{view.topics.map(topic=><tr key={topic.id} className="border-t border-[var(--surface-border)]">
          <th scope="row" className="sticky left-0 min-w-36 max-w-[12rem] bg-primary-light px-3 py-2 text-left font-medium">{topic.hits.some(Boolean) ? <Link href={coursePath+"/question-bank?"+new URLSearchParams({
            topicId:topic.topicId,group:topic.groupId,spec:scope.id,tier:view.id,
          })} prefetch={false} className="text-accent underline underline-offset-2">{topic.title}<span className="sr-only">: view tagged questions</span></Link> : topic.title}</th>
          <td className="whitespace-nowrap px-3 py-2 text-center">{topic.hits.filter(Boolean).length} / {view.sittings.length}</td>
          {topic.hits.map((count,i)=><td key={view.sittings[i]} className="px-3 py-2 text-center" style={count ? {backgroundColor:`color-mix(in srgb, var(--accent) ${count===1?14:count<=3?25:38}%, transparent)`} : undefined}>
            {count || <><span aria-hidden="true">—</span><span className="sr-only">No matching tag</span></>}
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
