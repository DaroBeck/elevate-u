"use client";

import { aqaLiteraturePath, meiCodes, meiAPath, meiRouteKind, type SavedExamRoute } from "@/lib/myExamRoute";
import { aqaHistoryPath } from "@/lib/myExamRouteAqaHistory";
import type { RouteChoiceGroup } from "@/lib/myExamRouteCatalogue";

const meiLabels:Record<string,string>={
  Y411:"Mechanics A",Y412:"Statistics A",Y413:"Modelling with algorithms",Y414:"Numerical methods",
  Y421:"Mechanics Major",Y422:"Statistics Major",Y431:"Mechanics Minor",Y432:"Statistics Minor",
  Y433:"Modelling with algorithms",Y434:"Numerical methods",Y435:"Extra Pure",Y436:"Further Pure with Technology",
};
export function inlineExamRouteVariant(path:string) {
  if(path===aqaLiteraturePath)return "aqa-8702";
  if(path===aqaHistoryPath)return "aqa-8145";
  if(meiCodes[path])return path===meiAPath?"h645":"h635";
}
export type InlineExamRouteVariant={id:string;code:string;groups:RouteChoiceGroup[]};
export function InlineExamRouteFields({path,model,value,onChange}:{path:string;model:InlineExamRouteVariant;value?:SavedExamRoute;onChange:(value:SavedExamRoute)=>void}) {
  const variant=model.id;
  if(!variant)return null;
  const draft=value?.variant===variant?value:{version:1 as const,variant,papers:[],choices:{}};
  const options=meiCodes[path]?.options;
  const groups=model.groups;
  return <fieldset className="mt-4 min-w-0 rounded-xl border border-[var(--surface-border)] p-3">
    <legend className="px-1 text-sm font-bold">My Exam Route</legend>
    <p className="text-xs text-secondary">Choose the papers or texts your school uses. You can leave this blank and set it later in Student Hub → My Subjects.</p>
    {options&&<>
      <p className="mt-2 text-xs text-secondary">{path===meiAPath?"Core Pure plus a major and a different minor, or at least three minors.":"Core Pure plus at least two optional papers."}</p>
      <div className="mt-2 grid gap-x-2 sm:grid-cols-2">{options.map(code=><label key={code} className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-accent" checked={draft.papers.includes(code)} onChange={event=>onChange({...draft,papers:event.target.checked?[...draft.papers,code]:draft.papers.filter(p=>p!==code)})}/>
        {meiLabels[code]} · {code}
      </label>)}</div>
      {draft.papers.length>0&&<p role="status" className="mt-2 text-xs font-semibold">{meiRouteKind(path,draft.papers)??"Choose a valid combination, or clear the papers to decide later."}</p>}
    </>}
    {groups.length>0&&<div className="mt-2 grid gap-2 sm:grid-cols-2">{groups.map(group=><label key={group.id} className="grid min-w-0 gap-1 text-xs font-semibold">{group.label}
      <select className="min-h-11 w-full min-w-0 rounded-lg border border-[var(--surface-border)] bg-primary px-2 text-sm" value={draft.choices[group.id]??""} onChange={event=>{
        const choices={...draft.choices};
        if(event.target.value)choices[group.id]=event.target.value;
        else delete choices[group.id];
        onChange({...draft,choices});
      }}>
        <option value="">Choose later</option>
        {group.choices.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
    </label>)}</div>}
  </fieldset>;
}
