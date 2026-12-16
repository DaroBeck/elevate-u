import { DocumentLink } from "@/components/shared/DocumentLink";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ElevatePrintDocument } from "@/components/subjects/ElevatePrintDocument";
import { ContentBlocks } from "@/components/subjects/ContentBlocks";
import { getCourseOverview } from "@/lib/courseOverview";
import { getContentOverviewBlocks } from "@/lib/contentOverviewStore";
import { hasContentBlock } from "@/lib/resourceAvailability";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";

type Props = {
  params: Promise<{ level: string; subject: string; board: string }>;
  searchParams: Promise<{ variant?: string | string[] }>;
};
export const metadata: Metadata = { title: "Print Course Overview | ElevateU", robots: { index: false, follow: true } };

export default async function PrintableOverview({ params, searchParams }: Props) {
  const [{ level, subject, board }, { variant }] = await Promise.all([params, searchParams]);
  if (!Object.hasOwn(levelLabels, level)) notFound();
  const courseLevel = level as Level;
  const name = resolveSubjectForLevel(courseLevel, subject);
  if (!name) notFound();
  const boardName = examBoardsFor(courseLevel, name).find(b => b.code === board)?.name;
  if (!boardName) notFound();
  const variants = getCourseOverview(level, subject, board) ?? [];
  const selected = typeof variant === "string" ? variants.find(v => v.id === variant) : undefined;
  const visible = selected ? [selected] : variants;
  const blocks = (await getContentOverviewBlocks(level, subject, board)).filter(hasContentBlock);
  if (!visible.length && !blocks.length) notFound();
  const backHref = `/${level}/${subject}/${board}?overview=1`;
  return <ElevatePrintDocument title={name + " · Course Overview"} eyebrow={[levelLabels[courseLevel], boardName].join(" · ")} backHref={backHref} backLabel="Back to Course Overview">
    <div className="space-y-6 leading-relaxed">
      {visible.map(course => {
        const assessmentNames = new Map(course.assessments.map(a => [a.id, a.label]));
        return <section key={course.id} aria-label={course.name + " " + course.code} className="space-y-3">
          <header>
            <h2 className="text-xl font-bold">{course.name} <span className="text-base">· {course.code}</span></h2>
            <p>{course.summary}</p>
          </header>
          {course.assessments.length > 0 && <div>
            <h3 className="font-bold">Assessment at a glance</h3>
            <ul className="mt-1 space-y-1.5">
              {course.assessments.map(a => <li key={a.id} data-print-keep className="border-b border-current/15 pb-1">
                <p className="font-semibold">{[a.label, a.code, a.minutes ? a.minutes + " minutes" : null, a.marks ? a.marks + " marks" : null, a.weight].filter(Boolean).join(" · ")}</p>
                <p>{a.summary}</p>
              </li>)}
            </ul>
          </div>}
          {!!course.topics?.length && <div>
            <h3 className="font-bold">Topics and where they’re assessed</h3>
            {course.topicNote && <p>{course.topicNote}</p>}
            <ul className="mt-1 space-y-1.5">
              {course.topics.map((topic, i) => <li key={i} data-print-keep>
                <p className="font-semibold">{[topic.number, topic.title, topic.assessedIn.map(id => assessmentNames.get(id) ?? id).join(", ")].filter(Boolean).join(" · ")}</p>
                {topic.note && <p>{topic.note}</p>}
                {!!topic.subtopics?.length && <ul className="ml-5 list-disc">{topic.subtopics.map((item, j) => <li key={j}>{item}</li>)}</ul>}
              </li>)}
            </ul>
          </div>}
          {!!course.options?.length && <div>
            <h3 className="font-bold">Topic options</h3>
            {course.options.map((group, i) => <section key={i} className="mt-1">
              <h4 className="font-semibold">{group.label}</h4>
              <p>{group.intro}</p>
              <ul className="ml-5 list-disc">{group.choices.map((choice, j) => <li key={j}>{choice.code} · {choice.title}{choice.british && " (British option)"}</li>)}</ul>
            </section>)}
          </div>}
          {course.requirements.length > 0 && <div>
            <h3 className="font-bold">Coursework, practicals and other requirements</h3>
            <ul className="space-y-1.5">{course.requirements.map((r, i) => <li key={i} className="mt-1">
              <p><strong>{r.label}.</strong> {r.text}</p>
              {!!r.items?.length && <ul className="ml-5 list-disc">{r.items.map((item, j) => <li key={j}>{item.text}{item.assessedIn && " · " + item.assessedIn}</li>)}</ul>}
            </li>)}</ul>
          </div>}
          {course.sources.length > 0 && <div>
            <h3 className="font-bold">Official exam board sources</h3>
            <ul className="ml-5 list-disc">{course.sources.map((source, i) => <li key={i}><DocumentLink href={source.href}>{source.label}</DocumentLink></li>)}</ul>
          </div>}
        </section>;
      })}
      {blocks.length > 0 && <section aria-label="Additional course information"><ContentBlocks blocks={blocks} /></section>}
    </div>
  </ElevatePrintDocument>;
}
