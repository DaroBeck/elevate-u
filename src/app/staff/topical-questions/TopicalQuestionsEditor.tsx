"use client";

import { ArrowDown, ArrowUp, Plus, RefreshCw, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import {
  makeSet,
  makeTqSubtopic,
  makeTqTopic,
  type TqSet,
  type TqSubtopic,
  type TqTopic,
} from "@/lib/topicalQuestions";
import { reconcileToScheme, type SchemeNode } from "@/lib/schemeSync";
import {
  saveTopicalQuestions,
  uploadTopicalFile,
  type ActionResult,
} from "../actions";

const field =
  "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none";

function moveInArray<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function TopicalQuestionsEditor({
  level,
  subjectSlug,
  boardCode,
  initialTopics,
  schemeNodes,
}: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  initialTopics: TqTopic[];
  schemeNodes: SchemeNode[];
}) {
  const router = useRouter();
  const [topics, setTopics] = useState<TqTopic[]>(initialTopics);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialTopics[0]?.subtopics[0]?.id ?? null,
  );
  const [syncMsg, setSyncMsg] = useState("");

  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) =>
      saveTopicalQuestions(formData),
    null,
  );
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const selected =
    topics.flatMap((t) => t.subtopics).find((s) => s.id === selectedId) ?? null;
  const selectedTopicId = topics.find((t) =>
    t.subtopics.some((s) => s.id === selectedId),
  )?.id;

  function patchTopic(id: string, changes: Partial<TqTopic>) {
    setTopics((ts) => ts.map((t) => (t.id === id ? { ...t, ...changes } : t)));
  }
  function patchSub(subId: string, changes: Partial<TqSubtopic>) {
    setTopics((ts) =>
      ts.map((t) => ({
        ...t,
        subtopics: t.subtopics.map((s) =>
          s.id === subId ? { ...s, ...changes } : s,
        ),
      })),
    );
  }
  function syncFromScheme() {
    if (schemeNodes.length === 0) {
      setSyncMsg("No scheme-of-work topics found for this subject yet.");
      return;
    }
    setTopics((ts) => {
      const merged = reconcileToScheme(ts, schemeNodes, (id, title): TqSubtopic => ({ id, title, sets: [] }), (id, title, subtopics) => ({ id, title, subtopics }));
      if (!selectedId && merged[0]?.subtopics[0]) {
        setSelectedId(merged[0].subtopics[0].id);
      }
      return merged;
    });
    setSyncMsg("Synced topics & subtopics from the scheme of work.");
  }

  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="level" value={level} />
      <input type="hidden" name="subjectSlug" value={subjectSlug} />
      <input type="hidden" name="boardCode" value={boardCode} />
      <input type="hidden" name="topics" value={JSON.stringify(topics)} />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={syncFromScheme}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent hover:bg-accent/20 transition-colors"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Sync from scheme of work
        </button>
        {syncMsg && <span className="text-xs text-secondary">{syncMsg}</span>}
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[300px_1fr]">
        {/* Outline */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-foreground">
            Topics &amp; subtopics
          </p>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
            {topics.length === 0 && (
              <p className="px-2 py-4 text-center text-xs text-secondary">
                No topics yet — sync from the scheme of work or add your own.
              </p>
            )}
            {topics.map((topic, ti) => (
              <div key={topic.id} className="mb-2 last:mb-0">
                <div className="flex items-center gap-1">
                  <input
                    value={topic.title}
                    onChange={(e) =>
                      patchTopic(topic.id, { title: e.target.value })
                    }
                    placeholder="Topic title"
                    className="w-full rounded-lg bg-transparent px-2 py-1.5 text-sm font-semibold text-foreground placeholder:text-secondary/60 focus:bg-primary focus:outline-none"
                  />
                  <MiniBtn
                    label="Move topic up"
                    disabled={ti === 0}
                    onClick={() => setTopics((ts) => moveInArray(ts, ti, -1))}
                  >
                    <ArrowUp className="size-3.5" aria-hidden="true" />
                  </MiniBtn>
                  <MiniBtn
                    label="Move topic down"
                    disabled={ti === topics.length - 1}
                    onClick={() => setTopics((ts) => moveInArray(ts, ti, 1))}
                  >
                    <ArrowDown className="size-3.5" aria-hidden="true" />
                  </MiniBtn>
                  <MiniBtn
                    label="Delete topic"
                    danger
                    onClick={() =>
                      setTopics((ts) => ts.filter((t) => t.id !== topic.id))
                    }
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </MiniBtn>
                </div>

                <ul className="mt-1 space-y-0.5 border-l border-white/10 pl-2">
                  {topic.subtopics.map((sub, si) => (
                    <li key={sub.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedId(sub.id)}
                        className={`flex-1 truncate rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                          selectedId === sub.id
                            ? "bg-accent/15 font-medium text-accent"
                            : "text-secondary hover:bg-white/5 hover:text-foreground"
                        }`}
                      >
                        {sub.title || "Untitled"}
                      </button>
                      <MiniBtn
                        label="Move subtopic up"
                        disabled={si === 0}
                        onClick={() =>
                          patchTopic(topic.id, {
                            subtopics: moveInArray(topic.subtopics, si, -1),
                          })
                        }
                      >
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </MiniBtn>
                      <MiniBtn
                        label="Move subtopic down"
                        disabled={si === topic.subtopics.length - 1}
                        onClick={() =>
                          patchTopic(topic.id, {
                            subtopics: moveInArray(topic.subtopics, si, 1),
                          })
                        }
                      >
                        <ArrowDown className="size-3.5" aria-hidden="true" />
                      </MiniBtn>
                      <MiniBtn
                        label="Delete subtopic"
                        danger
                        onClick={() => {
                          patchTopic(topic.id, {
                            subtopics: topic.subtopics.filter(
                              (s) => s.id !== sub.id,
                            ),
                          });
                          if (selectedId === sub.id) setSelectedId(null);
                        }}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </MiniBtn>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        const sub = makeTqSubtopic();
                        patchTopic(topic.id, {
                          subtopics: [...topic.subtopics, sub],
                        });
                        setSelectedId(sub.id);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-secondary hover:text-accent transition-colors"
                    >
                      <Plus className="size-3.5" aria-hidden="true" /> Add
                      subtopic
                    </button>
                  </li>
                </ul>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setTopics((ts) => [...ts, makeTqTopic()])}
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 px-3 py-2 text-sm font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
            >
              <Plus className="size-4" aria-hidden="true" /> Add topic
            </button>
          </div>
        </div>

        {/* Question sets for the selected subtopic */}
        <div>
          {selected && selectedTopicId ? (
            <SubtopicSets
              subtopic={selected}
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              onPatch={(changes) => patchSub(selected.id, changes)}
            />
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-16 text-center text-sm text-secondary">
              Select a subtopic on the left to add its question sets.
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors"
        >
          {pending ? "Saving…" : "Save topical questions"}
        </button>
        {state && !state.ok && (
          <span className="text-sm text-gold" role="status">
            {state.message}
          </span>
        )}
        {state?.ok && (
          <span className="text-sm text-accent" role="status">
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}

function SubtopicSets({
  subtopic,
  level,
  subjectSlug,
  boardCode,
  onPatch,
}: {
  subtopic: TqSubtopic;
  level: string;
  subjectSlug: string;
  boardCode: string;
  onPatch: (changes: Partial<TqSubtopic>) => void;
}) {
  const sets = subtopic.sets;

  function patchSet(id: string, changes: Partial<TqSet>) {
    onPatch({ sets: sets.map((s) => (s.id === id ? { ...s, ...changes } : s)) });
  }

  return (
    <div>
      <label className="block text-sm">
        <span className="mb-1 block text-secondary">Subtopic title</span>
        <input
          value={subtopic.title}
          onChange={(e) => onPatch({ title: e.target.value })}
          placeholder="e.g. 1.2 How Markets Work"
          className={field}
        />
      </label>

      <div className="mt-4 space-y-3">
        {sets.map((set) => (
          <div
            key={set.id}
            className="rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={set.name}
                onChange={(e) => patchSet(set.id, { name: e.target.value })}
                placeholder="Set name (e.g. Paper 1)"
                className={`${field} min-w-[10rem] flex-1 font-medium`}
              />
              <label className="flex items-center gap-2 whitespace-nowrap text-xs font-medium text-secondary">
                <input
                  type="checkbox"
                  checked={set.legacy ?? false}
                  onChange={(e) =>
                    patchSet(set.id, { legacy: e.target.checked || undefined })
                  }
                  className="size-4"
                />
                Old / legacy spec
              </label>
              <MiniBtn
                label="Remove set"
                danger
                onClick={() =>
                  onPatch({ sets: sets.filter((s) => s.id !== set.id) })
                }
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </MiniBtn>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <UploadField
                label="Question Paper"
                value={set.questionPaper}
                onChange={(v) => patchSet(set.id, { questionPaper: v })}
                level={level}
                subjectSlug={subjectSlug}
                boardCode={boardCode}
              />
              <UploadField
                label="Mark Scheme"
                value={set.markScheme}
                onChange={(v) => patchSet(set.id, { markScheme: v })}
                level={level}
                subjectSlug={subjectSlug}
                boardCode={boardCode}
              />
              <UploadField
                label="Model Answers"
                value={set.modelAnswers}
                onChange={(v) => patchSet(set.id, { modelAnswers: v })}
                level={level}
                subjectSlug={subjectSlug}
                boardCode={boardCode}
              />
              <label className="text-sm">
                <span className="mb-1 block text-secondary">
                  Video Walkthrough (link)
                </span>
                <input
                  value={set.videoUrl ?? ""}
                  onChange={(e) =>
                    patchSet(set.id, { videoUrl: e.target.value || undefined })
                  }
                  placeholder="YouTube / Vimeo / Drive link"
                  className={field}
                />
              </label>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onPatch({ sets: [...sets, makeSet()] })}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
        >
          <Plus className="size-4" aria-hidden="true" /> Add question set
        </button>
      </div>
    </div>
  );
}

function UploadField({
  label,
  value,
  onChange,
  level,
  subjectSlug,
  boardCode,
}: {
  label: string;
  value?: string;
  onChange: (url: string | undefined) => void;
  level: string;
  subjectSlug: string;
  boardCode: string;
}) {
  const [uploading, setUploading] = useState(false);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("level", level);
    fd.set("subjectSlug", subjectSlug);
    fd.set("boardCode", boardCode);
    const res = await uploadTopicalFile(fd);
    setUploading(false);
    if (res.ok && res.url) onChange(res.url);
  }

  return (
    <div className="text-sm">
      <span className="mb-1 block text-secondary">{label}</span>
      <div className="flex items-center gap-2">
        <input
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value || undefined)}
          placeholder="Link, or upload →"
          className={field}
        />
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors">
          <Upload className="size-3.5" aria-hidden="true" />
          {uploading ? "…" : ""}
          <input
            type="file"
            accept="application/pdf"
            onChange={onPick}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
}

function MiniBtn({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`shrink-0 rounded p-1 text-secondary transition-colors disabled:opacity-30 ${
        danger ? "hover:bg-red-400/10 hover:text-red-400" : "hover:bg-white/10 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
