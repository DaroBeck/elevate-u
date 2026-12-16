"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { ArrowUpRight, ChevronDown, ClipboardList, Layers3 } from "lucide-react";
import type { Block } from "@/lib/contentOverview";
import { CourseOverviewPrint } from "./CourseOverviewPrint";
import { PrintSheetButton } from "./PrintSheet";
import { useId } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useStudy } from "@/components/study/studyStorage";
import type { CourseOverviewVariant } from "@/lib/courseOverview/model";

const card = "min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]";
const secondary = "text-sm leading-relaxed text-secondary";
const chip = "inline-flex min-w-0 max-w-full whitespace-normal break-words rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent";
const heading = "text-base font-bold tracking-tight text-foreground";
const summaryClass = "flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-2 p-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent [&::-webkit-details-marker]:hidden";
const itemClass = "break-words rounded-md border border-[var(--surface-border)] bg-primary px-2.5 py-1.5 text-sm text-secondary";

function ExpandIcon() {
  return <ChevronDown className="size-4 shrink-0 text-accent group-open:rotate-180" aria-hidden="true" />;
}

function durationLabel(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? h + " hr" : "", m ? m + " min" : ""].filter(Boolean).join(" ");
}

export type OverviewPrint = { title: string; eyebrow: string };
export const printButtonClass = "inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent hover:border-accent";

