import { DocumentLink } from "@/components/shared/DocumentLink";
import { ListChecks } from "lucide-react";
import type { BoardExam } from "@/lib/examRunway";
import { confidenceKey, confidenceOptions, nextTopic, topicsForPaper, type Confidence, type Ratings } from "@/lib/topicReadiness";

export function TopicReadiness({exam, ratings, setRating}:{
  exam:BoardExam; ratings:Ratings; setRating:(key:string, value:Confidence|"")=>void;
}) {
  const topics=topicsForPaper(exam);
  if (!topics) return null;
  const checked=topics.groups.filter(([id])=>ratings[confidenceKey(exam.subjectPath,id)]==="confident").length;
  const next=nextTopic(exam,ratings);
  return <details className="mt-3 border-t border-[var(--surface-border)] pt-1">
    <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 text-sm font-semibold">
      <ListChecks className="size-4 text-accent" aria-hidden="true" /> Topic confidence
      <span className="text-xs font-normal text-secondary">{checked} of {topics.groups.length} confident</span>
    </summary>
    <div className="space-y-3 pb-3">
      <p className="text-xs text-secondary">{topics.scope} <DocumentLink href={topics.source} className="font-semibold text-accent underline">See assessment scope</DocumentLink></p>
      <ul className="grid gap-1.5">
        {topics.groups.map(([id,label,examples])=>{
          const key=confidenceKey(exam.subjectPath,id);
          return <li key={id}>
            <label className="grid min-h-11 items-center gap-1 rounded-xl border border-[var(--surface-border)] px-3 py-2 text-sm sm:grid-cols-[1fr_10rem] sm:gap-3">
              <span><strong>{label}</strong>{examples && <span className="block text-xs text-secondary">{examples}</span>}</span>
              <select aria-label={label+" confidence"} value={ratings[key]??""} onChange={e=>setRating(key,e.target.value as Confidence|"")} className="min-h-11 w-full min-w-0 rounded-lg border border-[var(--surface-border-strong)] bg-primary px-2 text-base sm:text-sm">
                <option value="">Not rated</option>{confidenceOptions.map(([value,text])=><option key={value} value={value}>{text}</option>)}
              </select>
            </label>
          </li>;
        })}
      </ul>
      <p role="status" className="rounded-xl bg-[var(--surface-strong)] px-3 py-2 text-xs text-secondary">
        <strong className="text-foreground">Suggested next step: </strong>
        {next?`Spend 25 minutes on ${next[1]}, then try related past-paper questions.`:"Try a full timed paper to check how your confidence holds up under exam conditions."}
      </p>
    </div>
  </details>;
}
