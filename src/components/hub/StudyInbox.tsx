"use client";

import Link from "next/link";
import { CalendarPlus, GripVertical, Inbox, Link2, Pencil, Pin, PinOff, Plus, Search, Trash2, Undo2 } from "lucide-react";
import { useCallback, useId, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { parseNotebookHref, type PlannerEntry, type PlannerSubject } from "@/lib/studyPlanner";
import {
  STUDY_INBOX_DRAG_TYPE, addStudyInboxTask, editStudyInboxTask, inboxItemDetails,
  parseStudyInbox, readStudyInboxSnapshot, removeStudyInboxItem, restoreStudyInboxItem,
  serverStudyInboxSnapshot, sortStudyInboxItems, subscribeStudyInbox,
  type NewStudyInboxTask, type StudyInboxItem, type StudyInboxTask,
} from "@/lib/studyInboxStorage";
import { PlanResourcePicker, type PlanStudyResource } from "./PlanResourcePicker";
import { PlannerDialog } from "./StudyCalendarGrid";

const input = "block min-h-11 w-full min-w-0 rounded-lg border border-[var(--surface-border-strong)] bg-primary px-2.5 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-accent";
const action = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-[var(--surface-border)] px-2 text-xs font-semibold text-foreground hover:border-accent focus-visible:outline-2 focus-visible:outline-accent";

export function StudyInbox({ userId, subjects, entries, onSchedule }: {
  userId: string;
  subjects: readonly PlannerSubject[];
  entries: readonly PlannerEntry[];
  onSchedule: (item: StudyInboxItem) => void;
}) {
  const capture = useRef<HTMLInputElement>(null);
  const heading = useId();
  const snapshot = useSyncExternalStore(subscribeStudyInbox, useCallback(() => readStudyInboxSnapshot(userId), [userId]), serverStudyInboxSnapshot);
  const items = useMemo(() => sortStudyInboxItems(parseStudyInbox(snapshot)).filter(item => !entries.some(entry =>
    item.kind === "task" ? entry.id === item.id : entry.planKey === item.id && entry.status !== "skipped")), [snapshot, entries]);
  const [title, setTitle] = useState("");
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [editor, setEditor] = useState<StudyInboxTask | "new">();
  const [feedback, setFeedback] = useState("");
  const [removed, setRemoved] = useState<StudyInboxItem>();
  const labelFor = (key: string | undefined) => subjects.find(subject => subject.key === key)?.label;
  const cleanQuery = query.trim().toLowerCase();
  const visible = items.filter(item => {
    const { subjectKey, title } = inboxItemDetails(item);
    const label = item.kind === "course" ? item.request.course.name : labelFor(subjectKey);
    return (!subjectFilter || (subjectFilter === "none" ? !subjectKey : subjectFilter === subjectKey))
      && (!cleanQuery || [title, label].some(value => value?.toLowerCase().includes(cleanQuery)));
  });

  function add(event: FormEvent) {
    event.preventDefault();
    const result = addStudyInboxTask(userId, { title });
    setFeedback(result.ok ? "Task added. No date set." : result.message);
    if (result.ok) { setTitle(""); setQuery(""); setSubjectFilter(""); capture.current?.focus(); }
  }

  return <section className="study-inbox-panel" aria-labelledby={heading}>
    <header className="mb-2 flex items-center justify-between gap-1">
      <h3 id={heading} className="flex min-w-0 items-center gap-1.5 text-sm font-bold">
        <Inbox className="size-4 shrink-0 text-accent" aria-hidden /> Study Inbox
      </h3>
      <span className="rounded-full border border-[var(--surface-border)] px-1.5 text-xs tabular-nums" aria-label={items.length + " unscheduled tasks"}>{items.length}</span>
    </header>
    <p className="mb-2 text-xs leading-relaxed text-secondary">Save a task now. Pick a time when you’re ready.</p>
    <form onSubmit={add} aria-label="Quick capture" className="space-y-1.5">
      <label className="block">
        <span className="sr-only">New inbox task</span>
        <input ref={capture} className={input} value={title} maxLength={100} required onChange={e => setTitle(e.target.value)} placeholder="Redo question 6" />
      </label>
      <div className="flex flex-wrap items-center gap-1">
        <button type="submit" disabled={!title.trim()} className={action + " flex-1 bg-accent/10 disabled:opacity-50"}><Plus className="size-4" aria-hidden /> Add</button>
        <button type="button" className={action} onClick={() => setEditor("new")}>Add details</button>
      </div>
    </form>
    <p className={feedback ? "mt-2 text-xs text-secondary" : "sr-only"} role="status">{feedback}</p>
    {removed && <button type="button" className={action + " mt-2"} onClick={() => {
      if (!restoreStudyInboxItem(userId, removed)) { setFeedback("Couldn’t restore that task."); return; }
      setRemoved(undefined); setFeedback("Task restored.");
    }}><Undo2 className="size-4" aria-hidden /> Restore removed task</button>}
    {Boolean(items.length) && <div className="mt-3 space-y-2">
      <p className="text-xs leading-snug text-secondary">Drag to a day or time, or use <strong>Schedule</strong>.</p>
      {(items.length >= 4 || query || subjectFilter) && <div className="space-y-1">
        <label className="relative block">
          <span className="sr-only">Search inbox</span>
          <Search aria-hidden className="pointer-events-none absolute left-2.5 top-3.5 size-4 text-secondary" />
          <input type="search" className={input + " pl-8 text-sm"} value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a task" />
        </label>
        {Boolean(subjects.length) && <label className="block"><span className="sr-only">Filter inbox by subject</span>
          <select className={input + " text-xs"} value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}>
            <option value="">All subjects</option><option value="none">No subject</option>
            {subjects.map(subject => <option key={subject.key} value={subject.key}>{subject.label}</option>)}
          </select>
        </label>}
      </div>}
      {visible.length ? <ul className="study-inbox-list" aria-label="Unscheduled tasks">
        {visible.map(item => {
          const details = inboxItemDetails(item);
          const subject = item.kind === "course" ? item.request.course.name : labelFor(details.subjectKey);
          return <li key={item.id} className="study-inbox-item">
            <div className="study-inbox-grab" draggable onDragStart={e => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData(STUDY_INBOX_DRAG_TYPE, item.id);
            }}>
              <GripVertical className="size-4 shrink-0 text-secondary" aria-hidden />
              <div className="min-w-0">
                <strong className="block break-words text-sm leading-tight">{details.title}</strong>
                <p className="mt-1 break-words text-xs text-secondary">{[subject ?? (details.subjectKey ? "Previously saved subject" : undefined), details.duration + " min", details.pinned ? "Pinned" : undefined].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            {details.sourceHref && <Link className="hub-link inline-flex min-h-9 items-center gap-1 px-1 text-xs" href={details.sourceHref}><Link2 className="size-3" aria-hidden /> Open {item.kind === "course" ? "course topic" : parseNotebookHref(details.sourceHref) ? "note" : "resource"}</Link>}
            <div className="flex flex-wrap gap-1">
              <button type="button" className={action + " grow"} aria-label={"Schedule " + details.title} onClick={() => onSchedule(item)}><CalendarPlus className="size-4" aria-hidden /> Schedule</button>
              {item.kind === "task" && <>
                <button type="button" className={action} aria-label={"Edit " + details.title} onClick={() => setEditor(item)}><Pencil className="size-4" aria-hidden /></button>
                <button type="button" className={action} aria-label={(item.pinned ? "Unpin " : "Pin ") + details.title} onClick={() => {
                  const result = editStudyInboxTask(userId, item.id, { ...item, pinned: !item.pinned });
                  setFeedback(result.ok ? item.pinned ? "Task unpinned." : "Task pinned." : result.message);
                }}>{item.pinned ? <PinOff className="size-4" aria-hidden /> : <Pin className="size-4" aria-hidden />}</button>
              </>}
              <button type="button" className={action} aria-label={"Remove " + details.title} onClick={() => {
                const result = removeStudyInboxItem(userId, item.id);
                if (result.ok) setRemoved(item);
                setFeedback(result.ok ? "Task removed." : result.message);
              }}><Trash2 className="size-4" aria-hidden /></button>
            </div>
          </li>;
        })}
      </ul> : <p className="py-1 text-xs text-secondary">No inbox tasks match these filters.</p>}
    </div>}
    {editor && <PlannerDialog title={editor === "new" ? "Add inbox task" : "Edit inbox task"} onClose={() => setEditor(undefined)}>
      <InboxEditor item={editor === "new" ? undefined : editor} draftTitle={title} subjects={subjects} onSave={value => {
        const result = editor === "new" ? addStudyInboxTask(userId, value) : editStudyInboxTask(userId, editor.id, value);
        if (result.ok) {
          if (editor === "new") { setTitle(""); setQuery(""); setSubjectFilter(""); }
          setFeedback(editor === "new" ? "Task added. No date set." : "Inbox task updated.");
          setEditor(undefined);
        }
        return result;
      }} onClose={() => setEditor(undefined)} />
    </PlannerDialog>}
  </section>;
}

