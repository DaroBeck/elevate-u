"use client";

import { BookmarkPlus, Check, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { StudySubject } from "@/lib/studyWorkspace";
import {
  allSubjectsForLevel, examBoardsFor, levelLabels, OTHER_SUBJECTS_LABEL,
  slugify, subjectDisplayLabel, type Level,
} from "@/lib/subjects";
import { addStudySubject } from "./studyStorage";

function searchKey(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

export function StudySubjectPicker({ level, saved, onClose, onAdd }: {
  level: Level;
  saved: readonly StudySubject[];
  onClose: () => void;
  onAdd: (subject: StudySubject) => void;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState("");
  const [boardCode, setBoardCode] = useState("");
  const [message, setMessage] = useState("");
  const subjects = useMemo(() => allSubjectsForLevel(level)
    .filter(name => name !== OTHER_SUBJECTS_LABEL)
    .map(name => ({ name, label: subjectDisplayLabel(level, name), boards: examBoardsFor(level, name) }))
    .filter(item => item.boards.length > 0), [level]);
  const normalized = searchKey(query);
  const visible = subjects.filter(item => searchKey(item.label).includes(normalized) || searchKey(item.name).includes(normalized));
  const subject = subjects.find(item => item.name === chosen);
  const board = subject?.boards.find(item => item.code === boardCode);
  const selection = subject && board
    ? { path: `/${level}/${slugify(subject.name)}/${board.code}`, name: subject.label, level: levelLabels[level], board: board.name }
    : undefined;
  const alreadySaved = !!selection && saved.some(item => item.path === selection.path);

  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    if (!element?.open) element?.showModal();
    search.current?.focus();
    return () => {
      element?.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  const optionClass = "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  const selected = "border-accent/60 bg-accent/15 font-semibold";
  const idle = "border-[var(--surface-border)] hover:bg-[var(--surface-strong)]";

  return (
    <dialog ref={dialog} aria-labelledby={id + "-title"} aria-describedby={id + "-help"}
      onCancel={event => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-[var(--surface-border-strong)] bg-primary-light p-0 text-foreground shadow-2xl backdrop:bg-black/65">
      <div className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={id + "-title"} className="text-xl font-bold">Add a subject · {levelLabels[level]}</h2>
            <p id={id + "-help"} className="mt-1 text-sm text-secondary">Choose a subject and exam board, then add it to My Subjects.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close subject picker" className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--surface-strong)]">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <label className="mt-4 block text-sm font-semibold" htmlFor={id + "-search"}>Search subjects</label>
        <div className="relative mt-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-secondary" />
          <input type="search" ref={search} id={id + "-search"} value={query} placeholder="Type a subject name"
            onChange={event => { setQuery(event.target.value); setChosen(""); setBoardCode(""); setMessage(""); }}
            className="min-h-11 w-full rounded-xl border border-[var(--surface-border-strong)] bg-primary pl-9 pr-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-accent" />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <section aria-labelledby={id + "-subjects"}>
            <h3 id={id + "-subjects"} className="mb-2 text-sm font-bold">Subjects <span className="font-normal text-secondary">({visible.length})</span></h3>
            {visible.length ? (
              <ul className="max-h-52 space-y-1.5 overflow-y-auto p-1">
                {visible.map(item => (
                  <li key={item.name}>
                    <button type="button" aria-pressed={chosen === item.name} className={optionClass + " " + (chosen === item.name ? selected : idle)}
                      onClick={() => { setChosen(item.name); setBoardCode(item.boards.length === 1 ? item.boards[0].code : ""); setMessage(""); }}>
                      {item.label}{chosen === item.name && <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p role="status" className="text-sm text-secondary">No subjects match that search.</p>}
          </section>
          <section aria-labelledby={id + "-boards"}>
            <h3 id={id + "-boards"} className="mb-2 text-sm font-bold">{level === "ib" ? "IB level" : "Exam board"}</h3>
            {subject ? (
              <ul className="max-h-52 space-y-1.5 overflow-y-auto p-1">
                {subject.boards.map(item => (
                  <li key={item.code}>
                    <button type="button" aria-pressed={boardCode === item.code} className={optionClass + " " + (boardCode === item.code ? selected : idle)}
                      onClick={() => { setBoardCode(item.code); setMessage(""); }}>
                      {item.name}{boardCode === item.code && <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-secondary">Choose a subject to see its options.</p>}
          </section>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--surface-border)] pt-4">
          <p role="status" className="text-sm text-secondary">{message || (selection ? selection.name + " · " + selection.board : " ")}</p>
          <button type="button" disabled={!selection || alreadySaved}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-accent/40 bg-accent/15 px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              if (!selection || alreadySaved) return;
              if (addStudySubject(selection)) {
                setMessage(selection.name + " added to My Subjects.");
                onAdd(selection);
              } else {
                setMessage("Couldn’t add this subject. Check browser storage or remove a saved subject if you’ve reached the limit.");
              }
            }}>
            {alreadySaved ? <Check className="size-4" aria-hidden="true" /> : <BookmarkPlus className="size-4" aria-hidden="true" />}
            {alreadySaved ? "Already added" : "Add this subject"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
