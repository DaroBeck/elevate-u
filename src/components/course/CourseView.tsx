"use client";

import { BookOpen, ChevronDown, Download, ExternalLink, FileText, PlayCircle } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { courseResourcePresentation, flattenCourseLessons, toEmbedUrl, type Course, type CourseResource } from "@/lib/course";
import type { StudySubject } from "@/lib/studyWorkspace";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { TopicPracticePdfReader } from "@/components/topical/TopicPracticePdfReader";
import { useStudyItem } from "@/components/study/useStudyItem";

const panel = "rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]";
const action = "inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const sectionLabel = "text-xs font-semibold uppercase tracking-wider text-secondary";

function LessonResources({ resources }: { resources: CourseResource[] }) {
  const [selected, setSelected] = useState(-1);
  const entries = resources.flatMap(resource => {
    const presentation = courseResourcePresentation(resource);
    return presentation ? [{resource,...presentation}] : [];
  });
  const current = entries[selected];
  return (
    <section className="mt-6" aria-label="Course resources">
      <h3 className="text-lg font-semibold">Course resources</h3>
      <p className="mt-1 text-sm text-secondary">Open a worksheet or slides here and download a copy if you need one.</p>
      {entries.length ? <div className={panel+" mt-3 divide-y divide-[var(--surface-border)] overflow-hidden"}>
        {entries.map((entry,index) => <div key={entry.resource.url+index} className="flex flex-wrap items-center justify-between gap-2 p-3">
          {entry.embed ? <button type="button" aria-expanded={index===selected} aria-controls="course-resource-preview" className={action+(index===selected?" border-accent text-accent":"")} onClick={() => setSelected(current && index===selected ? -1 : index)}>
            <FileText aria-hidden="true" className="size-4 shrink-0"/>{entry.resource.label}
          </button> : entry.href ? <DocumentLink href={entry.href} className={action}>
            <ExternalLink aria-hidden="true" className="size-4 shrink-0"/>{entry.resource.label}
          </DocumentLink> : <span className="py-2 text-sm font-medium">{entry.resource.label}</span>}
          {entry.download && <a href={entry.download} download aria-label={`Download ${entry.resource.label}`} className={action}>
            <Download aria-hidden="true" className="size-4 shrink-0"/>Download
          </a>}
        </div>)}
      </div> : <p className="mt-2 text-sm text-secondary">No attachments for this lesson yet.</p>}
      <div id="course-resource-preview">
        {current?.embed && <div className={panel+" mt-4 overflow-hidden"}>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
            <h4 className="text-sm font-semibold">{current.resource.label}</h4>
            <DocumentLink href={current.embed} documentType={current.pdf?"pdf":undefined} className={action}>
              {current.pdf ? "Open PDF separately" : "Open slides"}
            </DocumentLink>
          </div>
          {current.pdf && current.embed.startsWith("/") ?
            <TopicPracticePdfReader key={current.embed} href={current.embed} label={current.resource.label}/>
            : <iframe key={current.embed} src={current.embed} title={current.resource.label} className="h-[62dvh] min-h-72 w-full border-0 bg-[var(--surface-strong)]" referrerPolicy="no-referrer" loading="lazy" />}
        </div>}
      </div>
    </section>
  );
}

function Objectives({ objectives }: { objectives?: string[] }) {
  if (!objectives?.length) return null;
  return <section className={panel+" mt-4 px-4 py-3"}>
    <h3 className="text-sm font-semibold">Learning objectives</h3>
    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-secondary">
      {objectives.map((objective,i)=><li key={i}>{objective}</li>)}
    </ul>
  </section>;
}

