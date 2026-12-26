import { ChevronDown } from "lucide-react";
import { DocumentLink } from "@/components/shared/DocumentLink";
import type { examEssentials } from "@/lib/examEssentials";
import {publishedSessionLabel} from "@/lib/examTimetableSources";

const date = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const external = "font-semibold text-accent underline underline-offset-2";
const card = "min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4";

export function ExamEssentials({ data }: { data: ReturnType<typeof examEssentials> }) {
  const { officialExams, briefs, materials, currentMaterials } = data;
  if (!officialExams.length && !briefs.length && !materials.length && !currentMaterials.length) return null;
  const timetables = [...new Set(officialExams.map(row => row.sourceUrl.split("#")[0]))];
  const checks = [...new Map(officialExams.flatMap(row=>row.sourceVerification?[[row.source,row.sourceVerification] as const]:[])).values()];
  return <section className="mt-6 rounded-xl border border-[var(--surface-border)] px-3 sm:px-4" aria-labelledby="exam-essentials-heading">
    <details className="group">
    <summary id="exam-essentials-heading" className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">Exam Essentials <span className="hidden font-normal text-secondary sm:inline">· timetable, formula sheets and requirements</span><ChevronDown className="ml-auto size-4 shrink-0 text-secondary transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
    <p className="mt-1 text-sm text-secondary">Official information for this qualification. Confirm your start time and arrangements with your exam centre.</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {officialExams.length > 0 && <div className={card}>
        <h3 className="font-bold">Published timetable</h3>
        <ul className="mt-2 space-y-2 text-sm">
          {officialExams.map(row => <li key={row.id}>
            <p className="font-semibold">{row.title}{row.optional && <span className="font-normal text-secondary"> (option)</span>}</p>
            <p className="text-secondary"><time dateTime={row.date}>{date.format(new Date(row.date + "T12:00:00Z"))}</time> · {publishedSessionLabel(row)}{row.codes.length ? " · "+row.codes.join(" / ") : ""}{row.sourcePage&&<> · <DocumentLink className={external} href={row.sourceUrl}>Page {row.sourcePage}</DocumentLink></>}</p>
          </li>)}
        </ul>
        {checks.map(check=><p key={check.sha256} className="mt-2 text-xs text-secondary">Source checked <time dateTime={check.verifiedOn}>{date.format(new Date(check.verifiedOn+"T12:00:00Z"))}</time> · {check.revision}</p>)}
        <div className="mt-3 space-y-1 text-sm">{timetables.map((url, i) => <p key={url}><DocumentLink className={external} href={url}>Official timetable{timetables.length > 1 ? " " + (i + 1) : ""}</DocumentLink></p>)}</div>
      </div>}
      {currentMaterials.length > 0 && <div className={card}>
        <h3 className="font-bold">Formula and data sheets for upcoming exams</h3>
        <ul className="mt-2 space-y-2 text-sm">
          {currentMaterials.map(file => <li key={file.code + file.url}>
            <DocumentLink className={external} href={file.url}>{file.label}</DocumentLink>
            <p className="text-secondary">{file.sitting} · {file.code}</p>
          </li>)}
        </ul>
      </div>}
      {materials.length > 0 && <div className={card}>
        <h3 className="font-bold">Reference materials from past sittings</h3>
        <p className="mt-1 text-xs text-secondary">These were issued for the named past papers. Check what will be provided or allowed for your own sitting.</p>
        <ul className="mt-2 space-y-2 text-sm">
          {materials.map(file => <li key={file.code + file.url}>
            <DocumentLink className={external} href={file.url}>{file.label}</DocumentLink>
            <p className="text-secondary">{file.sitting} · {file.paper}{file.code ? " · " + file.code : ""}</p>
          </li>)}
        </ul>
      </div>}
      {briefs.length > 0 && <div className={card + " sm:col-span-2"}>
        <h3 className="font-bold">Equipment, coursework and practical requirements</h3>
        {briefs.map(brief => <details key={brief.id} className="mt-2 border-t border-[var(--surface-border)] pt-2">
          <summary className="min-h-10 cursor-pointer text-sm font-semibold">{brief.name} · {brief.code}</summary>
          <ul className="mb-2 space-y-2 text-sm text-secondary">{brief.requirements.map((item, i) => <li key={i}><strong className="text-foreground">{item.label}.</strong> {item.text}</li>)}</ul>
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">{brief.sources.map((source, i) => <li key={i}><DocumentLink className={external} href={source.href}>{source.label}</DocumentLink></li>)}</ul>
        </details>)}
      </div>}
    </div>
    <div className="pb-4" />
    </details>
  </section>;
}
