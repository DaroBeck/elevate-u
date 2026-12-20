"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { noteBrowsingChoice, noteChoiceParams } from "@/lib/noteVariants";
import { studyFormatLabels, type SubjectDefaultOptions } from "@/lib/studySubjectDefaults";
import { useStudy } from "@/components/study/studyStorage";

export function useNotesVariant(coursePath:string,options:SubjectDefaultOptions) {
  const query=useSearchParams();
  const saved=useStudy().subjects.find(s=>s.path===coursePath)?.defaults;
  return noteBrowsingChoice(query,options,saved);
}

export function NotesVariantControls({coursePath,options}:{coursePath:string;options:SubjectDefaultOptions}) {
  const path=usePathname(), query=useSearchParams(), selected=useNotesVariant(coursePath,options);
  function group(key:"tier"|"format", values:string[]) {
    if (values.length<2) return null;
    return <nav aria-label={key==="tier"?"Revision notes tier":"Revision notes format"}
      className="inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-xl border border-[var(--surface-border)] bg-white/[0.035] p-0.5">
      {values.map(value=>{
        const current=selected[key]===value;
        const label=key==="format" ? studyFormatLabels[value as keyof typeof studyFormatLabels] : value;
        const next=noteChoiceParams(new URLSearchParams(query.toString()),key,value);
        next.delete("notePage");
        return <Link key={value} href={path+"?"+next}
          scroll={false} prefetch={false} aria-current={current?"true":undefined}
          className={"inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent "+(current?"bg-accent/15 text-accent":"text-secondary hover:bg-white/5 hover:text-foreground")}>{label}</Link>;
      })}
    </nav>;
  }
  return <>{group("format",options.formats)}{group("tier",options.tiers)}</>;
}
