"use client";

import { ArrowDown, ArrowUp, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import {
  makeMasterySubtopic,
  makeMasteryTopic,
  makeMcqOption,
  makeNoteItem,
  makePage,
  makeQuestionItem,
  PAGE_TYPE_SUGGESTIONS,
  QUESTION_TYPE_LABELS,
  type MasteryPage,
  type MasteryQuestion,
  type MasteryTopic,
  type QuestionType,
  type MasterySubtopicT,
} from "@/lib/mastery";
import { reconcileToScheme, type SchemeNode } from "@/lib/schemeSync";
import { TIER_LABELS, type MembershipTier } from "@/lib/membership";
import { BLOCK_LABELS, type Block, type BlockType } from "@/lib/contentOverview";
import { BlockFields } from "@/components/subjects/BlocksEditor";
import { saveMastery, type ActionResult } from "../actions";

const field =
  "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none";

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function MasteryEditor({
  level,
  subjectSlug,
  boardCode,
  initialTopics,
  schemeNodes,
}: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  initialTopics: MasteryTopic[];
  schemeNodes: SchemeNode[];
}) {
  const router = useRouter();
  const [topics, setTopics] = useState<MasteryTopic[]>(initialTopics);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialTopics[0]?.subtopics[0]?.pages[0]?.id ?? null,
  );
  const [syncMsg, setSyncMsg] = useState("");

  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) =>
      saveMastery(formData),
    null,
  );
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const selected =
    topics
      .flatMap((t) => t.subtopics)
      .flatMap((s) => s.pages)
      .find((p) => p.id === selectedId) ?? null;

  function setTopic(topicId: string, fn: (t: MasteryTopic) => MasteryTopic) {
    setTopics((ts) => ts.map((t) => (t.id === topicId ? fn(t) : t)));
  }
  function patchPage(pageId: string, changes: Partial<MasteryPage>) {
    setTopics((ts) =>
      ts.map((t) => ({
        ...t,
        subtopics: t.subtopics.map((s) => ({
          ...s,
          pages: s.pages.map((p) => (p.id === pageId ? { ...p, ...changes } : p)),
        })),
      })),
    );
  }
  function syncFromScheme() {
    if (schemeNodes.length === 0) {
      setSyncMsg("No scheme-of-work topics found for this subject yet.");
      return;
    }
    setTopics((ts) => reconcileToScheme(ts, schemeNodes, (id, title): MasterySubtopicT => ({ id, title, pages: [] }), (id, title, subtopics) => ({ id, title, subtopics })));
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

      <div className="mt-4 grid gap-5 lg:grid-cols-[320px_1fr]">
        {/* Outline */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-foreground">
            Topics · subtopics · pages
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
                    onChange={(e) => setTopic(topic.id, (t) => ({ ...t, title: e.target.value }))}
                    placeholder="Topic title"
                    className="w-full rounded-lg bg-transparent px-2 py-1.5 text-sm font-semibold text-foreground placeholder:text-secondary/60 focus:bg-primary focus:outline-none"
                  />
                  <Mini label="Move topic up" disabled={ti === 0} onClick={() => setTopics((ts) => move(ts, ti, -1))}><ArrowUp className="size-3.5" /></Mini>
                  <Mini label="Move topic down" disabled={ti === topics.length - 1} onClick={() => setTopics((ts) => move(ts, ti, 1))}><ArrowDown className="size-3.5" /></Mini>
                  <Mini label="Delete topic" danger onClick={() => setTopics((ts) => ts.filter((t) => t.id !== topic.id))}><Trash2 className="size-3.5" /></Mini>
                </div>

                <div className="mt-1 space-y-2 border-l border-white/10 pl-2">
                  {topic.subtopics.map((sub, si) => (
                    <div key={sub.id}>
                      <div className="flex items-center gap-1">
                        <input
                          value={sub.title}
                          onChange={(e) => setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.map((s) => (s.id === sub.id ? { ...s, title: e.target.value } : s)) }))}
                          placeholder="Subtopic title"
                          className="w-full rounded-lg bg-transparent px-2 py-1 text-xs font-semibold uppercase tracking-wide text-secondary placeholder:text-secondary/50 focus:bg-primary focus:text-foreground focus:outline-none"
                        />
                        <Mini label="Move subtopic up" disabled={si === 0} onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: move(t.subtopics, si, -1) }))}><ArrowUp className="size-3.5" /></Mini>
                        <Mini label="Move subtopic down" disabled={si === topic.subtopics.length - 1} onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: move(t.subtopics, si, 1) }))}><ArrowDown className="size-3.5" /></Mini>
                        <Mini label="Delete subtopic" danger onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.filter((s) => s.id !== sub.id) }))}><Trash2 className="size-3.5" /></Mini>
                      </div>
                      <ul className="mt-0.5 space-y-0.5 border-l border-white/10 pl-2">
                        {sub.pages.map((page, pi) => (
                          <li key={page.id} className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedId(page.id)}
                              className={`flex-1 truncate rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${selectedId === page.id ? "bg-accent/15 font-medium text-accent" : "text-secondary hover:bg-white/5 hover:text-foreground"}`}
                            >
                              {page.title || "Untitled"}
                            </button>
                            <Mini label="Move page up" disabled={pi === 0} onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.map((s) => (s.id === sub.id ? { ...s, pages: move(s.pages, pi, -1) } : s)) }))}><ArrowUp className="size-3.5" /></Mini>
                            <Mini label="Move page down" disabled={pi === sub.pages.length - 1} onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.map((s) => (s.id === sub.id ? { ...s, pages: move(s.pages, pi, 1) } : s)) }))}><ArrowDown className="size-3.5" /></Mini>
                            <Mini label="Delete page" danger onClick={() => { setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.map((s) => (s.id === sub.id ? { ...s, pages: s.pages.filter((p) => p.id !== page.id) } : s)) })); if (selectedId === page.id) setSelectedId(null); }}><Trash2 className="size-3.5" /></Mini>
                          </li>
                        ))}
                        <li>
                          <button
                            type="button"
                            onClick={() => { const p = makePage(); setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.map((s) => (s.id === sub.id ? { ...s, pages: [...s.pages, p] } : s)) })); setSelectedId(p.id); }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-secondary hover:text-accent transition-colors"
                          >
                            <Plus className="size-3.5" /> Add page
                          </button>
                        </li>
                      </ul>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: [...t.subtopics, makeMasterySubtopic()] }))}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-secondary hover:text-accent transition-colors"
                  >
                    <Plus className="size-3.5" /> Add subtopic
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setTopics((ts) => [...ts, makeMasteryTopic()])}
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 px-3 py-2 text-sm font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
            >
              <Plus className="size-4" /> Add topic
            </button>
          </div>
        </div>

        {/* Page editor */}
        <div>
          {selected ? (
            <PageEditor
              page={selected}
              onPatch={(c) => patchPage(selected.id, c)}
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
            />
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-16 text-center text-sm text-secondary">
              Select a page on the left to add its questions.
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors">
          {pending ? "Saving…" : "Save Subject Mastery"}
        </button>
        {state && !state.ok && <span className="text-sm text-gold" role="status">{state.message}</span>}
        {state?.ok && <span className="text-sm text-accent" role="status">{state.message}</span>}
      </div>
    </form>
  );
}

