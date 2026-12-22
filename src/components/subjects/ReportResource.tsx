"use client";

import { Flag } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { reportResource, type ResourceReportTarget, type ResourceReportResult } from "@/app/resource-report/actions";

const fieldStyle = "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-base sm:text-sm text-foreground focus-visible:outline-2 focus-visible:outline-accent";
const sections = [["learning-checklist", "Learning Checklist"], ["specification", "Specification or syllabus"], ["overview", "Course overview"], ["past-papers", "Past papers or mark schemes"], ["grade-boundaries", "Grade boundaries"], ["revision-notes", "Revision notes"], ["question-bank", "Question Bank"], ["topic-practice", "Topic Practice"],["blurt-mode","Blurt Mode"],["topic-frequency","Topic Frequency Heatmap"], ["subject-mastery", "Subject mastery"], ["flashcards", "Flashcards"], ["mindmaps", "Mindmaps"], ["mock-papers", "Mock papers"], ["solved-papers-model-answers", "Solved papers or model answers"], ["full-course", "Full course"]] as const;

export function ReportResource({ target, initialItem = "", initialKind = "", initialDocument = "", initialDetails = "", inline = false, documents, acceptingSubmissions = true }: { target: ResourceReportTarget; initialItem?: string; initialKind?: "" | "missing" | "broken"; initialDocument?: string; initialDetails?: string; inline?: boolean; documents?: readonly {field:string;label:string}[]; acceptingSubmissions?: boolean }) {
  const [state, action, pending] = useActionState(reportResource.bind(null, target), null as ResourceReportResult);
  const [resource, setResource] = useState("");
  const [kind, setKind] = useState(initialKind);
  const [item, setItem] = useState(initialItem);
  const [details, setDetails] = useState(initialDetails);
  const disclosure = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (inline || initialItem) return;
    const openFromLink = () => { if (window.location.hash === "#report-resource" && disclosure.current) disclosure.current.open = true; };
    openFromLink();
    window.addEventListener("hashchange", openFromLink);
    return () => window.removeEventListener("hashchange", openFromLink);
  }, [inline, initialItem]);
  const fields = !acceptingSubmissions ? <p className="pb-3 text-sm text-secondary">Reports aren’t available right now. Please keep a note of the link and try again later.</p> : state?.ok ? <p role="status" className="pb-3 text-foreground">Thanks. Your report was saved for the ElevateU team.</p> : (
        <form action={action} className="grid gap-3 pb-3">
          <p className="text-sm text-secondary">No account needed. The course is included automatically. Don’t include personal information.</p>
          {target.section && <p className="text-sm"><strong>Resource:</strong> {sections.find(([id]) => id === target.section)?.[1] ?? target.section.replaceAll("-", " ")}</p>}
          {!target.section && <label className="grid gap-1">Resource
            <select name="resource" required className={fieldStyle} value={resource} onChange={event => setResource(event.target.value)}>
              <option value="">Choose a resource</option>
              {sections.map(([slug,label]) => <option key={slug} value={slug}>{label}</option>)}
            </select>
          </label>}
          <label className="grid gap-1">What’s wrong?
            <select name="kind" required className={fieldStyle} value={kind} onChange={event => setKind(event.target.value as typeof kind)}>
              <option value="">Choose an issue</option><option value="missing">A resource is missing</option><option value="broken">A link or file is broken</option>
            </select>
          </label>
          {documents?.length ? <label className="grid gap-1">Which file? (optional)
            <select name="document" defaultValue={initialDocument} className={fieldStyle}>
              <option value="">Whole paper or not sure</option>
              {documents.map(doc=><option key={doc.field} value={doc.field}>{doc.label}</option>)}
            </select>
          </label> : null}
          <label className="grid gap-1">Document or exam sitting (optional)
            <input name="item" maxLength={120} placeholder="e.g. June 2025 Paper 2 mark scheme" value={item} onChange={event => setItem(event.target.value)} className={fieldStyle} />
          </label>
          <label className="grid gap-1">Details
            <textarea name="details" required minLength={8} maxLength={1000} rows={3} value={details} onChange={event => setDetails(event.target.value)} className={fieldStyle} />
          </label>
          <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          {state && !state.ok && <p role="alert" className="text-sm text-red-300">{state.error}</p>}
          <button type="submit" disabled={pending} className="min-h-11 justify-self-start rounded-full bg-accent px-4 py-2 font-semibold text-white disabled:opacity-50">{pending ? "Saving…" : "Send report"}</button>
        </form>
      );
  if (inline) return fields;
  return (
    <details ref={disclosure} id={initialItem ? undefined : "report-resource"} className="mt-4 scroll-mt-32 w-full max-w-lg rounded-lg border border-white/10 bg-white/5 px-3 text-sm">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-2 font-semibold text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <Flag className="size-4 shrink-0" aria-hidden="true" /> Report a missing or broken resource
      </summary>
      {fields}
    </details>
  );
}
