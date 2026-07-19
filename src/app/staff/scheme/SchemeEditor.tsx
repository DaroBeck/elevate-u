"use client";

import { ChevronDown, ChevronUp, Plus, Redo2, Undo2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { makeSubtopic, makeTopic, type RnTopic } from "@/lib/revisionNotes";
import { useUndoRedo } from "@/lib/useUndoRedo";
import { saveSchemeAndSync } from "./actions";

const field =
  "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none";

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

// One editor for the whole scheme of work. Editing here rewrites Revision Notes
// (the master) and merges the outline into Subject Mastery, Course and Topical
// Questions — so topics only get typed once.
export function SchemeEditor({
  level,
  subjectSlug,
  boardCode,
  initialTopics,
}: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  initialTopics: RnTopic[];
}) {
  const {
    state: topics,
    set: setTopics,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useUndoRedo<RnTopic[]>(
    initialTopics.length > 0 ? initialTopics : [makeTopic()],
  );
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  function patchTopic(id: string, title: string) {
    setTopics((ts) => ts.map((t) => (t.id === id ? { ...t, title } : t)));
  }
  function patchSub(topicId: string, subId: string, title: string) {
    setTopics((ts) =>
      ts.map((t) =>
        t.id === topicId
          ? {
              ...t,
              subtopics: t.subtopics.map((s) =>
                s.id === subId ? { ...s, title } : s,
              ),
            }
          : t,
      ),
    );
  }

  function save() {
    setStatus(null);
    startTransition(async () => {
      const res = await saveSchemeAndSync({
        level,
        subjectSlug,
        boardCode,
        topics,
      });
      setStatus(res);
    });
  }

  const historyBtn =
    "inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-sm font-semibold text-secondary transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/15 disabled:hover:text-secondary";

  return (
    <div className="mt-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className={historyBtn}
        >
          <Undo2 className="size-4" aria-hidden="true" />
          Undo
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          className={historyBtn}
        >
          <Redo2 className="size-4" aria-hidden="true" />
          Redo
        </button>
        <span className="text-xs text-secondary">
          Undo/redo applies to unsaved edits here — syncing happens on save.
        </span>
      </div>

      <div className="space-y-4">
        {topics.map((topic, ti) => (
          <div
            key={topic.id}
            className="rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <div className="flex items-center gap-2">
              <input
                value={topic.title}
                onChange={(e) => patchTopic(topic.id, e.target.value)}
                placeholder="Topic title"
                className={`${field} font-semibold`}
              />
              <IconBtn
                label="Move topic up"
                onClick={() => setTopics((ts) => move(ts, ti, -1))}
              >
                <ChevronUp className="size-4" aria-hidden="true" />
              </IconBtn>
              <IconBtn
                label="Move topic down"
                onClick={() => setTopics((ts) => move(ts, ti, 1))}
              >
                <ChevronDown className="size-4" aria-hidden="true" />
              </IconBtn>
              <IconBtn
                label="Remove topic"
                onClick={() =>
                  setTopics((ts) => ts.filter((t) => t.id !== topic.id))
                }
              >
                <X className="size-4" aria-hidden="true" />
              </IconBtn>
            </div>

            <ul className="mt-3 space-y-2 border-l border-white/10 pl-3">
              {topic.subtopics.map((sub, si) => (
                <li key={sub.id} className="flex items-center gap-2">
                  <input
                    value={sub.title}
                    onChange={(e) => patchSub(topic.id, sub.id, e.target.value)}
                    placeholder="Subtopic title"
                    className={field}
                  />
                  <IconBtn
                    label="Move subtopic up"
                    onClick={() =>
                      setTopics((ts) =>
                        ts.map((t) =>
                          t.id === topic.id
                            ? { ...t, subtopics: move(t.subtopics, si, -1) }
                            : t,
                        ),
                      )
                    }
                  >
                    <ChevronUp className="size-4" aria-hidden="true" />
                  </IconBtn>
                  <IconBtn
                    label="Move subtopic down"
                    onClick={() =>
                      setTopics((ts) =>
                        ts.map((t) =>
                          t.id === topic.id
                            ? { ...t, subtopics: move(t.subtopics, si, 1) }
                            : t,
                        ),
                      )
                    }
                  >
                    <ChevronDown className="size-4" aria-hidden="true" />
                  </IconBtn>
                  <IconBtn
                    label="Remove subtopic"
                    onClick={() =>
                      setTopics((ts) =>
                        ts.map((t) =>
                          t.id === topic.id
                            ? {
                                ...t,
                                subtopics: t.subtopics.filter(
                                  (s) => s.id !== sub.id,
                                ),
                              }
                            : t,
                        ),
                      )
                    }
                  >
                    <X className="size-4" aria-hidden="true" />
                  </IconBtn>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() =>
                setTopics((ts) =>
                  ts.map((t) =>
                    t.id === topic.id
                      ? { ...t, subtopics: [...t.subtopics, makeSubtopic()] }
                      : t,
                  ),
                )
              }
              className="mt-3 inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
            >
              <Plus className="size-3.5" aria-hidden="true" /> Add subtopic
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setTopics((ts) => [...ts, makeTopic()])}
        className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-foreground hover:border-accent hover:text-accent transition-colors"
      >
        <Plus className="size-4" aria-hidden="true" /> Add topic
      </button>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors"
        >
          {pending ? "Saving…" : "Save & sync to all"}
        </button>
        {status && (
          <span
            className={`text-sm ${status.ok ? "text-accent" : "text-gold"}`}
            role="status"
          >
            {status.message}
          </span>
        )}
      </div>
    </div>
  );
}

function IconBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="shrink-0 rounded-full p-1.5 text-secondary hover:bg-white/10 hover:text-foreground transition-colors"
    >
      {children}
    </button>
  );
}
