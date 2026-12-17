"use client";

import { BookOpen, ChevronDown, Download, ExternalLink, FileText, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { bankTopicTitleKey, getBankPickerLabels, type BankOutline, type BankTopic } from "@/lib/questionBank";
import { isPracticeSolution, practiceDocumentGroups, practiceDocumentHref, practiceDocumentLabels, type FsmqPracticeMetadata, type PracticeKind } from "@/lib/topicPracticeDocuments";
import { TopicPracticePdfReader } from "./TopicPracticePdfReader";

const keys=Object.keys(practiceDocumentLabels) as PracticeKind[];
const control="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent";
const active=" bg-accent/15 text-accent";
const plain=" text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground";
const disclosure="group/disclosure flex min-h-11 list-none cursor-pointer items-center gap-3 rounded-lg px-3 py-1.5 font-semibold text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden";
const numberStyle="shrink-0 text-xs font-semibold tabular-nums text-accent";
const chevron=<ChevronDown aria-hidden="true" className="ml-auto size-4 shrink-0 text-secondary transition-transform group-open/disclosure:rotate-180" />;

type Selection={pack:FsmqPracticeMetadata;kind:PracticeKind};

export function TopicPracticeCatalogue({outlines,packs}:{outlines:readonly BankOutline[];packs:readonly FsmqPracticeMetadata[]}) {
  const [outlineId,setOutlineId]=useState(outlines[0]?.id);
  const [selection,setSelection]=useState<Selection|null>(null);
  const readerHeading=useRef<HTMLHeadingElement>(null);
  const sourceButton=useRef<HTMLButtonElement|null>(null);
  const topicIndex=useRef<HTMLHeadingElement>(null);
  const outline=outlines.find(item=>item.id===outlineId)??outlines[0];
  const labels=getBankPickerLabels(outline?.groups??[]);
  const titleKey=(text:string)=>bankTopicTitleKey(text);
  const counts=new Map<string,number>();
  for(const pack of packs){
    const chapter=titleKey(pack.chapter);
    counts.set(chapter,(counts.get(chapter)??0)+1);
  }
  const visiblePacks=(chapter:string,skill?:string)=>packs.filter(p=>titleKey(p.chapter)===titleKey(chapter)&&(
    skill ? p.skill && titleKey(p.skill)===titleKey(skill) : !p.skill
  ));
  useEffect(()=>{
    if(!selection)return;
    const heading=readerHeading.current;
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:"start"});
  },[selection]);
  function select(pack:FsmqPracticeMetadata,kind:PracticeKind,button:HTMLButtonElement) {
    sourceButton.current=button;
    setSelection({pack,kind});
  }
  function closeReader() {
    setSelection(null);
    window.requestAnimationFrame(()=>{
      const returnTo=sourceButton.current?.isConnected?sourceButton.current:topicIndex.current;
      returnTo?.focus();
    });
  }
  function packRows(rows:readonly FsmqPracticeMetadata[]) {
    if(!rows.length)return null;
    return <ul className="space-y-2">
      {rows.map(pack=><li key={pack.key} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h4 className="min-w-0 text-sm font-bold text-foreground">{pack.title}</h4>
          <span className="text-xs text-secondary">{pack.exerciseCount} questions · {pack.spec}</span>
        </div>
        <div className="mt-2 grid gap-1 divide-y divide-[var(--surface-border)]">
          {practiceDocumentGroups.map(({questions,solutions})=><div key={questions} className="flex flex-wrap items-center gap-x-1 pt-1">
            <button type="button" className={control+(questions==="worksheet"?active:plain)}
              onClick={event=>select(pack,questions,event.currentTarget)} aria-label={practiceDocumentLabels[questions]+": "+pack.title}>
              <FileText aria-hidden="true" className="size-3.5 shrink-0"/>{practiceDocumentLabels[questions]}
            </button>
            <button type="button" className={control+plain} aria-label={practiceDocumentLabels[solutions]+": "+pack.title}
              onClick={event=>select(pack,solutions,event.currentTarget)}>Worked solutions</button>
          </div>)}
        </div>
      </li>)}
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
        <span className="ml-auto text-xs text-secondary">No pack yet</span>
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
  const href=selection&&practiceDocumentHref(selection.pack.key,selection.kind);
  return <section className="min-w-0 space-y-5">
    <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-6">
      <div className="mb-2 flex items-center gap-2 text-accent"><BookOpen aria-hidden="true" className="size-4"/><p className="text-xs font-bold uppercase tracking-wide">Topic practice</p></div>
      <h2 className="text-2xl font-bold text-foreground">Practise one skill at a time</h2>
      <p className="mt-2 max-w-prose text-sm leading-relaxed text-secondary">Find a specific skill in the syllabus, build fluency with its worksheet, then try original exam-style questions. Each worksheet and exam-style set has its own worked solutions, so you only reveal the answers you want.</p>
      {packs.length>0 && <p className="mt-3 text-sm font-semibold text-accent">Pilot: {packs.length} practice packs · more skills will be added later</p>}
    </div>
    {selection&&href&&<section aria-labelledby="practice-reader-title" className="overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]">
      <div className="flex flex-wrap items-start justify-between gap-2 p-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-accent">{selection.pack.chapter} · {selection.pack.spec}</p>
          <h3 ref={readerHeading} tabIndex={-1} id="practice-reader-title" className="scroll-mt-28 text-lg font-bold text-foreground">{selection.pack.title}</h3>
        </div>
        <button type="button" className={control+plain} onClick={closeReader}><X aria-hidden="true" className="size-4"/>Back to topics</button>
      </div>
      <div className="flex flex-wrap gap-1 border-y border-[var(--surface-border)] p-2" role="group" aria-label="Practice documents">
        {keys.map(kind=><button type="button" key={kind} className={control+(selection.kind===kind?active:plain)} aria-pressed={selection.kind===kind}
          onClick={()=>setSelection({...selection,kind})}>{practiceDocumentLabels[kind]}</button>)}
      </div>
      <TopicPracticePdfReader key={href} href={href} label={practiceDocumentLabels[selection.kind]}/>
      <div className="flex flex-wrap gap-2 border-t border-[var(--surface-border)] p-2">
        <a href={href+"?download=1"} download className={control+active}><Download aria-hidden="true" className="size-4"/>Download PDF</a>
        {isPracticeSolution(selection.kind)&&<a href={href+"?format=docx"} download className={control+plain}><Download aria-hidden="true" className="size-4"/>Download Word (.docx)</a>}
        <a href={href} target="_blank" rel="noopener noreferrer" className={control+plain}><ExternalLink aria-hidden="true" className="size-4"/>Open PDF separately</a>
      </div>
    </section>}
    <div>
      <h3 ref={topicIndex} tabIndex={-1} className="text-lg font-bold text-foreground">Find a topic</h3>
      {!packs.length&&<p className="mt-1 text-sm text-secondary">Practice packs aren’t published for this course yet. Browse its syllabus topics below.</p>}
      {outlines.length>1&&<label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
        Specification
        <select className={control+" border border-[var(--surface-border)] bg-[var(--surface)]"} value={outline?.id??""} onChange={event=>{setOutlineId(event.target.value);setSelection(null);}}>
          {outlines.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>}
    </div>
    {outline?.groups.length ? <div className="space-y-2">
      {outline.groups.map((group,index)=>{
        const label=labels.sections.get(group.id);
        const listed=group.topics.filter(t=>Boolean(counts.get(titleKey(labels.topics.get(t.id)?.title??t.title)))).length;
        return <details key={outline.id+"-"+group.id} open={index===0||undefined} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]">
          <summary className={disclosure}>{label?.number&&<span className={numberStyle}>{label.number}</span>}<span>{label?.title??group.title}</span>
            {listed>0&&<span className="ml-auto text-xs text-secondary">{listed} {listed===1?"topic":"topics"} with packs</span>}{chevron}
          </summary>
          <div className="space-y-2 border-t border-[var(--surface-border)] p-2 sm:p-3">
            {topicRows(group.topics)}
          </div>
        </details>;
      })}
    </div>:<p className="text-sm text-secondary">The topic list isn’t available for this course yet.</p>}
  </section>;
}