function InboxEditor({ item, draftTitle, subjects, onSave, onClose }: {
  item?: StudyInboxTask;
  draftTitle: string;
  subjects: readonly PlannerSubject[];
  onSave: (value: NewStudyInboxTask) => ReturnType<typeof addStudyInboxTask>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(item?.title ?? draftTitle);
  const [subject, setSubject] = useState(item?.subjectKey ?? "");
  const [duration, setDuration] = useState(item?.duration ?? 25);
  const [pinned, setPinned] = useState(item?.pinned ?? false);
  const [noteHref, setNoteHref] = useState(parseNotebookHref(item?.sourceHref));
  const [resource, setResource] = useState<PlanStudyResource | undefined>(item?.resourceKind && item.sourceHref ? { kind: item.resourceKind, label: item.title, href: item.sourceHref } : undefined);
  const [error, setError] = useState("");
  return <form className="space-y-3" onSubmit={e => {
    e.preventDefault();
    const result = onSave({ title, duration, pinned, subjectKey: subject || undefined, sourceHref: resource?.href ?? noteHref, resourceKind: resource?.kind });
    if (!result.ok) setError(result.message);
  }}>
    <label className="block text-sm font-medium">Task name<input className={input} required maxLength={100} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Revise circles" /></label>
    <div className="grid grid-cols-2 gap-2">
      <label className="min-w-0 text-sm font-medium">Subject<select className={input} value={subject} onChange={e => { setSubject(e.target.value); setResource(undefined); }}>
        <option value="">No subject</option>
        {subject && !subjects.some(row => row.key === subject) && <option value={subject}>Previously saved subject</option>}
        {subjects.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select></label>
      <label className="min-w-0 text-sm font-medium">Minutes<input className={input} required min={5} max={480} type="number" value={duration || ""} onChange={e => setDuration(e.target.valueAsNumber || 0)} /></label>
    </div>
    {noteHref ? <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-[var(--surface-border)] p-2 text-sm">
      <Link className="hub-link inline-flex min-h-10 items-center gap-1" href={noteHref}><Link2 className="size-4" aria-hidden /> Linked notebook page</Link>
      <button type="button" className={action} onClick={() => setNoteHref(undefined)}>Remove note link</button>
    </div> : <PlanResourcePicker coursePath={subject || undefined} value={resource} onChange={value => {
      setResource(value);
      if (value && !title.trim()) setTitle(value.label.slice(0, 100));
    }} />}
    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={pinned} onChange={e => setPinned(e.target.checked)} /> Pin to the top of the inbox</label>
    {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" className={action} onClick={onClose}>Cancel</button>
      <button type="submit" className={action + " bg-accent/10"}>{item ? "Save task" : "Add task"}</button>
    </div>
  </form>;
}