export function CourseView({
  course, locked = false, subjectName, boardName, studySubject, preview = false, specificationPdf,
}: {
  course: Course; locked?: boolean; subjectName: string; boardName: string;
  studySubject?: StudySubject; preview?: boolean; specificationPdf?: string;
}) {
  const flat = useMemo(() => flattenCourseLessons(course), [course]);
  const studyItems = useMemo(() => [
    {id: "course-description", title: "Course Description"},
    ...flat.map(x => ({id: x.lesson.id, title: x.lesson.title})),
  ], [flat]);
  const [selected,setSelected] = useStudyItem(studyItems, studySubject);
  const [open, setOpen] = useState<Record<string,boolean>>({});
  const current = flat[selected - 1];
  const courseName = preview ? "OCR FSMQ Additional Maths" : [boardName,subjectName].filter(Boolean).join(" ");
  const embedUrl = toEmbedUrl(current?.lesson.videoUrl);
  const treeButton = "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-accent";
  const activeClass = " bg-accent/10 text-accent";
  const chapterPath = studySubject?.path;

  function expand(id: string, defaultValue: boolean) {
    setOpen(prev=>({...prev,[id]:!(prev[id] ?? defaultValue)}));
  }

  function selectLesson(index: number) {
    const entry = flat[index - 1];
    if (entry) setOpen(prev=>({...prev,[entry.topic.id]:true,[entry.subtopic.id]:true}));
    setSelected(index);
  }

  return (
    <div className="mt-6 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,30%)]">
      <aside aria-label="Course chapters" className="min-w-0 lg:col-start-2 lg:row-start-1 xl:sticky xl:top-24 xl:self-start">
        <h2 className="mb-3 text-sm font-semibold">Course chapters</h2>
        <div className={panel+" max-h-80 overflow-y-auto p-2 lg:max-h-[calc(100dvh-10rem)]"}>
          <button type="button" aria-current={selected===0?"true":undefined} className={treeButton+(selected===0?activeClass:"")} onClick={()=>setSelected(0)}>
            <span className="flex items-center gap-2"><BookOpen aria-hidden="true" className="size-4 shrink-0"/>Course Description</span>
          </button>
          {course.topics.length ? <ul className="mt-1 space-y-1">{course.topics.map(topic=>{
            const active=topic.id===current?.topic.id;
            const sectionOpen=open[topic.id] ?? active;
            return <li key={topic.id} className="border-t border-[var(--surface-border)] pt-1">
              <button type="button" aria-expanded={sectionOpen} className={treeButton} onClick={()=>expand(topic.id,active)}>
                <span>{topic.title}</span><ChevronDown aria-hidden="true" className={"size-4 shrink-0 "+(sectionOpen?"rotate-180":"")}/>
              </button>
              {sectionOpen && <ul className="ml-3 space-y-1 border-l border-[var(--surface-border)] pl-2">{topic.subtopics.map(chapter=>{
                const active=chapter.id===current?.subtopic.id;
                const chapterOpen=open[chapter.id] ?? active;
                return <li key={chapter.id}>
                  <button type="button" aria-expanded={chapterOpen} className={treeButton+" text-secondary"} onClick={()=>expand(chapter.id,active)}>
                    <span>{chapter.title}</span><ChevronDown aria-hidden="true" className={"size-4 shrink-0 "+(chapterOpen?"rotate-180":"")}/>
                  </button>
                  {chapterOpen && <div className="ml-3 border-l border-[var(--surface-border)] px-2 pb-1">
                    {chapter.objectives?.length ? <details className="px-2 py-1.5 text-xs text-secondary">
                      <summary className="cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-accent">Chapter objectives</summary>
                      <ul className="mt-2 list-disc space-y-1 pl-4">{chapter.objectives.map((value,i)=><li key={i}>{value}</li>)}</ul>
                    </details> : null}
                    {chapter.lessons.length ? <ul>{chapter.lessons.map(lesson=>{
                      const at=flat.findIndex(entry=>entry.lesson===lesson)+1;
                      return <li key={lesson.id}><button type="button" onClick={()=>selectLesson(at)} aria-current={at===selected?"true":undefined}
                        className={treeButton+(at===selected?activeClass:" text-secondary")}>
                        <span className="flex items-center gap-2"><PlayCircle aria-hidden="true" className="size-4 shrink-0"/>{lesson.title}</span>
                      </button></li>;
                    })}</ul> : <p className="px-2 py-2 text-xs text-secondary">{preview?"No lessons in this preview.":"Lessons not published yet."}</p>}
                  </div>}
                </li>;
              })}</ul>}
            </li>;
          })}</ul> : <p className="p-3 text-sm text-secondary">{locked ? "Chapters are available to Gold members." : "No chapters published yet."}</p>}
        </div>
      </aside>

      <div className="min-w-0 lg:col-start-1 lg:row-start-1" aria-live="polite">
        {current ? <>
          <p className={sectionLabel}>{current.topic.title} · {current.subtopic.title}</p>
          <h2 className="mt-2 text-2xl font-bold">{current.lesson.title}</h2>
          <Objectives objectives={current.lesson.objectives} />
          {current.lesson.description && <p className="mt-4 text-sm leading-relaxed text-secondary">{current.lesson.description}</p>}
          <section className="mt-6" aria-label="Lesson video">
            <h3 className="text-lg font-semibold">Lesson video</h3>
            {embedUrl ? (
              <div className="mt-3 aspect-video w-full overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-black">
                <iframe src={embedUrl} title={current.lesson.title+" video"} className="h-full w-full"
                  loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-same-origin allow-scripts allow-presentation"
                  allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
              </div>
            ) : <div className={panel+" mt-3 flex min-h-36 flex-col items-center justify-center gap-2 px-4 py-6 text-center"}>
              <PlayCircle aria-hidden="true" className="size-7 text-accent"/>
              <p className="text-sm font-semibold">{preview?"No recording in this preview":"Video not published yet"}</p>
              <p className="text-xs text-secondary">Lesson recordings play here when available.</p>
            </div>}
          </section>
          <LessonResources key={current.lesson.id} resources={current.lesson.resources}/>
        </> : <section className={panel+" p-5 sm:p-7"}>
          <p className={sectionLabel}>{preview?"Course preview · OCR 6993":"Full Course"}</p>
          <h2 className="mt-2 text-2xl font-bold">Course Description</h2>
          {!!courseName && <h3 className="mt-3 text-lg font-semibold">{courseName}</h3>}
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-secondary">{course.description ??
            (locked ? "Gold members can watch recorded lessons and use their attachments here." :
              flat.length ? "Choose a chapter and lesson to work through in your own time. Each lesson can include a recording and resources to practise with." :
                "Recorded lessons, worksheets and slides will appear here once they’re published.")}</p>
          {preview && <p className="mt-3 text-sm text-secondary">The outline shows all six sections and 16 chapters. Only Chapter 1 contains sample lessons.</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            {preview && flat[0] && <button type="button" className={action+" border-accent text-accent"} onClick={()=>selectLesson(1)}>Start Lesson 1</button>}
            {specificationPdf && <DocumentLink href={specificationPdf} documentType="pdf" className={action}>Official OCR specification</DocumentLink>}
            {chapterPath && <Link href={chapterPath+"#content-structure-heading"} className={action}>Specification and subject resources</Link>}
          </div>
        </section>}
      </div>
    </div>
  );
}
