"use client";

import { FolderPlus, Check, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { addToDeskLabel } from "@/lib/deskNavigation";
import { matchingPickerBoards, type CoursePickerSubject } from "@/lib/studyCoursePicker";
import { cleanSubjectDefaults, exactSetupSpecification, hasSubjectDefaultOptions, type StudySubjectDefaults } from "@/lib/studySubjectDefaults";
import { SubjectDefaultFields } from "./SubjectDefaultFields";
import { useSubjectDefaultOptions } from "./subjectDefaultOptions";
import type { StudySubject } from "@/lib/studyWorkspace";
import {
  allSubjectsForLevel, examBoardsFor, levelLabels, OTHER_SUBJECTS_LABEL,
  slugify, subjectDisplayLabel, type Level,
} from "@/lib/subjects";
import { inlineExamRouteVariant, InlineExamRouteFields, type InlineExamRouteVariant } from "./InlineExamRouteFields";
import { meiCodes, meiRouteKind, type SavedExamRoute } from "@/lib/myExamRoute";
import { saveExamRoute, useExamRoutes } from "@/lib/myExamRouteBrowser";
import { addStudySubject } from "./studyStorage";

export function StudySubjectPicker({ level, saved, onClose, onAdd, userId = "visitor" }: {
  level?: Level;
  userId?: string;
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
  const [defaultsChoice, setDefaultsChoice] = useState<{ path: string; value?: StudySubjectDefaults }>();
  const [filterLevel, setFilterLevel] = useState<Level | "">(level ?? "");
  const [catalogue, setCatalogue] = useState<CoursePickerSubject[]>();
  const [metadataUnavailable, setMetadataUnavailable] = useState(false);
  const levels = Object.entries(levelLabels) as [Level, string][];
  const key = (item: CoursePickerSubject) => item.level + "/" + item.slug;

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/hub/course-picker" + (level ? "?level=" + level : ""), { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Course picker unavailable");
        return response.json() as Promise<CoursePickerSubject[]>;
      })
      .then(rows => { if (!controller.signal.aborted) setCatalogue(rows); })
      .catch(() => { if (!controller.signal.aborted) setMetadataUnavailable(true); });
    return () => controller.abort();
  }, [level]);

  const fallback = useMemo(() => metadataUnavailable ? (level ? [level] : Object.keys(levelLabels) as Level[]).flatMap(current =>
    allSubjectsForLevel(current).filter(name => name !== OTHER_SUBJECTS_LABEL).map(name => ({
      slug: slugify(name), level: current, label: subjectDisplayLabel(current, name),
      boards: examBoardsFor(current, name).map(board => ({ ...board, specifications: [] })),
    })).filter(item => item.boards.length)) : [], [metadataUnavailable, level]);
  const visible = (catalogue ?? fallback).filter(item => !filterLevel || item.level === filterLevel)
    .map(item => ({ ...item, boards: matchingPickerBoards(item, query) })).filter(item => item.boards.length > 0);
  const subject = visible.find(item => key(item) === chosen);
  const board = subject?.boards.find(item => item.code === boardCode);
  const selection = subject && board
    ? { path: `/${subject.level}/${subject.slug}/${board.code}`, name: subject.label, level: levelLabels[subject.level], board: board.name }
    : undefined;
  const savedRoutes=useExamRoutes(userId);
  const [routeChoice,setRouteChoice]=useState<{path:string; value:SavedExamRoute}>();
  const priorRoute=selection?savedRoutes[selection.path]:undefined;
  const [specChoice,setSpecChoice]=useState<{path:string;code:string}>();
  const alreadySaved = !!selection && saved.some(item => item.path === selection.path);
  const { options: defaultOptions, pending: defaultsPending, failed: defaultsFailed } = useSubjectDefaultOptions(selection?.path);
  const chosenDefaults = defaultsChoice?.path === selection?.path ? defaultsChoice?.value : undefined;

  const exactSpec=exactSetupSpecification(board?.specifications??[], specChoice?.path===selection?.path ? specChoice?.code : undefined, chosenDefaults?.format, chosenDefaults?.tier);
  const selectedPath=selection?.path;
  const [routeMetadata,setRouteMetadata]=useState<{path:string;variants:InlineExamRouteVariant[]}>();
  useEffect(()=>{
    if(!selectedPath||alreadySaved)return;
    const controller=new AbortController();
    fetch("/api/hub/exam-route-options?"+new URLSearchParams({course:selectedPath}),{signal:controller.signal})
      .then(response=>response.ok?response.json() as Promise<InlineExamRouteVariant[]>:[])
      .then(variants=>{if(!controller.signal.aborted)setRouteMetadata({path:selectedPath,variants});})
      .catch(()=>{if(!controller.signal.aborted)setRouteMetadata({path:selectedPath,variants:[]});});
    return ()=>controller.abort();
  },[selectedPath,alreadySaved]);
  const routes=routeMetadata?.path===selectedPath?routeMetadata?.variants:undefined;
  const routePending=Boolean(selectedPath && !alreadySaved && !routes);
  const exactRoute=routes?.find(v=>v.code===exactSpec?.code)??(routes?.length===1?routes[0]:undefined);
  const knownId=selectedPath?inlineExamRouteVariant(selectedPath):undefined;
  const routeModel=exactRoute ?? (selectedPath&&knownId&&meiCodes[selectedPath]?{id:knownId,code:exactSpec?.code??"",groups:[]}:undefined);
  const draftRoute=routeChoice && routeChoice.path===selectedPath && routeChoice.value.variant===routeModel?.id?routeChoice.value:undefined;
  const invalidRoute=Boolean(selectedPath && meiCodes[selectedPath] && draftRoute?.papers.length && !meiRouteKind(selectedPath,draftRoute.papers));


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
            <h2 id={id + "-title"} className="text-xl font-bold">{addToDeskLabel}{level ? " · " + levelLabels[level] : ""}</h2>
            <p id={id + "-help"} className="mt-1 text-sm text-secondary">Find the exact course by name, exam board or specification code.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close subject picker" className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--surface-strong)]">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <label className="mt-4 block text-sm font-semibold" htmlFor={id + "-search"}>Search subjects</label>
        <div className="relative mt-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-secondary" />
          <input type="search" ref={search} id={id + "-search"} value={query} placeholder="e.g. OCR MEI Further Maths or H645"
            onChange={event => { setQuery(event.target.value); setChosen(""); setBoardCode(""); setMessage(""); }}
            className="min-h-11 w-full rounded-xl border border-[var(--surface-border-strong)] bg-primary pl-9 pr-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-accent" />
        </div>
        {!level && <label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
          Qualification <select value={filterLevel} onChange={event => { setFilterLevel(event.target.value as Level | ""); setChosen(""); setBoardCode(""); setMessage(""); }}
            className="min-h-11 rounded-lg border border-[var(--surface-border-strong)] bg-primary px-2">
            <option value="">Any qualification</option>
            {levels.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </label>}
        {!catalogue && !metadataUnavailable && <p className="mt-3 text-sm text-secondary" role="status">Loading courses…</p>}
        {metadataUnavailable && <p className="mt-3 text-sm text-secondary" role="status">Specification codes aren’t available right now. You can still search by subject and exam board.</p>}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <section aria-labelledby={id + "-subjects"}>
            <h3 id={id + "-subjects"} className="mb-2 text-sm font-bold">Subjects <span className="font-normal text-secondary">({visible.length})</span></h3>
            {visible.length ? (
              <ul className="max-h-52 space-y-1.5 overflow-y-auto p-1">
                {visible.slice(0, 60).map(item => (
                  <li key={key(item)}>
                    <button type="button" aria-pressed={chosen === key(item)} className={optionClass + " " + (chosen === key(item) ? selected : idle)}
                      onClick={() => { setChosen(key(item)); setBoardCode(item.boards.length === 1 ? item.boards[0].code : ""); setMessage(""); }}>
                      <span>{item.label}{!level && <span className="block text-xs text-secondary">{levelLabels[item.level]}</span>}</span>{chosen === key(item) && <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (catalogue || metadataUnavailable) && <p role="status" className="text-sm text-secondary">No courses match. Try a shorter search or a different qualification.</p>}
            {visible.length > 60 && <p className="mt-2 text-xs text-secondary">Showing the first 60 courses. Search or choose a qualification to narrow the list.</p>}
          </section>
          <section aria-labelledby={id + "-boards"}>
            <h3 id={id + "-boards"} className="mb-2 text-sm font-bold">{subject?.level === "ib" || level === "ib" ? "IB level" : "Exam board and specification"}</h3>
            {subject ? (
              <ul className="max-h-52 space-y-1.5 overflow-y-auto p-1">
                {subject.boards.map(item => (
                  <li key={item.code}>
                    <button type="button" aria-pressed={boardCode === item.code} className={optionClass + " " + (boardCode === item.code ? selected : idle)}
                      onClick={() => { setBoardCode(item.code); setMessage(""); }}>
                      <span>{item.name}{item.specifications.length > 0 && <span className="mt-0.5 block text-xs text-secondary">{item.specifications.map(spec => spec.code).join(" · ")}</span>}</span>{boardCode === item.code && <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-secondary">Choose a subject to see its options.</p>}
          </section>
        </div>
        {selection && !alreadySaved && defaultOptions && hasSubjectDefaultOptions(defaultOptions) && <div className="mt-4 rounded-xl border border-[var(--surface-border)] p-3">
          <SubjectDefaultFields options={defaultOptions} value={chosenDefaults} onChange={value => {setDefaultsChoice({ path: selection.path, value });setSpecChoice(undefined);}} />
          <p className="mt-2 text-xs text-secondary">This sets your starting filters. Change the default later in My Desk, or switch filters for a one-off.</p>
        </div>}
        {selection && !alreadySaved && defaultsPending && <p role="status" className="mt-3 text-xs text-secondary">Checking whether this course has tier or format options…</p>}
        {selection && !alreadySaved && defaultsFailed && <p role="status" className="mt-3 text-xs text-secondary">Couldn’t load the default options. You can still add the subject and edit it later.</p>}
        {selection && !alreadySaved && routeModel && (routeModel.groups.length>0 || meiCodes[selection.path]) && <InlineExamRouteFields path={selection.path} model={routeModel}
          value={draftRoute??priorRoute} onChange={value=>setRouteChoice({path:selection.path,value})} />}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--surface-border)] pt-4">
          <div className="min-w-0 flex-1 text-sm">
            {selection && board && <><p className="font-semibold">{selection.name} · {selection.level} · {selection.board}</p>
              {board.specifications.length > 0
                ? <ul className="mt-1 space-y-0.5 text-xs text-secondary">{board.specifications.map(spec => <li key={spec.code}>{spec.code} · {spec.name}</li>)}</ul>
                : <p className="mt-1 text-xs text-secondary">No specification code listed for this course.</p>}
              {board.specifications.length > 1 && !alreadySaved && <label className="mt-2 block text-xs font-semibold">Your specification
                <select className="mt-1 block min-h-11 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary px-2" value={exactSpec?.code??""}
                  onChange={event=>setSpecChoice({path:selection.path,code:event.target.value})}>
                  <option value="">No preferred specification</option>
                  {board.specifications.map(spec=><option key={spec.code} value={spec.code}>{spec.code} · {spec.name}</option>)}
                </select>
              </label>}
            </>}
            <p role="status" className="text-xs text-secondary">{message}</p>
          </div>
          <button type="button" disabled={!selection || alreadySaved || defaultsPending || invalidRoute || routePending}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-accent/40 bg-accent/15 px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              if (!selection || alreadySaved || defaultsPending || invalidRoute || routePending) return;
              const defaults = cleanSubjectDefaults({
                tier: defaultOptions?.tiers.find(t => t === chosenDefaults?.tier),
                format: defaultOptions?.formats.find(f => f === chosenDefaults?.format),
                specCode: exactSpec?.code,
              });
              const pinned = defaults ? { ...selection, defaults } : selection;
              if (draftRoute && !saveExamRoute(userId,selection.path,draftRoute.papers.length || Object.keys(draftRoute.choices).length?draftRoute:undefined)) {
                setMessage("Couldn’t save your exam route in this browser.");
                return;
              }
              if (addStudySubject(pinned)) {
                setMessage(selection.name + " added to My Desk.");
                onAdd(pinned);
              } else {
                setMessage("Couldn’t add this subject. Check browser storage or remove a saved subject if you’ve reached the limit.");
              }
            }}>
            {alreadySaved ? <Check className="size-4" aria-hidden="true" /> : <FolderPlus className="size-4" aria-hidden="true" />}
            {alreadySaved ? "On my desk" : addToDeskLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
