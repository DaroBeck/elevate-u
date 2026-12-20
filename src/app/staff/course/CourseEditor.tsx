"use client";

import { ArrowDown, ArrowUp, Plus, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { MathText } from "@/components/shared/MathText";
import { AdminCourseRichText } from "@/components/shared/AdminCourseRichText";
import { CourseRichContent } from "@/components/shared/CourseRichContent";
import { parseCourseRichText, type CourseRichText } from "@/lib/courseRichText";
import { useActionState, useEffect, useState } from "react";
import {
  courseResourceKinds,
  makeCourseSubtopic,
  makeCourseTopic,
  makeLesson,
  mergeCourseOutline,
  toEmbedUrl,
  type Course,
  type CourseLesson,
  type CourseResource,
  type CourseTopic,
} from "@/lib/course";
import type { SchemeNode } from "@/lib/schemeSync";
import { saveCourse, uploadCourseResource, type ActionResult } from "../actions";

const field =
  "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none";

function moveInArray<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function CourseEditor({
  version,
  level,
  subjectSlug,
  boardCode,
  initialCourse,
  starter,
  schemeNodes,
}: {
  version: string;
  level: string;
  subjectSlug: string;
  boardCode: string;
  initialCourse: Course;
  starter?: Course;
  schemeNodes: SchemeNode[];
}) {
  const router = useRouter();
  const [topics, setTopics] = useState<CourseTopic[]>(initialCourse.topics);
  const [description,setDescription]=useState(initialCourse.description ?? "");
  const [richDescription,setRichDescription]=useState(initialCourse.richDescription);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialCourse.topics[0]?.subtopics[0]?.lessons[0]?.id ?? null,
  );
  const [reviewed, setReviewed] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");

  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) =>
      saveCourse(formData),
    null,
  );
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const selected =
    topics
      .flatMap((t) => t.subtopics)
      .flatMap((s) => s.lessons)
      .find((l) => l.id === selectedId) ?? null;

  const reviewedDescription=parseCourseRichText(richDescription);
  const reviewedLessonDescription=parseCourseRichText(selected?.richDescription);
  const reviewedObjectives=parseCourseRichText(selected?.richObjectives);

  // Update a topic in place.
  function setTopic(topicId: string, fn: (t: CourseTopic) => CourseTopic) {
    setReviewed(false);
    setTopics((ts) => ts.map((t) => (t.id === topicId ? fn(t) : t)));
  }
  function patchLesson(lessonId: string, changes: Partial<CourseLesson>) {
    setReviewed(false);
    setTopics((ts) =>
      ts.map((t) => ({
        ...t,
        subtopics: t.subtopics.map((s) => ({
          ...s,
          lessons: s.lessons.map((l) =>
            l.id === lessonId ? { ...l, ...changes } : l,
          ),
        })),
      })),
    );
  }
  function syncFromScheme() {
    if (schemeNodes.length === 0) {
      setSyncMsg("No scheme-of-work topics found for this subject yet.");
      return;
    }
    setTopics((ts) => mergeCourseOutline(ts, schemeNodes));
    setReviewed(false);
    setSyncMsg("Imported sections and chapters from the scheme of work.");
  }

  return (
    <form action={formAction} className="mt-4" onChange={() => setReviewed(false)}>
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="reviewed" value={reviewed ? "yes" : "no"} />
      <input type="hidden" name="level" value={level} />
      <input type="hidden" name="subjectSlug" value={subjectSlug} />
      <input type="hidden" name="boardCode" value={boardCode} />
      <input type="hidden" name="topics" value={JSON.stringify(topics)} />
      <input type="hidden" name="description" value={description} />
      <input type="hidden" name="richDescription" value={richDescription ? JSON.stringify(richDescription) : ""} />
      <AdminCourseRichText label="Course description" value={richDescription} plainText={description} maxLength={8000}
        onChange={(doc,text)=>{setRichDescription(doc);setDescription(text);setReviewed(false);}}/>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={syncFromScheme}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent hover:bg-accent/20 transition-colors"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Add from scheme of work
        </button>
        {starter && !topics.length && <button type="button" className="min-h-11 rounded-full border border-accent/40 px-4 text-sm font-semibold text-accent" onClick={()=>{
          setTopics(starter.topics);
          setDescription(starter.description ?? "");
          setRichDescription(starter.richDescription);
          setSelectedId(starter.topics[0]?.subtopics[0]?.lessons[0]?.id ?? null);
          setReviewed(false);
          setSyncMsg("Loaded the FSMQ course into your draft. Review it before publishing.");
        }}>Load the FSMQ course</button>}
        {syncMsg && <span className="text-xs text-secondary">{syncMsg}</span>}
      </div>

      <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Outline: topics → subtopics → lessons */}
        <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-foreground">
            Sections · chapters · lessons
          </p>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
            {topics.length === 0 && (
              <p className="px-2 py-4 text-center text-xs text-secondary">
                No sections yet. Import the scheme of work or add your own.
              </p>
            )}
            {topics.map((topic, ti) => (
              <div key={topic.id} className="mb-2 last:mb-0">
                <div className="flex items-center gap-1">
                  <input
                    value={topic.title}
                    onChange={(e) =>
                      setTopic(topic.id, (t) => ({ ...t, title: e.target.value }))
                    }
                    placeholder="Section title"
                    className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1.5 text-sm font-semibold text-foreground placeholder:text-secondary/60 focus:bg-primary focus:outline-none"
                  />
                  <MiniBtn label="Move section up" disabled={ti === 0} onClick={() => {setReviewed(false);setTopics((ts) => moveInArray(ts, ti, -1));}}>
                    <ArrowUp className="size-3.5" aria-hidden="true" />
                  </MiniBtn>
                  <MiniBtn label="Move section down" disabled={ti === topics.length - 1} onClick={() => {setReviewed(false);setTopics((ts) => moveInArray(ts, ti, 1));}}>
                    <ArrowDown className="size-3.5" aria-hidden="true" />
                  </MiniBtn>
                  <MiniBtn label="Delete section" danger onClick={() => {setReviewed(false);setTopics((ts) => ts.filter((t) => t.id !== topic.id));}}>
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </MiniBtn>
                </div>

                <div className="mt-1 space-y-2 border-l border-white/10 pl-2">
                  {topic.subtopics.map((sub, si) => (
                    <div key={sub.id}>
                      <div className="flex items-center gap-1">
                        <input
                          value={sub.title}
                          onChange={(e) =>
                            setTopic(topic.id, (t) => ({
                              ...t,
                              subtopics: t.subtopics.map((s) =>
                                s.id === sub.id ? { ...s, title: e.target.value } : s,
                              ),
                            }))
                          }
                          placeholder="Chapter title"
                          className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-xs font-semibold uppercase tracking-wide text-secondary placeholder:text-secondary/50 focus:bg-primary focus:text-foreground focus:outline-none"
                        />
                        <MiniBtn label="Move chapter up" disabled={si === 0} onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: moveInArray(t.subtopics, si, -1) }))}>
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        </MiniBtn>
                        <MiniBtn label="Move chapter down" disabled={si === topic.subtopics.length - 1} onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: moveInArray(t.subtopics, si, 1) }))}>
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        </MiniBtn>
                        <MiniBtn label="Delete chapter" danger onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.filter((s) => s.id !== sub.id) }))}>
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </MiniBtn>
                      </div>

                      <ChapterObjectiveEditor objectives={sub.objectives} value={sub.richObjectives}
                        onChange={(richObjectives, objectives)=>setTopic(topic.id,t=>({...t,subtopics:t.subtopics.map(chapter=>
                          chapter.id===sub.id?{...chapter,objectives,richObjectives}:chapter)}))}/>
                      <ul className="mt-0.5 space-y-0.5 border-l border-white/10 pl-2">
                        {sub.lessons.map((lesson, li) => (
                          <li key={lesson.id} className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedId(lesson.id)}
                              className={`min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                                selectedId === lesson.id
                                  ? "bg-accent/15 font-medium text-accent"
                                  : "text-secondary hover:bg-white/5 hover:text-foreground"
                              }`}
                            >
                              {lesson.title || "Untitled"}
                            </button>
                            <MiniBtn label="Move lesson up" disabled={li === 0} onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.map((s) => (s.id === sub.id ? { ...s, lessons: moveInArray(s.lessons, li, -1) } : s)) }))}>
                              <ArrowUp className="size-3.5" aria-hidden="true" />
                            </MiniBtn>
                            <MiniBtn label="Move lesson down" disabled={li === sub.lessons.length - 1} onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.map((s) => (s.id === sub.id ? { ...s, lessons: moveInArray(s.lessons, li, 1) } : s)) }))}>
                              <ArrowDown className="size-3.5" aria-hidden="true" />
                            </MiniBtn>
                            <MiniBtn label="Delete lesson" danger onClick={() => {
                              setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.map((s) => (s.id === sub.id ? { ...s, lessons: s.lessons.filter((l) => l.id !== lesson.id) } : s)) }));
                              if (selectedId === lesson.id) setSelectedId(null);
                            }}>
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </MiniBtn>
                          </li>
                        ))}
                        <li>
                          <button
                            type="button"
                            onClick={() => {
                              const lesson = makeLesson();
                              setTopic(topic.id, (t) => ({ ...t, subtopics: t.subtopics.map((s) => (s.id === sub.id ? { ...s, lessons: [...s.lessons, lesson] } : s)) }));
                              setSelectedId(lesson.id);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-secondary hover:text-accent transition-colors"
                          >
                            <Plus className="size-3.5" aria-hidden="true" /> Add lesson
                          </button>
                        </li>
                      </ul>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setTopic(topic.id, (t) => ({ ...t, subtopics: [...t.subtopics, makeCourseSubtopic()] }))}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-secondary hover:text-accent transition-colors"
                  >
                    <Plus className="size-3.5" aria-hidden="true" /> Add chapter
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {setReviewed(false);setTopics((ts) => [...ts, makeCourseTopic()]);}}
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 px-3 py-2 text-sm font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
            >
              <Plus className="size-4" aria-hidden="true" /> Add section
            </button>
          </div>
        </div>

        {/* Lesson content */}
        <div className="min-w-0">
          {selected ? (
            <LessonEditor
              key={selected.id}
              lesson={selected}
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              onPatch={(changes) => patchLesson(selected.id, changes)}
            />
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-16 text-center text-sm text-secondary">
              Select a lesson on the left to add its video and resources.
            </div>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs text-secondary">Uploaded files get a shareable URL immediately. Lesson changes are not visible until you publish.</p>
      <div className="mt-6 rounded-xl border border-white/10 p-4">
        <h2 className="font-semibold">Review course outline</h2>
        {reviewedDescription ? <div className="mt-2"><CourseRichContent doc={reviewedDescription}/></div> : description && <p className="mt-2 whitespace-pre-line text-sm text-secondary"><MathText text={description}/></p>}
        {topics.length ? <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">{topics.map(topic => <li key={topic.id}>{topic.title}<ul className="pl-4 text-secondary">{topic.subtopics.map(section => <li key={section.id}>{section.title}: {section.lessons.map(lesson => lesson.title).join(", ") || "No lessons"}</li>)}</ul></li>)}</ol> : <p className="text-sm text-secondary">An empty course will display as coming soon.</p>}
        {selected && <details className="mt-3 rounded-lg border border-white/10 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Preview selected lesson</summary>
          <p className="mt-2 font-semibold">{selected.title}</p>
          {reviewedLessonDescription ? <CourseRichContent doc={reviewedLessonDescription}/> : selected.description && <p className="text-sm"><MathText text={selected.description}/></p>}
          {reviewedObjectives ? <CourseRichContent doc={reviewedObjectives}/> : Boolean(selected.objectives?.length) &&
            <ul className="mt-2 list-disc space-y-1 ps-6 text-sm">{selected.objectives!.map((value,index)=><li key={index}><MathText text={value}/></li>)}</ul>}
        </details>}
        <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={reviewed} onChange={e => { e.stopPropagation(); setReviewed(e.target.checked); }} /> I’ve reviewed this course and want to publish it.</label>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || !reviewed}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors"
        >
          {pending ? "Publishing…" : "Publish course"}
        </button>
        {state && !state.ok && (
          <span className="text-sm text-gold" role="status">{state.message}</span>
        )}
        {state?.ok && (
          <span className="text-sm text-accent" role="status">{state.message}</span>
        )}
      </div>
    </form>
  );
}

