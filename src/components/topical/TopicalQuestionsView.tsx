"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { useStudyItem } from "@/components/study/useStudyItem";
import type { StudySubject } from "@/lib/studyWorkspace";

import {
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileText,
  PlayCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  flattenTqSubtopics,
  type TopicalQuestions,
  type TqSet,
} from "@/lib/topicalQuestions";

export function TopicalQuestionsView({
  data,
  subjectName,
  boardName,
  studySubject,
  label,
  emptyMessage,
}: {
  data: TopicalQuestions;
  subjectName: string;
  boardName: string;
  studySubject?: StudySubject;
  label: string;
  emptyMessage: string;
}) {
  const flat = useMemo(() => flattenTqSubtopics(data), [data]);
  const studyItems = useMemo(() => flat.map(x => ({ id: x.topic.id + "/" + x.sub.id, title: x.sub.title })), [flat]);
  const [selected, setSelected] = useStudyItem(studyItems, studySubject);
  const [openTopics, setOpenTopics] = useState<Set<string>>(
    () => new Set(data.topics.map((t) => t.id)),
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
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* Topic / subtopic tree */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
          {data.topics.map((topic) => {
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
                {open && (
                  <ul className="mb-2 mt-0.5 space-y-0.5 border-l border-white/10 pl-2">
                    {topic.subtopics.map((sub) => {
                      const entry = flat.find((f) => f.sub === sub)!;
                      const isActive = entry.globalIndex === selected;
                      return (
                        <li key={sub.id}>
                          <button
                            type="button"
                            onClick={() => setSelected(entry.globalIndex)}
                            className={`w-full truncate rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                              isActive
                                ? "bg-accent/15 font-medium text-accent"
                                : "text-secondary hover:bg-white/5 hover:text-foreground"
                            }`}
                          >
                            {sub.title}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Question sets pane */}
      <div>
        <h2 className="text-2xl font-bold text-foreground">
          {current.sub.title}
        </h2>
        <p className="mt-1 text-sm text-secondary">
          {boardName} {subjectName} · {label}
        </p>

        {(() => {
          const currentSets = current.sub.sets.filter((s) => !s.legacy);
          const legacySets = current.sub.sets.filter((s) => s.legacy);
          if (current.sub.sets.length === 0) {
            return (
              <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center text-sm text-secondary">
                Questions for this subtopic are coming soon.
              </div>
            );
          }
          return (
            <>
              {currentSets.length > 0 && (
                <div className="mt-5 space-y-3">
                  {currentSets.map((set) => (
                    <SetRow key={set.id} set={set} />
                  ))}
                </div>
              )}
              {legacySets.length > 0 && (
                <div className="mt-10">
                  <h3 className="text-lg font-bold text-foreground">
                    Legacy / Old Specification
                  </h3>
                  <p className="mt-1 text-sm text-secondary">
                    From a withdrawn specification — useful for extra practice
                    but may not match the current course.
                  </p>
                  <div className="mt-3 space-y-3">
                    {legacySets.map((set) => (
                      <SetRow key={set.id} set={set} />
                    ))}
                  </div>
                </div>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}

function SetRow({ set }: { set: TqSet }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 transition-colors hover:border-white/20 sm:flex-row sm:items-center sm:justify-between">
      <p className="font-semibold text-foreground">{set.name || "Questions"}</p>
      <div className="flex flex-wrap items-center gap-2">
        <ResourceLink href={set.questionPaper} icon={FileText} primary>
          Question Paper
        </ResourceLink>
        <ResourceLink href={set.markScheme} icon={ClipboardList}>
          Mark Scheme
        </ResourceLink>
        <ResourceLink href={set.modelAnswers} icon={CheckCircle2}>
          Model Answers
        </ResourceLink>
        <ResourceLink href={set.videoUrl} icon={PlayCircle}>
          Video Walkthrough
        </ResourceLink>
      </div>
    </div>
  );
}

function ResourceLink({
  href,
  icon: Icon,
  primary = false,
  children,
}: {
  href?: string;
  icon: typeof FileText;
  primary?: boolean;
  children: React.ReactNode;
}) {
  if (!href) return null;
  return (
    <DocumentLink
      href={href}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
        primary
          ? "bg-accent/15 text-accent hover:bg-accent/25"
          : "border border-white/15 text-secondary hover:border-accent hover:text-accent"
      }`}
    >
      <Icon className="size-4" aria-hidden="true" />
      {children}
    </DocumentLink>
  );
}
