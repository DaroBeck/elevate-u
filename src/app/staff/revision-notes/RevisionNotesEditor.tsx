"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FileText,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import {
  makeSubtopic,
  makeTopic,
  type RnSubtopic,
  type RnTopic,
} from "@/lib/revisionNotes";
import { legacyNotesLink, noteUploadMaxBytes } from "@/lib/revisionNoteAssets";
import { readNoteVariant } from "@/lib/noteVariants";
import { studyFormatLabels, type SubjectDefaultOptions } from "@/lib/studySubjectDefaults";
import { noteChapterMap } from "@/lib/revisionNoteNavigation";
import { renderNotePreview } from "@/components/revision/renderNotePreview.client";
import { RichTextEditor } from "../content-overview/RichTextEditor";
import {
  saveRevisionNotes,
  uploadRevisionAsset,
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

export function RevisionNotesEditor({
  level,
  subjectSlug,
  boardCode,
  initialExamCode,
  initialTopics,
  noteOptions,
}: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  initialExamCode: string;
  initialTopics: RnTopic[];
  noteOptions: SubjectDefaultOptions;
}) {
  const router = useRouter();
  const [examCode, setExamCode] = useState(initialExamCode);
  const [topics, setTopics] = useState<RnTopic[]>(initialTopics);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialTopics[0]?.subtopics[0]?.id ?? null,
  );

  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) =>
      saveRevisionNotes(formData),
    null,
  );
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const selected =
    topics.flatMap((t) => t.subtopics).find((s) => s.id === selectedId) ?? null;

  function patchTopic(id: string, changes: Partial<RnTopic>) {
    setTopics((ts) => ts.map((t) => (t.id === id ? { ...t, ...changes } : t)));
  }
  function patchSub(subId: string, changes: Partial<RnSubtopic>) {
    setTopics((ts) =>
      ts.map((t) => ({
        ...t,
        subtopics: t.subtopics.map((s) =>
          s.id === subId ? { ...s, ...changes } : s,
        ),
      })),
    );
  }
  function addSubtopic(topicId: string) {
    const sub = makeSubtopic();
    setTopics((ts) =>
      ts.map((t) =>
        t.id === topicId ? { ...t, subtopics: [...t.subtopics, sub] } : t,
      ),
    );
    setSelectedId(sub.id);
  }
  function removeSub(topicId: string, subId: string) {
    setTopics((ts) =>
      ts.map((t) =>
        t.id === topicId
          ? { ...t, subtopics: t.subtopics.filter((s) => s.id !== subId) }
          : t,
      ),
    );
    if (selectedId === subId) setSelectedId(null);
  }

  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="level" value={level} />
      <input type="hidden" name="subjectSlug" value={subjectSlug} />
      <input type="hidden" name="boardCode" value={boardCode} />
      <input type="hidden" name="examCode" value={examCode} />
      <input type="hidden" name="topics" value={JSON.stringify(topics)} />

      <label className="block text-sm">
        <span className="mb-1 block text-secondary">Exam code (optional)</span>
        <input
          value={examCode}
          onChange={(e) => setExamCode(e.target.value)}
          placeholder="e.g. 9ECO"
          className={`${field} sm:max-w-xs`}
        />
      </label>

      <div className="mt-5 grid gap-5 lg:grid-cols-[300px_1fr]">
        {/* ── Part 1: outline ────────────────────────────── */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-foreground">
            Topics &amp; subtopics
          </p>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
            {topics.length === 0 && (
              <p className="px-2 py-4 text-center text-xs text-secondary">
                No topics yet.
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
                        {(sub.pdfUrl || sub.bundle) && (
                          <FileText
                            className="ml-1 inline size-3 text-secondary/70"
                            aria-hidden="true"
                          />
                        )}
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
                        onClick={() => removeSub(topic.id, sub.id)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </MiniBtn>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => addSubtopic(topic.id)}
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
              onClick={() => setTopics((ts) => [...ts, makeTopic()])}
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 px-3 py-2 text-sm font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
            >
              <Plus className="size-4" aria-hidden="true" /> Add topic
            </button>
          </div>
        </div>

        {/* ── Part 2 & 3: content for the selected subtopic ─── */}
        <div>
          {selected ? (
            <div className="space-y-5">
              <label className="block text-sm">
                <span className="mb-1 block text-secondary">
                  Subtopic title
                </span>
                <input
                  value={selected.title}
                  onChange={(e) =>
                    patchSub(selected.id, { title: e.target.value })
                  }
                  placeholder="e.g. 1.1 Overview"
                  className={field}
                />
              </label>

              {(noteOptions.formats.length>1 || noteOptions.tiers.length>1) && <div className="flex flex-wrap gap-3">
                {noteOptions.formats.length>1 && <label className="grid flex-1 gap-1 text-sm text-secondary">Notes format
                  <select className={field} value={selected.variant?.format ?? ""} onChange={e=>patchSub(selected.id,{variant:readNoteVariant({...selected.variant,format:e.target.value})})}>
                    <option value="">Shared across formats</option>{noteOptions.formats.map(f=><option key={f} value={f}>{studyFormatLabels[f]}</option>)}
                  </select>
                </label>}
                {noteOptions.tiers.length>1 && <label className="grid flex-1 gap-1 text-sm text-secondary">Notes tier
                  <select className={field} value={selected.variant?.tier ?? ""} onChange={e=>patchSub(selected.id,{variant:readNoteVariant({...selected.variant,tier:e.target.value})})}>
                    <option value="">Shared across tiers</option>{noteOptions.tiers.map(t=><option key={t}>{t}</option>)}
                  </select>
                </label>}
              </div>}
              <PdfSection
                subtopic={selected}
                level={level}
                subjectSlug={subjectSlug}
                boardCode={boardCode}
                onChange={(changes) => patchSub(selected.id, changes)}
              />

              <div>
                <p className="mb-2 text-sm font-semibold text-foreground">
                  Typed notes
                </p>
                <RichTextEditor
                  key={selected.id}
                  html={selected.html}
                  onChange={(v) => patchSub(selected.id, { html: v })}
                />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-16 text-center text-sm text-secondary">
              Select a subtopic on the left to add its PDF and typed notes.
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
          {pending ? "Saving…" : "Save revision notes"}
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

function PdfSection({
  subtopic,
  level,
  subjectSlug,
  boardCode,
  onChange,
}: {
  subtopic: RnSubtopic;
  level: string;
  subjectSlug: string;
  boardCode: string;
  onChange: (changes: Pick<RnSubtopic, "bundle" | "pdfUrl">) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const legacy = legacyNotesLink(subtopic.pdfUrl);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > noteUploadMaxBytes) return setMsg("The PDF must be under 4 MB. Try compressing it or splitting it by subtopic.");
    setUploading(true);
    setMsg("Preparing the PDF…");
    const id = crypto.randomUUID();
    async function upload(asset: string, blob: Blob, filename: string) {
      const fd = new FormData();
      fd.set("file", blob, filename);
      fd.set("level", level);
      fd.set("subjectSlug", subjectSlug);
      fd.set("boardCode", boardCode);
      fd.set("bundle", id);
      fd.set("asset", asset);
      const response = await uploadRevisionAsset(fd);
      if (!response.ok) throw new Error(response.message);
    }
    try {
      const rendered = await renderNotePreview(file, (page, image) => upload("p" + page, image, "p" + page + ".webp"),
        (page,count) => setMsg(`Preparing preview page ${page} of ${count}…`));
      await upload("original", file, file.name);
      onChange({bundle:{id,...rendered,...(subtopic.bundle?.courseReader ? {courseReader:true as const} : {})}, pdfUrl:undefined});
      setMsg("Preview and original uploaded. Save the notes to make them available.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not prepare that PDF.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-foreground">
        PDF notes{" "}
        <span className="font-normal text-secondary">(on-site preview and Gold download)</span>
      </p>
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        {subtopic.bundle || legacy ? (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            {legacy && !subtopic.bundle ? <DocumentLink
              href={legacy}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
            >
              <FileText className="size-4" aria-hidden="true" /> Current PDF
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </DocumentLink> : <span className="text-sm text-accent">Private PDF · {subtopic.bundle?.pages} preview pages</span>}
            <button
              type="button"
              onClick={() => onChange({bundle:undefined,pdfUrl:undefined})}
              className="inline-flex items-center gap-1 text-xs text-secondary/70 hover:text-red-400 transition-colors"
            >
              <X className="size-3.5" aria-hidden="true" /> Remove
            </button>
          </div>
        ) : (
          <p className="mb-3 text-xs text-secondary">No PDF uploaded yet.</p>
        )}
        <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-secondary hover:border-accent hover:text-accent transition-colors">
            <FileText className="size-4" aria-hidden="true" />
            {uploading ? "Uploading…" : "Upload PDF"}
            <input
              type="file"
              accept="application/pdf"
              onChange={onPick}
              disabled={uploading}
              className="hidden"
            />
          </label>
          <p className="self-center text-xs text-secondary">PDF only, up to 4 MB. Include typed notes below for a selectable reading alternative.</p>
        </div>
        {subtopic.bundle && <div className="mt-3 space-y-2 text-xs text-secondary">
          <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(subtopic.bundle.courseReader)}
            onChange={e=>{const bundle=subtopic.bundle; if(bundle) onChange({bundle:{...bundle,courseReader:e.target.checked ? true : undefined}});}} />
            Use as the full-course notes PDF (Silver and Gold; opens at the cover)</label>
          {subtopic.bundle.courseReader && <label className="block">Chapters and page numbers
            <textarea key={subtopic.bundle.id} className="mt-1 block w-full rounded-lg border border-white/15 bg-black/15 p-2 font-mono"
              rows={4} defaultValue={subtopic.bundle.navigation?.chapters.map(ch=>"  ".repeat(ch.depth)+ch.page+" | "+ch.title).join("\n") ?? ""}
              onChange={e=>{const bundle=subtopic.bundle; if(bundle) onChange({bundle:{...bundle,navigation:{
                pages:bundle.navigation?.pages ?? [],chapters:noteChapterMap(e.target.value,bundle.pages),
              }}});}} />
            PDF bookmarks fill this in automatically. For manual entries, use “5 | Atomic structure” on its own line; indent two spaces for subtopics. Cover and Contents stay off the topic list.
          </label>}
        </div>}
        {msg && <p role="status" className="mt-2 text-xs text-secondary">{msg}</p>}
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
