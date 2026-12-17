"use client";

import { ChevronDown, Download, ExternalLink, FileText, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { bankTopicTitleKey, getBankPickerLabels, type BankOutline, type BankTopic } from "@/lib/questionBank";
import { isPracticeSolution, practiceDocumentGroups, practiceDocumentHref, practiceDocumentLabels, type FsmqPracticeMetadata, type PracticeKind } from "@/lib/topicPracticeDocuments";
import { TopicPracticePdfReader } from "./TopicPracticePdfReader";

const control="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent";
const active=" bg-accent/15 text-accent";
const plain=" text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground";
const disclosure="group/disclosure flex min-h-11 list-none cursor-pointer items-center gap-3 rounded-lg px-3 py-1.5 font-semibold text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden";
const numberStyle="shrink-0 text-xs font-semibold tabular-nums text-accent";
const chevron=<ChevronDown aria-hidden="true" className="ml-auto size-4 shrink-0 text-secondary transition-transform group-open/disclosure:rotate-180" />;

type Selection={key:string;kind:PracticeKind};

export function TopicPracticeCatalogue({outlines,packs}:{outlines:readonly BankOutline[];packs:readonly FsmqPracticeMetadata[]}) {
  const [outlineId,setOutlineId]=useState(outlines[0]?.id);
  const [selection,setSelection]=useState<Selection|null>(null);
  const previewId=useId();
  const sourceButton=useRef<HTMLButtonElement|null>(null);
  const outline=outlines.find(item=>item.id===outlineId)??outlines[0];
  const labels=getBankPickerLabels(outline?.groups??[]);
  const titleKey=(text:string)=>bankTopicTitleKey(text);
  const visiblePacks=(chapter:string,skill?:string)=>packs.filter(p=>titleKey(p.chapter)===titleKey(chapter)&&(
    skill ? p.skill && titleKey(p.skill)===titleKey(skill) : !p.skill
  ));
  function select(pack:FsmqPracticeMetadata,kind:PracticeKind,button:HTMLButtonElement) {
    sourceButton.current=button;
    setSelection(current=>current?.key===pack.key && current.kind===kind ? null : {key:pack.key,kind});
  }
  function closeReader() {
    setSelection(null);
    sourceButton.current?.focus({preventScroll:true});
  }
  function packRows(rows:readonly FsmqPracticeMetadata[]) {
    if(!rows.length)return null;
    return <ul className="min-w-0 space-y-2">
      {rows.map(pack=>{
        const selected=selection?.key===pack.key?selection.kind:null;
        const id=previewId+"-"+pack.key;
        const href=selected&&practiceDocumentHref(pack.key,selected);
        return <li key={pack.key} className="min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3"
          onKeyDown={event=>{if(selected && event.key==="Escape" && !event.defaultPrevented){event.preventDefault();event.stopPropagation();closeReader();}}}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h4 className="min-w-0 text-sm font-bold text-foreground">{pack.title}</h4>
            <span className="text-xs text-secondary">{pack.exerciseCount} questions · {pack.spec}</span>
          </div>
          <div className="mt-2 grid gap-1 divide-y divide-[var(--surface-border)]">
            {practiceDocumentGroups.map(({questions,solutions})=><div key={questions} className="flex flex-wrap items-center gap-x-1 pt-1">
              <button type="button" className={control+(selected===questions || (!selected&&questions==="worksheet")?active:plain)}
                onClick={event=>select(pack,questions,event.currentTarget)} aria-label={practiceDocumentLabels[questions]+": "+pack.title}
                aria-expanded={selected===questions} aria-controls={id}>
                <FileText aria-hidden="true" className="size-3.5 shrink-0"/>{practiceDocumentLabels[questions]}
              </button>
              <button type="button" className={control+(selected===solutions?active:plain)} aria-label={practiceDocumentLabels[solutions]+": "+pack.title}
                onClick={event=>select(pack,solutions,event.currentTarget)} aria-expanded={selected===solutions} aria-controls={id}>Worked solutions</button>
            </div>)}
          </div>
          <div id={id} hidden={!selected}>
            {selected&&href&&<section aria-labelledby={id+"-title"} className="mt-3 min-w-0 overflow-hidden rounded-lg border border-[var(--surface-border)]">
              <div className="flex flex-wrap items-center justify-between gap-x-2 border-b border-[var(--surface-border)] px-2 py-1">
                <h5 id={id+"-title"} className="px-2 text-sm font-semibold text-foreground">{practiceDocumentLabels[selected]}</h5>
                <button type="button" className={control+plain} onClick={closeReader}><X aria-hidden="true" className="size-4"/>Close preview</button>
              </div>
              <TopicPracticePdfReader key={href} href={href} label={practiceDocumentLabels[selected]}/>
              <div className="flex flex-wrap gap-2 border-t border-[var(--surface-border)] p-2">
                <a href={href+"?download=1"} download className={control+active}><Download aria-hidden="true" className="size-4"/>Download PDF</a>
                {isPracticeSolution(selected)&&<a href={href+"?format=docx"} download className={control+plain}><Download aria-hidden="true" className="size-4"/>Download Word (.docx)</a>}
                <a href={href} target="_blank" rel="noopener noreferrer" className={control+plain}><ExternalLink aria-hidden="true" className="size-4"/>Open PDF separately</a>
              </div>
            </section>}
          </div>
        </li>;
      })}
    </ul>;
  }
  function topicRows(nodes:readonly BankTopic[],chapter?:string) {
    return nodes.map(node=>{
      const label=labels.topics.get(node.id);
      const title=label?.title??node.title;
      const chapterName=chapter??title;
      const rows=visiblePacks(chapterName,chapter?title:undefined);
      const children=node.children??[];
      if(!children.length && !rows.length) return <div key={node.id} className="flex min-h-11 flex-wrap items-center gap-x-2 border-b border-[var(--surface-border)] p-2">
        {label?.number&&<span className={numberStyle}>{label.number}</span>}<span className="text-sm text-foreground">{title}</span>
        {packs.length>0&&<span className="ml-auto text-xs text-secondary">No worksheet yet</span>}
      </div>;
      if(!children.length) return <section key={node.id} className="space-y-2 rounded-lg p-2">
        <h4 className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-foreground">
          {label?.number&&<span className={numberStyle}>{label.number}</span>}{title}
        </h4>
        {packRows(rows)}
      </section>;
      return <details key={node.id} open={!chapter && packs.length>0 && titleKey(title)==="algebraic manipulation" || undefined} className="rounded-lg border border-[var(--surface-border)]">
        <summary className={disclosure}>{label?.number&&<span className={numberStyle}>{label.number}</span>}<span>{title}</span>{chevron}</summary>
        <div className="space-y-2 border-t border-[var(--surface-border)] p-2 sm:p-3">
          {packRows(rows)}
          {topicRows(children,chapterName)}
        </div>
      </details>;
    });
  }
  return <section className="min-w-0 space-y-5">
    <div>
      <h2 className="text-lg font-bold text-foreground">Syllabus topics</h2>
      {!packs.length&&<p className="mt-1 text-sm text-secondary">No worksheets published yet.</p>}
      {outlines.length>1&&<label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
        Specification
        <select className={control+" min-w-0 max-w-full border border-[var(--surface-border)] bg-[var(--surface)]"} value={outline?.id??""} onChange={event=>{setOutlineId(event.target.value);setSelection(null);}}>
          {outlines.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>}
    </div>
    {outline?.groups.length ? <div className="space-y-2">
      {outline.groups.map((group,index)=>{
        const label=labels.sections.get(group.id);
        return <details key={outline.id+"-"+group.id} open={index===0||undefined} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]">
          <summary className={disclosure}>{label?.number&&<span className={numberStyle}>{label.number}</span>}<span>{label?.title??group.title}</span>{chevron}</summary>
          <div className="space-y-2 border-t border-[var(--surface-border)] p-2 sm:p-3">
            {topicRows(group.topics)}
          </div>
        </details>;
      })}
    </div>:<p className="text-sm text-secondary">The topic list isn’t available for this course yet.</p>}
  </section>;
}
