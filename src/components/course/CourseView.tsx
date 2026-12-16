"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { useStudyItem } from "@/components/study/useStudyItem";
import type { StudySubject } from "@/lib/studyWorkspace";

import { ChevronDown, Download, PlayCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { flattenCourseLessons, isCourseAttachmentUrl, toEmbedUrl, type Course } from "@/lib/course";

export function CourseView({
  course,
  locked = false,
  subjectName,
  boardName,
  studySubject,
}: {
  course: Course;
  locked?: boolean;
  subjectName: string;
  boardName: string;
  studySubject?: StudySubject;
}) {
  const flat = useMemo(() => flattenCourseLessons(course), [course]);
  const studyItems = useMemo(() => flat.map(x => ({ id: x.lesson.id, title: x.lesson.title })), [flat]);
  const [selected, setSelected] = useStudyItem(studyItems, studySubject);
  const [openTopics, setOpenTopics] = useState<Set<string>>(
    () => new Set(course.topics.map((t) => t.id)),
  );

  const current = flat[selected];

  function toggleTopic(id: string) {
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const embedUrl = toEmbedUrl(current?.lesson.videoUrl);
  const resources = current?.lesson.resources.filter(resource => isCourseAttachmentUrl(resource.url)) ?? [];

  return (
    <div className="mt-6 grid min-w-0 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(13rem,27%)]">
      {/* Topic → subtopic → lesson tree */}
      <aside aria-label="Course chapters" className="min-w-0 md:col-start-2 md:row-start-1 2xl:sticky 2xl:top-24 2xl:self-start">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Course chapters</h2>
        <div className="max-h-72 overflow-y-auto rounded-2xl border border-white/10 bg-white/5 p-2 md:max-h-[calc(100dvh-7rem)]">
          {!course.topics.length && <p className="p-3 text-sm text-secondary">{locked ? "Chapters are available to Gold members." : "No chapters published yet."}</p>}
          {course.topics.map((topic) => {
            const open = openTopics.has(topic.id);
            return (
              <div key={topic.id} className="mb-1 last:mb-0">
                <button
                  type="button"
                  onClick={() => toggleTopic(topic.id)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-foreground hover:bg-white/5 transition-colors"
                >
                  <span>{topic.title}</span>
                  <ChevronDown
                    className={`size-4 shrink-0 text-secondary transition-transform ${open ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                {open &&
                  topic.subtopics.map((subtopic) => (
                    <details key={subtopic.id} open={subtopic.id === current?.subtopic.id} className="mb-1 pl-2">
                      <summary className="cursor-pointer px-2 py-1 text-xs font-semibold text-secondary">
                        {subtopic.title}
                      </summary>
                      <ul className="space-y-0.5 border-l border-white/10 pl-2">
                        {subtopic.lessons.map((lesson) => {
                          const entry = flat.find((f) => f.lesson === lesson)!;
                          const isActive = entry.globalIndex === selected;
                          return (
                            <li key={lesson.id}>
                              <button
                                type="button"
                                onClick={() => setSelected(entry.globalIndex)}
                                aria-current={isActive ? "true" : undefined}
                                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                                  isActive
                                    ? "bg-accent/15 font-medium text-accent"
                                    : "text-secondary hover:bg-white/5 hover:text-foreground"
                                }`}
                              >
                                <PlayCircle
                                  className="size-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="truncate">{lesson.title}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                  ))}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Lesson pane */}
      <div className="min-w-0 md:col-start-1 md:row-start-1">
        {current ? <>
        <p className="text-xs font-semibold uppercase tracking-wider text-secondary/80">
          {current.topic.title} · {current.subtopic.title}
        </p>
        <h2 className="mt-1 text-2xl font-bold text-foreground">
          {current.lesson.title}
        </h2>
        <p className="mt-1 text-sm text-secondary">
          {boardName} {subjectName}
        </p>

        {embedUrl ? (
          <div
            className="mt-5 aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black"
          >
            <iframe
              src={embedUrl}
              title={current.lesson.title}
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-same-origin allow-scripts allow-presentation"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="mt-5 flex aspect-video w-full items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-sm text-secondary">
            Video coming soon for this lesson.
          </div>
        )}

        {current.lesson.description && (
          <p className="mt-4 text-sm leading-relaxed text-secondary">
            {current.lesson.description}
          </p>
        )}

        <div className="mt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-secondary">
            Worksheets, slides and lesson attachments
          </h3>
          {resources.length > 0 ? (
            <div className="mt-3 flex flex-col gap-2">
              {resources.map((res) => (
                <DocumentLink
                  key={res.label + res.url}
                  href={res.url}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  <span className="flex items-center gap-2">
                    <Download className="size-4" aria-hidden="true" />
                    {res.label}
                  </span>
                </DocumentLink>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-secondary">
              No resources for this lesson yet.
            </p>
          )}
        </div>
        </> : <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Full Course</p>
          <h2 className="mt-2 text-2xl font-bold">{locked ? "Recorded lessons with Gold" : "Lessons coming soon"}</h2>
          <p className="mt-2 text-sm text-secondary">{locked ? "Gold members can view the lessons and their attachments here." : "Recorded lessons, worksheets and slides will appear here once they’re published."}</p>
        </section>}
      </div>
    </div>
  );
}