const TIERS: MembershipTier[] = ["free", "novice", "master"];
const NOTE_TYPES: BlockType[] = ["heading", "text", "image", "embed"];
const QUESTION_TYPES: QuestionType[] = ["mcq", "gap", "short"];

function PageEditor({
  page,
  onPatch,
  level,
  subjectSlug,
  boardCode,
}: {
  page: MasteryPage;
  onPatch: (c: Partial<MasteryPage>) => void;
  level: string;
  subjectSlug: string;
  boardCode: string;
}) {
  const items = page.items;
  function setItems(next: typeof items) {
    onPatch({ items: next });
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
  }
  function patchBlock(i: number, changes: Record<string, unknown>) {
    setItems(
      items.map((it, idx) =>
        idx === i && it.kind === "note"
          ? { kind: "note", block: { ...it.block, ...changes } as Block }
          : it,
      ),
    );
  }
  function patchQuestion(i: number, changes: Partial<MasteryQuestion>) {
    setItems(
      items.map((it, idx) =>
        idx === i && it.kind === "question"
          ? { kind: "question", question: { ...it.question, ...changes } as MasteryQuestion }
          : it,
      ),
    );
  }

  const qNumber = new Map<string, number>();
  for (const it of items) {
    if (it.kind === "question") qNumber.set(it.question.id, qNumber.size + 1);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Page title</span>
          <input value={page.title} onChange={(e) => onPatch({ title: e.target.value })} placeholder="e.g. Cell structure — Learn" className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Type</span>
          <input value={page.type} onChange={(e) => onPatch({ type: e.target.value })} list="mastery-page-types" placeholder="Learn" className={`${field} sm:w-48`} />
          <datalist id="mastery-page-types">
            {PAGE_TYPE_SUGGESTIONS.map((t) => <option key={t} value={t} />)}
          </datalist>
        </label>
      </div>

      <p className="text-xs text-secondary">
        Add notes and questions in any order — use the arrows to move them around.
      </p>

      <div className="space-y-3">
        {items.length === 0 && (
          <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-secondary">
            Empty page — add a note or a question below.
          </p>
        )}
        {items.map((it, i) => {
          const controls = (
            <div className="ml-auto flex items-center gap-1">
              <Mini label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Mini>
              <Mini label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Mini>
              <Mini label="Remove" danger onClick={() => setItems(items.filter((_, idx) => idx !== i))}><Trash2 className="size-4" /></Mini>
            </div>
          );
          if (it.kind === "note") {
            return (
              <div key={it.block.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    Note · {BLOCK_LABELS[it.block.type]}
                  </span>
                  {controls}
                </div>
                <BlockFields block={it.block} onPatch={(c) => patchBlock(i, c)} level={level} subjectSlug={subjectSlug} boardCode={boardCode} />
              </div>
            );
          }
          const q = it.question;
          return (
            <div key={q.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-accent">Q{qNumber.get(q.id)}</span>
                <span className="text-xs text-secondary">{QUESTION_TYPE_LABELS[q.type]}</span>
                <label className="flex items-center gap-1 text-xs text-secondary">
                  Tier
                  <select value={q.tier} onChange={(e) => patchQuestion(i, { tier: e.target.value as MembershipTier })} className="rounded border border-white/15 bg-primary px-1.5 py-1 text-xs text-foreground">
                    {TIERS.map((t) => <option key={t} value={t}>{TIER_LABELS[t]}</option>)}
                  </select>
                </label>
                {controls}
              </div>
              <textarea value={q.prompt} onChange={(e) => patchQuestion(i, { prompt: e.target.value })} rows={2} placeholder={q.type === "gap" ? "Sentence with ___ for the blank" : "Question prompt"} className={`${field} mt-2`} />
              {q.type === "mcq" ? (
                <McqOptions question={q} onPatch={(c) => patchQuestion(i, c)} />
              ) : (
                <AnswerList question={q} onPatch={(c) => patchQuestion(i, c)} />
              )}
              <label className="mt-3 block text-sm">
                <span className="mb-1 block text-secondary">Explanation (optional)</span>
                <input value={q.explanation ?? ""} onChange={(e) => patchQuestion(i, { explanation: e.target.value || undefined })} placeholder="Shown after answering" className={field} />
              </label>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        {NOTE_TYPES.map((t) => (
          <button key={t} type="button" onClick={() => setItems([...items, makeNoteItem(t)])} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors">
            <Plus className="size-3.5" /> {BLOCK_LABELS[t]}
          </button>
        ))}
        <span className="mx-1 self-center text-white/20">|</span>
        {QUESTION_TYPES.map((t) => (
          <button key={t} type="button" onClick={() => setItems([...items, makeQuestionItem(t)])} className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3.5 py-2 text-xs font-semibold text-accent hover:bg-accent/20 transition-colors">
            <Plus className="size-3.5" /> {QUESTION_TYPE_LABELS[t]}
          </button>
        ))}
      </div>
    </div>
  );
}

function McqOptions({ question, onPatch }: { question: Extract<MasteryQuestion, { type: "mcq" }>; onPatch: (c: Partial<MasteryQuestion>) => void }) {
  const options = question.options;
  return (
    <>
      <p className="mt-3 text-xs text-secondary">Options — select the correct one.</p>
      <div className="mt-1 space-y-2">
        {options.map((o) => (
          <div key={o.id} className="flex items-center gap-2">
            <input type="radio" name={`correct-${question.id}`} checked={o.correct} onChange={() => onPatch({ options: options.map((x) => ({ ...x, correct: x.id === o.id })) })} className="size-4 shrink-0 accent-green-400" aria-label="Mark correct" />
            <input value={o.text} onChange={(e) => onPatch({ options: options.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)) })} placeholder="Answer option" className={field} />
            <button type="button" onClick={() => onPatch({ options: options.filter((x) => x.id !== o.id) })} aria-label="Remove option" className="shrink-0 rounded-full p-1.5 text-secondary hover:bg-red-400/10 hover:text-red-400 transition-colors">
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => onPatch({ options: [...options, makeMcqOption()] })} className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:text-accent transition-colors">
          <Plus className="size-3.5" /> Add option
        </button>
      </div>
    </>
  );
}

function AnswerList({ question, onPatch }: { question: Extract<MasteryQuestion, { type: "gap" | "short" }>; onPatch: (c: Partial<MasteryQuestion>) => void }) {
  const answers = question.answers;
  return (
    <>
      <p className="mt-3 text-xs text-secondary">Accepted answers (case-insensitive — add every acceptable phrasing).</p>
      <div className="mt-1 space-y-2">
        {answers.map((a, i) => (
          <div key={i} className="flex items-center gap-2">
            <input value={a} onChange={(e) => onPatch({ answers: answers.map((x, idx) => (idx === i ? e.target.value : x)) })} placeholder="Accepted answer" className={field} />
            <button type="button" onClick={() => onPatch({ answers: answers.filter((_, idx) => idx !== i) })} aria-label="Remove answer" className="shrink-0 rounded-full p-1.5 text-secondary hover:bg-red-400/10 hover:text-red-400 transition-colors">
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => onPatch({ answers: [...answers, ""] })} className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:text-accent transition-colors">
          <Plus className="size-3.5" /> Add accepted answer
        </button>
      </div>
    </>
  );
}

function Mini({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} className={`shrink-0 rounded p-1 text-secondary transition-colors disabled:opacity-30 ${danger ? "hover:bg-red-400/10 hover:text-red-400" : "hover:bg-white/10 hover:text-foreground"}`}>
      {children}
    </button>
  );
}
