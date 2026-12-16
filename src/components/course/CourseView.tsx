"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { useStudyItem } from "@/components/study/useStudyItem";
import type { StudySubject } from "@/lib/studyWorkspace";

import { ChevronDown, Download, PlayCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { flattenCourseLessons, toEmbedUrl, type Course } from "@/lib/course";

export function CourseView({
  course,
  subjectName,
  boardName,
  studySubject,
}: {
  course: Course;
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

  if (flat.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
        <p className="text-sm text-secondary">
          The course for this subject is being built — check back soon.
        </p>
      </div>
    );
  }

  const embedUrl = toEmbedUrl(current.lesson.videoUrl);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
      {/* Topic → subtopic → lesson tree */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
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
                    <div key={subtopic.id} className="mb-1 pl-2">
                      <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-secondary/80">
                        {subtopic.title}
                      </p>
                      <ul className="space-y-0.5 border-l border-white/10 pl-2">
                        {subtopic.lessons.map((lesson) => {
                          const entry = flat.find((f) => f.lesson === lesson)!;
                          const isActive = entry.globalIndex === selected;
                          return (
                            <li key={lesson.id}>
                              <button
                                type="button"
                                onClick={() => setSelected(entry.globalIndex)}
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
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Lesson pane */}
      <div>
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
            onContextMenu={(e) => e.preventDefault()}
          >
            <iframe
              src={embedUrl}
              title={current.lesson.title}
              className="h-full w-full"
              loading="lazy"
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
            Resources
          </h3>
          {current.lesson.resources.length > 0 ? (
            <div className="mt-3 flex flex-col gap-2">
              {current.lesson.resources.map((res) => (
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
      </div>
    </div>
  );
}
