"use client";

import { ArrowLeft, BookOpen, CalendarPlus, ChevronDown, Download, ExternalLink, FileText, PlayCircle } from "lucide-react";
import Link from "next/link";
import { MathText } from "@/components/shared/MathText";
import { CourseRichContent } from "@/components/shared/CourseRichContent";
import { courseRichTextPlain, type CourseRichText } from "@/lib/courseRichText";
import { useEffect, useMemo, useRef, useState } from "react";
import { courseResourcePresentation, flattenCourseLessons, toEmbedUrl, type Course, type CourseResource, type CourseSubtopic, type CourseTopic } from "@/lib/course";
import type { CourseSyllabus, CourseSyllabusTopic } from "@/lib/courseTemplate";
import type { StudySubject } from "@/lib/studyWorkspace";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { TopicPracticePdfReader } from "@/components/topical/TopicPracticePdfReader";
import { useStudyItem } from "@/components/study/useStudyItem";
import { coursePlanRequestKey, parseCoursePlanRequest, type CoursePlanUnit } from "@/lib/coursePlan";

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
  if (!entries.length) return null;
  return (
    <section className="mt-6" aria-label="Course resources">
      <h3 className="text-lg font-semibold">Course resources</h3>
      <div className={panel+" mt-3 divide-y divide-[var(--surface-border)] overflow-hidden"}>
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
      </div>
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

function Objectives({ objectives, doc }: { objectives?: string[]; doc?: CourseRichText }) {
  const formatted=doc && !!courseRichTextPlain(doc);
  if (!formatted && !objectives?.length) return null;
  return <section className={panel+" mt-4 px-4 py-3"}>
    <h3 className="text-sm font-semibold">Learning objectives</h3>
    {formatted ? <CourseRichContent doc={doc} className="mt-2"/> : <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-secondary">
      {objectives?.map((objective,i)=><li key={i}><MathText text={objective}/></li>)}
    </ul>}
  </section>;
}

function SyllabusItems({topics}: {topics: readonly CourseSyllabusTopic[]}) {
  return <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-secondary">
    {topics.map((topic,index)=><li key={`${index}-${topic.title}`}><MathText text={topic.title}/>
      {topic.children.length > 0 && <SyllabusItems topics={topic.children}/>}
    </li>)}
  </ul>;
}

export function CourseView({
  course, locked = false, subjectName, boardName, studySubject, specificationPdf, syllabus, courseTitle, showRecordingStatus,
}: {
  course: Course; locked?: boolean; subjectName: string; boardName: string;
  studySubject?: StudySubject; specificationPdf?: string; syllabus?: CourseSyllabus; courseTitle?: string; showRecordingStatus?: boolean;
}) {
  const [planError,setPlanError]=useState("");
  const flat = useMemo(() => flattenCourseLessons(course), [course]);
  const chapters = useMemo(() => course.topics.flatMap(topic =>
    topic.subtopics.map(chapter => ({topic, chapter, itemId: `chapter:${topic.id}:${chapter.id}`}))), [course]);
  const studyItems = useMemo(() => [
    {id: "course-description", title: "Course Description"},
    ...flat.map(x => ({id: x.lesson.id, title: x.lesson.title})),
    ...chapters.map(({itemId, chapter}) => ({id: itemId, title: chapter.title})),
  ], [flat, chapters]);
  const [selected,setSelected] = useStudyItem(studyItems, studySubject);
  const [open, setOpen] = useState<Record<string,boolean>>({});
  const contentHeading = useRef<HTMLHeadingElement>(null);
  const shouldFocus = useRef(false);
  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    contentHeading.current?.focus();
  }, [selected]);
  const current = flat[selected - 1];
  const selectedChapter = chapters[selected - flat.length - 1];
  const courseName = courseTitle ?? [boardName,subjectName].filter(Boolean).join(" ");
  const totalLessons = flat.length;
  const embedUrl = toEmbedUrl(current?.lesson.videoUrl);
  const treeButton = "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-accent";
  const activeClass = " bg-accent/10 text-accent";
  const chapterPath = studySubject?.path;

  function addToPlan(topic:CourseTopic,chapter?:CourseSubtopic) {
    if(!studySubject)return;
    const chapterItem=(part:CourseSubtopic)=>`chapter:${topic.id}:${part.id}`;
    const units:CoursePlanUnit[]=chapter
      ? chapter.lessons.length ? chapter.lessons.map(lesson=>({key:`lesson:${topic.id}:${chapter.id}:${lesson.id}`,title:lesson.title,item:lesson.id}))
        : syllabus?.[chapter.id]?.length ? syllabus[chapter.id].map((part,index)=>({key:`topic:${topic.id}:${chapter.id}:${index}`,title:part.title,item:chapterItem(chapter)}))
          : [{key:chapterItem(chapter),title:chapter.title,item:chapterItem(chapter)}]
      : topic.subtopics.map(part=>({key:chapterItem(part),title:part.title,item:chapterItem(part)}));
    const title=chapter?`${topic.title} · ${chapter.title}`:topic.title;
    try {
      const payload=parseCoursePlanRequest(JSON.stringify({course:studySubject,title,units}));
      if(!payload)throw new Error("Invalid plan request");
      const id=crypto.randomUUID();
      const oldest=Object.keys(sessionStorage).filter(key=>key.startsWith("elevateu:course-plan-request:v1:"));
      oldest.slice(0,Math.max(0,oldest.length-11)).forEach(key=>sessionStorage.removeItem(key));
      sessionStorage.setItem(coursePlanRequestKey(id),JSON.stringify(payload));
      setPlanError("");
      window.location.assign("/hub?view=plan&coursePlan="+id+"#course-plan-draft");
    }catch{setPlanError("Couldn’t open this preview. Check that browser storage is allowed.");}
  }
  function planButton(topic:CourseTopic,chapter?:CourseSubtopic){
    return studySubject && <button type="button" className={action+" shrink-0"} onClick={()=>addToPlan(topic,chapter)}
      aria-label={"Add "+(chapter?"chapter":"section")+" to My Plan: "+(chapter?.title??topic.title)}>
      <CalendarPlus className="size-4 shrink-0" aria-hidden/>Add to My Plan
    </button>;
  }

  function expand(id: string, defaultValue: boolean) {
    setOpen(prev=>({...prev,[id]:!(prev[id] ?? defaultValue)}));
  }

  function navigateTo(index: number) {
    if (index === selected) {
      contentHeading.current?.focus();
      return;
    }
    shouldFocus.current = true;
    setSelected(index);
  }

  function selectLesson(index: number) {
    const entry = flat[index - 1];
    if (entry) setOpen(prev=>({...prev,[entry.topic.id]:true,[entry.subtopic.id]:true}));
    navigateTo(index);
  }

  function selectChapter(topicId: string, chapterId: string) {
    const chapterIndex = chapters.findIndex(({topic,chapter})=>topic.id===topicId&&chapter.id===chapterId);
    if (chapterIndex < 0) return;
    setOpen(prev=>({...prev,[topicId]:true,[chapterId]:true}));
    navigateTo(flat.length+chapterIndex+1);
  }

  return (
    <div className="mt-6 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,30%)]">
      <div id="course-main" className="min-w-0 lg:col-start-1 lg:row-start-1" aria-live="polite">
        {planError && <p role="status" className="mb-3 text-sm text-secondary">{planError}</p>}
        {current ? <>
          <button type="button" className={action+" mb-4"} onClick={()=>selectChapter(current.topic.id,current.subtopic.id)}>
            <ArrowLeft aria-hidden="true" className="size-4 shrink-0"/>Back to chapter
          </button>
          <p className={sectionLabel}>{current.topic.title} · {current.subtopic.title}</p>
          <h2 ref={contentHeading} tabIndex={-1} className="mt-2 scroll-mt-24 text-2xl font-bold focus-visible:outline-2 focus-visible:outline-accent"><MathText text={current.lesson.title}/></h2>
          <Objectives objectives={current.lesson.objectives} doc={current.lesson.richObjectives} />
          {current.lesson.richDescription && courseRichTextPlain(current.lesson.richDescription) ? <CourseRichContent doc={current.lesson.richDescription} className="mt-4"/>
            : current.lesson.description && <p className="mt-4 text-sm leading-relaxed text-secondary"><MathText text={current.lesson.description}/></p>}
          {embedUrl && <section className="mt-6" aria-label="Lesson video">
            <h3 className="text-lg font-semibold">Lesson video</h3>
            <div className="mt-3 aspect-video w-full overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-black">
              <iframe src={embedUrl} title={current.lesson.title+" video"} className="h-full w-full"
                loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
                sandbox="allow-same-origin allow-scripts allow-presentation"
                allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            </div>
          </section>}
          <LessonResources key={current.lesson.id} resources={current.lesson.resources}/>
        </> : selectedChapter ? <section className={panel+" p-5 sm:p-7"}>
          <p className={sectionLabel}>{selectedChapter.topic.title}</p>
          <h2 ref={contentHeading} tabIndex={-1} className="mt-2 scroll-mt-24 text-2xl font-bold focus-visible:outline-2 focus-visible:outline-accent"><MathText text={selectedChapter.chapter.title}/></h2>
          <div className="mt-3 flex flex-wrap gap-2">{planButton(selectedChapter.topic,selectedChapter.chapter)}</div>
          <Objectives doc={selectedChapter.chapter.richObjectives}/>
          {selectedChapter.chapter.lessons.length > 0 ? <>
            <h3 className="mt-5 text-sm font-semibold">Lessons</h3>
            <ol className="mt-2 grid gap-2">
              {selectedChapter.chapter.lessons.map(lesson=><li key={lesson.id}>
                <button type="button" className={action+" w-full justify-between py-2 text-left"} onClick={()=>selectLesson(flat.findIndex(entry=>entry.lesson===lesson)+1)}>
                  <span><MathText text={lesson.title}/></span><PlayCircle aria-hidden="true" className="size-5 shrink-0 text-accent"/>
                </button>
              </li>)}
            </ol>
          </> : syllabus?.[selectedChapter.chapter.id]?.length ? <section className="mt-5">
            <h3 className="text-sm font-semibold">Syllabus topics</h3>
            <SyllabusItems topics={syllabus[selectedChapter.chapter.id]} />
          </section> : <p className="mt-4 text-sm text-secondary">{locked?"Recorded lessons are available to Gold members.":"No lessons published yet."}</p>}
        </section> : <section className={panel+" p-5 sm:p-7"}>
          <h2 ref={contentHeading} tabIndex={-1} className="scroll-mt-24 text-2xl font-bold focus-visible:outline-2 focus-visible:outline-accent">Course Description</h2>
          {!!courseName && <h3 className="mt-3 text-lg font-semibold">{courseName}</h3>}
          {course.richDescription && courseRichTextPlain(course.richDescription) ? <CourseRichContent doc={course.richDescription} className="mt-2"/>
            : course.description && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-secondary"><MathText text={course.description}/></p>}
          {locked && <p className="mt-3 text-sm text-secondary">Gold members can watch recorded lessons and use their attachments here.</p>}
          {!locked && <p className="mt-3 text-sm font-semibold">{totalLessons>0 ? `${totalLessons} ${totalLessons===1 ? "lesson" : "lessons"}` : "No lessons published yet."}</p>}
          {showRecordingStatus && <p className="mt-2 text-sm text-secondary">Learning objectives and practice resources are available. Recordings aren’t published yet.</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            {flat.length > 0 && <button type="button" className={action+" border-accent text-accent"} onClick={()=>selectLesson(1)}>Start Lesson 1</button>}
            {specificationPdf ? <DocumentLink href={specificationPdf} documentType="pdf" className={action}>Specification</DocumentLink> : chapterPath &&
              <Link href={chapterPath+"#content-structure-heading"} className={action}>Specification</Link>}
            {chapterPath && <Link href={chapterPath+"#subject-resources"} className={action}>Subject resources</Link>}
          </div>
          {course.topics.length > 0 && <section aria-labelledby="suggested-scheme-of-work" className="mt-8 border-t border-[var(--surface-border)] pt-5">
            <h3 id="suggested-scheme-of-work" className="text-lg font-semibold">Suggested scheme of work</h3>
            <ol className="mt-3 divide-y divide-[var(--surface-border)] overflow-hidden rounded-xl border border-[var(--surface-border)]">
              {course.topics.map(topic=>{
                const count=topic.subtopics.reduce((sum,chapter)=>sum+chapter.lessons.length,0);
                return <li key={topic.id}>
                  <details className="group">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-3.5 py-2.5 text-sm font-semibold hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 flex-1">{topic.title}</span>
                      {count>0 && <span className="shrink-0 text-xs font-medium text-secondary">{count} {count===1?"lesson":"lessons"}</span>}
                      <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-secondary group-open:rotate-180"/>
                    </summary>
                    <div className="flex flex-wrap justify-end px-3.5 pb-2">{planButton(topic)}</div>
                    <ol aria-label={topic.title+" chapters"} className="divide-y divide-[var(--surface-border)] border-t border-[var(--surface-border)] px-3.5">
                      {topic.subtopics.map(chapter=><li key={chapter.id} className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-0 py-1">
                        <button type="button" aria-controls="course-main" className="flex min-h-11 min-w-0 grow items-center gap-3 py-2 text-left text-sm text-secondary hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                          onClick={()=>selectChapter(topic.id,chapter.id)}>
                          <span className="min-w-0 flex-1 break-words"><MathText text={chapter.title}/></span>
                          {chapter.lessons.length > 0 && <span className="shrink-0 text-xs">{chapter.lessons.length} {chapter.lessons.length===1?"lesson":"lessons"}</span>}
                        </button>
                        {planButton(topic,chapter)}
                      </li>)}
                    </ol>
                  </details>
                </li>;
              })}
            </ol>
          </section>}
        </section>}
      </div>
      <aside aria-label="Course chapters" className="min-w-0 lg:col-start-2 lg:row-start-1 xl:sticky xl:top-24 xl:self-start">
        <h2 className="mb-3 text-sm font-semibold">Course chapters</h2>
        <div className={panel+" max-h-80 overflow-y-auto p-2 lg:max-h-[calc(100dvh-10rem)]"}>
          <button type="button" aria-current={selected===0?"true":undefined} className={treeButton+(selected===0?activeClass:"")} onClick={()=>navigateTo(0)}>
            <span className="flex items-center gap-2"><BookOpen aria-hidden="true" className="size-4 shrink-0"/>Course Description</span>
          </button>
          {course.topics.length ? <ul className="mt-1 space-y-1">{course.topics.map(topic=>{
            const active=topic.id===(current?.topic.id ?? selectedChapter?.topic.id);
            const sectionOpen=open[topic.id] ?? active;
            return <li key={topic.id} className="border-t border-[var(--surface-border)] pt-1">
              <button type="button" aria-expanded={sectionOpen} className={treeButton} onClick={()=>expand(topic.id,active)}>
                <span>{topic.title}</span><ChevronDown aria-hidden="true" className={"size-4 shrink-0 "+(sectionOpen?"rotate-180":"")}/>
              </button>
              {sectionOpen && <ul className="ml-3 space-y-1 border-l border-[var(--surface-border)] pl-2">{topic.subtopics.map(chapter=>{
                const chapterSelected=chapter===selectedChapter?.chapter;
                const active=chapterSelected || chapter===current?.subtopic;
                const chapterOpen=open[chapter.id] ?? active;
                return <li key={chapter.id}>
                  <div className="flex items-stretch gap-1">
                    <button type="button" aria-current={chapterSelected?"true":undefined} aria-controls="course-main"
                      className={treeButton+" min-w-0 flex-1"+(active?activeClass:" text-secondary")}
                      onClick={()=>selectChapter(topic.id,chapter.id)}>
                      <span><MathText text={chapter.title}/></span>
                    </button>
                    {chapter.lessons.length > 0 && <button type="button" aria-expanded={chapterOpen}
                      aria-label={`${chapterOpen ? "Hide" : "Show"} lessons for ${chapter.title}`}
                      className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-lg text-secondary hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-accent"
                      onClick={()=>expand(chapter.id,active)}>
                      <ChevronDown aria-hidden="true" className={"size-4 "+(chapterOpen?"rotate-180":"")}/>
                    </button>}
                  </div>
                  {chapterOpen && chapter.lessons.length > 0 && <div className="ml-3 border-l border-[var(--surface-border)] px-2 pb-1">
                    <ul>{chapter.lessons.map(lesson=>{
                      const at=flat.findIndex(entry=>entry.lesson===lesson)+1;
                      return <li key={lesson.id}><button type="button" onClick={()=>selectLesson(at)} aria-current={at===selected?"true":undefined}
                        className={treeButton+(at===selected?activeClass:" text-secondary")}>
                        <span className="flex items-center gap-2"><PlayCircle aria-hidden="true" className="size-4 shrink-0"/><MathText text={lesson.title}/></span>
                      </button></li>;
                    })}</ul>
                  </div>}
                </li>;
              })}</ul>}
            </li>;
          })}</ul> : <p className="p-3 text-sm text-secondary">Course outline not available.</p>}
        </div>
      </aside>
    </div>
  );
}