export function CourseOverviewPanel({ variants, print, blocks = [] }: { variants: CourseOverviewVariant[]; print?: OverviewPrint; blocks?: Block[] }) {
  const pathname = usePathname();
  const query = useSearchParams();
  const saved = useStudy().subjects.find(s => s.path === pathname)?.defaults;
  const format = query?.get("format") || saved?.format;
  const code = query?.get("specCode") || (!query?.has("format") ? saved?.specCode : undefined);
  function setPicked(id: string) {
    const selected = variants.find(option => option.id === id);
    if (!selected) return;
    const url = new URL(window.location.href);
    url.searchParams.set("specCode", selected.code);
    const routeFormat = selected.id === "linear" || selected.id === "modular" ? selected.id : undefined;
    if (routeFormat) url.searchParams.set("format", routeFormat);
    else url.searchParams.delete("format");
    window.history.replaceState(null, "", url);
  }
  const prefix = useId();
  const v = (code ? variants.find(option => option.code === code) : undefined) ?? (format ? variants.find(option => option.id === format) : undefined) ?? variants[0];
  if (!v) return null;
  const assessmentNames = new Map(v.assessments.map(a => [a.id, a.label]));
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-accent">Qualification {v.code}</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xl font-bold text-foreground">Course Overview</h3>
          {print && <PrintSheetButton title={print.title} eyebrow={[print.eyebrow, variants.length > 1 ? v.name : undefined, v.code].filter(Boolean).join(" · ")} className={printButtonClass}>
            {() => <CourseOverviewPrint course={v} blocks={blocks} />}
          </PrintSheetButton>}
        </div>
        {variants.length > 1 && <div role="group" aria-label="Qualification route" className="mt-3 inline-flex flex-wrap gap-1 rounded-lg border border-[var(--surface-border)] bg-primary p-1">
          {variants.map(option => (
            <button type="button" key={option.id} aria-pressed={option.id === v.id} onClick={() => setPicked(option.id)}
              className="min-h-10 rounded-md px-3 text-sm font-semibold text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent aria-pressed:bg-accent/15 aria-pressed:text-accent">
              {option.name}
            </button>
          ))}
        </div>}
        <p className={"mt-2 " + secondary}>{v.summary}</p>
      </header>

      <section aria-labelledby={prefix + "-assessment"}>
        <h4 id={prefix + "-assessment"} className={heading + " mb-2 flex items-center gap-2"}><ClipboardList className="size-4 text-accent" aria-hidden="true" /> Assessment at a glance</h4>
        <ul className={"grid gap-2.5 sm:grid-cols-2" + (v.assessments.length === 3 ? " lg:grid-cols-3" : "")}>
          {v.assessments.map(a => <li key={a.id} className={card + " p-3 sm:p-4"}>
            <div className="flex flex-wrap items-start justify-between gap-1.5">
              <h5 className="font-bold text-foreground">{a.label}</h5><span className={chip}>{a.weight}</span>
            </div>
            <p className="mt-1 text-xs font-medium text-secondary">{[a.code, a.minutes && durationLabel(a.minutes), a.marks ? a.marks + " marks" : undefined].filter(Boolean).join(" · ")}</p>
            <p className={"mt-2 " + secondary}>{a.summary}</p>
          </li>)}
        </ul>
      </section>

      {Boolean(v.topics?.length) && <section key={v.id + "-topics"} aria-labelledby={prefix + "-topics"}>
        <h4 id={prefix + "-topics"} className={heading + " flex items-center gap-2"}><Layers3 className="size-4 text-accent" aria-hidden="true"/> Topics and where they’re assessed</h4>
        {v.topicNote && <p className={"mb-3 mt-1 " + secondary}>{v.topicNote}</p>}
        <ul className="mt-2 space-y-2">
          {v.topics?.map((topic, index) => {
            const name = <span className="break-words">{topic.number ? topic.number + " · " : ""}{topic.title}</span>;
            const mapping = <span className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">{topic.assessedIn.map(id => <span className={chip} key={id}>{assessmentNames.get(id) ?? id}</span>)}</span>;
            return <li key={topic.title} className={card}>
              {topic.subtopics?.length ? <details className="group" open={index === 0 ? true : undefined}>
                <summary className={summaryClass}>
                  <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">{name}{mapping}</span><ExpandIcon />
                </summary>
                {topic.note && <p className={"px-3 pb-2 " + secondary}>{topic.note}</p>}
                <ul className="grid gap-1.5 px-3 pb-3 sm:grid-cols-2">{topic.subtopics.map(s => <li key={s} className={itemClass}>{s}</li>)}</ul>
              </details> : <div className="px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">{name}{mapping}</div>
                {topic.note && <p className={"mt-1 " + secondary}>{topic.note}</p>}
              </div>}
            </li>;
          })}
        </ul>
      </section>}

      {Boolean(v.options?.length) && <section aria-labelledby={prefix + "-options"}>
        <h4 id={prefix + "-options"} className={heading}>Topic options</h4>
        <div className="mt-2 space-y-2">
          {v.options?.map(group => <details key={group.label} className={card + " group"}>
            <summary className={summaryClass}><span>{group.label} <span className="ml-1 font-normal text-secondary">({group.choices.length} options)</span></span><ExpandIcon /></summary>
            <p className={"px-3 pb-2 " + secondary}>{group.intro}</p>
            <ul className="grid gap-1.5 px-3 pb-3 sm:grid-cols-2">
              {group.choices.map(o => <li key={o.code + ":" + o.title} className={itemClass}>
                <span className="font-semibold text-foreground">{o.code}</span> · {o.title}
                {o.british && <span className="ml-1.5 whitespace-nowrap text-xs font-semibold text-accent">British option</span>}
              </li>)}
            </ul>
          </details>)}
        </div>
      </section>}

      <section aria-labelledby={prefix + "-requirements"}>
        <h4 id={prefix + "-requirements"} className={heading}>Coursework, practicals and other requirements</h4>
        <ul className="mt-2 space-y-2">
          {v.requirements.map(r => <li className={card + " p-3 sm:p-4"} key={r.label}>
            <h5 className="text-sm font-bold">{r.label}</h5>
            <p className={"mt-1 " + secondary}>{r.text}</p>
            {r.items && <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">{r.items.map(i => <li key={i.text} className={itemClass}>
              {i.text}{i.assessedIn && <span className="ml-1.5 text-xs font-semibold text-accent">{i.assessedIn}</span>}
            </li>)}</ul>}
          </li>)}
        </ul>
      </section>

      <section className="border-t border-[var(--surface-border)] pt-3" aria-labelledby={prefix + "-sources"}>
        <h4 id={prefix + "-sources"} className="text-sm font-bold">Official exam board sources</h4>
        <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
          {v.sources.map(source => <li key={source.href}><DocumentLink className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-accent hover:underline" href={source.href}>{source.label}<ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true"/></DocumentLink></li>)}
        </ul>
      </section>
    </div>
  );
}