function LessonEditor({
  lesson,
  level,
  subjectSlug,
  boardCode,
  onPatch,
}: {
  lesson: CourseLesson;
  level: string;
  subjectSlug: string;
  boardCode: string;
  onPatch: (changes: Partial<CourseLesson>) => void;
}) {
  const embed = toEmbedUrl(lesson.videoUrl);
  const resources = lesson.resources;

  function setResource(i: number, changes: Partial<CourseResource>) {
    onPatch({
      resources: resources.map((r, idx) => (idx === i ? { ...r, ...changes } : r)),
    });
  }

  return (
    <div className="space-y-5">
      <label className="block text-sm">
        <span className="mb-1 block text-secondary">Lesson title</span>
        <input
          value={lesson.title}
          onChange={(e) => onPatch({ title: e.target.value })}
          placeholder="e.g. 1.1.1 Introduction"
          className={field}
        />
      </label>

      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">
          Video{" "}
          <span className="font-normal text-secondary">
            (Vimeo or YouTube player link, not a video file)
          </span>
        </p>
        <input
          value={lesson.videoUrl ?? ""}
          onChange={(e) => onPatch({ videoUrl: e.target.value || undefined })}
          placeholder="Paste a video link"
          className={field}
        />
        <p className="mt-2 text-xs text-secondary">ElevateU does not offer video downloads, even for Gold. For private recordings, use a restricted player such as Vimeo with downloads disabled and embedding restricted to your site. A player cannot prevent screen recording.</p>
        {embed ? (
          <div className="mt-3 aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
            <iframe src={embed} title={lesson.title} className="h-full w-full" allowFullScreen />
          </div>
        ) : lesson.videoUrl ? (
          <p className="mt-2 text-xs text-gold">Use a supported player link. Direct media and Google Drive videos are not supported.</p>
        ) : null}
      </div>

      <AdminCourseRichText label="Lesson description (optional)" plainText={lesson.description ?? ""}
        value={lesson.richDescription} maxLength={7999}
        onChange={(richDescription,description)=>onPatch({richDescription,description:description || undefined})}/>

      <ObjectiveField label="Learning objectives" objectives={lesson.objectives} value={lesson.richObjectives}
        onChange={(richObjectives,objectives)=>onPatch({richObjectives,objectives})}/>
      <div>
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-foreground">Resources</p>
          <button
            type="button"
            onClick={() => onPatch({ resources: [...resources, { label: "", url: "" }] })}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
          >
            <Plus className="size-3.5" aria-hidden="true" /> Add resource
          </button>
        </div>
        {resources.length === 0 ? (
          <p className="mt-1 text-xs text-secondary">
            Add worksheets, slides or links below the video. PDFs and Google Slides can be previewed; upload a PDF copy alongside a PowerPoint for an in-page preview.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {resources.map((res, i) => (
              <ResourceRow
                key={i}
                res={res}
                level={level}
                subjectSlug={subjectSlug}
                boardCode={boardCode}
                onChange={(changes) => setResource(i, changes)}
                onRemove={() => onPatch({ resources: resources.filter((_, idx) => idx !== i) })}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ResourceRow({
  res,
  level,
  subjectSlug,
  boardCode,
  onChange,
  onRemove,
}: {
  res: CourseResource;
  level: string;
  subjectSlug: string;
  boardCode: string;
  onChange: (changes: Partial<CourseResource>) => void;
  onRemove: () => void;
}) {
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setUploadError("");
    const fd = new FormData();
    fd.set("file", file);
    fd.set("level", level);
    fd.set("subjectSlug", subjectSlug);
    fd.set("boardCode", boardCode);
    try {
      const result = await uploadCourseResource(fd);
      if (result.ok && result.url) onChange({ url: result.url, label: res.label || file.name, kind: /\.pdf$/i.test(file.name) ? "pdf" : "file" });
      else setUploadError(result.message);
    } catch { setUploadError("Upload failed. Try a smaller file or use a link."); }
    finally { setUploading(false); }
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
      <input value={res.label} onChange={(e) => onChange({ label: e.target.value })} placeholder="Label (e.g. Worksheet)" className={field+" col-span-full min-w-0 sm:col-span-1"} />
      <input value={res.url} onChange={(e) => onChange({ url: e.target.value })} placeholder="Link, or upload →" className={field+" col-span-full min-w-0 sm:col-span-2"} />
      <select aria-label="Resource type" value={res.kind ?? ""} onChange={e=>onChange({kind:courseResourceKinds.find(value=>value===e.target.value)})} className={field+" col-span-full min-w-0 sm:col-span-1"}>
        <option value="">Auto-detect</option><option value="pdf">PDF preview + download</option><option value="slides">Slides</option>
        <option value="file">Downloadable file</option><option value="link">Link</option>
      </select>
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors">
        <Upload className="size-3.5" aria-hidden="true" />
        {uploading ? "…" : "Upload"}
        <input type="file" accept=".pdf,.pptx,.docx,.xlsx" onChange={onPick} disabled={uploading} className="hidden" />
      </label>
      {uploadError && <p role="status" className="order-last col-span-full text-xs text-gold">{uploadError}</p>}
      <button type="button" onClick={onRemove} aria-label="Remove resource" className="justify-self-end rounded-full p-1.5 text-secondary hover:bg-red-400/10 hover:text-red-400 transition-colors">
        <X className="size-4" aria-hidden="true" />
      </button>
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


type ObjectiveEditorProps = {
  objectives?:string[];
  value?:CourseRichText;
  onChange:(rich:CourseRichText|undefined,plain:string[])=>void;
};

function ObjectiveField({label,objectives,value,onChange}:ObjectiveEditorProps&{label:string}){
  return <AdminCourseRichText label={label} value={value} plainText={objectives?.join("\n")??""}
    maxLength={10500} objectiveList onChange={(doc,plain)=>
      onChange(doc,plain.split("\n").map(line=>line.trim().slice(0,350)).filter(Boolean).slice(0,30))}/>;
}

function ChapterObjectiveEditor(props:ObjectiveEditorProps){
  const [opened,setOpened]=useState(false);
  return <details className="ml-2 my-1 text-xs text-secondary" onToggle={event=>{if(event.currentTarget.open)setOpened(true);}}>
    <summary className="cursor-pointer">Chapter objectives</summary>
    {opened && <ObjectiveField label="Chapter objectives" {...props}/>}
  </details>;
}
