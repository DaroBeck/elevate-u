"use client";

import { ArrowRight, BookOpen, FolderPlus, Check, ChevronDown, Search, X } from "lucide-react";
import { useAccountSubjectPaths } from "@/components/auth/AccountStatus";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { addToDeskLabel, deskSubjectsHref } from "@/lib/deskNavigation";
import { matchingPickerBoards, visiblePickerCourses, type CoursePickerSubject } from "@/lib/studyCoursePicker";
import { cleanSubjectDefaults, exactSetupSpecification, hasSubjectDefaultOptions, type StudySubjectDefaults } from "@/lib/studySubjectDefaults";
import { discoveryCode, type DiscoveryCodeResult } from "@/lib/discoveryCode";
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
import { subjectAddBlockText, SUBJECT_SUPPORT_HREF, type SubjectAddBlock } from "@/lib/subjectLimits";
import { addStudySubject, studySubjectAddBlock } from "./studyStorage";

const shelves: {label:string;levels:readonly Level[]}[] = [
  {label:"Secondary",levels:["gcse","igcse","o-level"]},
  {label:"Sixth form and international",levels:["as-level","a-level","ib","ap"]},
  {label:"Scotland",levels:["national-5","higher","advanced-higher"]},
  {label:"Other qualifications",levels:["level-2","level-3"]},
];

export function StudySubjectPicker({ inline = false, level, saved, accountPaths, onClose, onAdd, userId = "visitor" }: {
  inline?: boolean;
  level?: Level;
  userId?: string;
  saved: readonly StudySubject[];
  accountPaths?: readonly string[];
  onClose?: () => void;
  onAdd?: (subject: StudySubject) => void;
}) {
  const accountRoster = useAccountSubjectPaths();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(60);
  const [paperMatches, setPaperMatches] = useState<{code:string;paths:string[]}>();
  const codeLookup = inline ? discoveryCode(query) : undefined;
  useEffect(() => {
    if (!codeLookup) return;
    const controller = new AbortController();
    const debounce = window.setTimeout(() => {
      fetch("/api/search/discovery?code="+encodeURIComponent(codeLookup),{signal:controller.signal})
        .then(response=>response.ok ? response.json() as Promise<DiscoveryCodeResult[]> : [])
        .then(hits=>{ if (!controller.signal.aborted) setPaperMatches({code:codeLookup,paths:hits.map(hit=>hit.path)}); })
        .catch(()=>{ if (!controller.signal.aborted) setPaperMatches({code:codeLookup,paths:[]}); });
    },180);
    return () => { window.clearTimeout(debounce); controller.abort(); };
  },[codeLookup]);
  const exactPaths = paperMatches?.code === codeLookup ? paperMatches?.paths : undefined;
  const [chosen, setChosen] = useState("");
  const [boardCode, setBoardCode] = useState("");
  const [message, setMessage] = useState("");
  const [blocked, setBlocked] = useState<SubjectAddBlock>();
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
  const browseOpen = !inline || Boolean(filterLevel || query.trim());
  const visible = inline ? (browseOpen ? visiblePickerCourses(catalogue ?? fallback,query,filterLevel,exactPaths) : []) :
    (catalogue ?? fallback).filter(item => !filterLevel || item.level === filterLevel)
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
  const hintedTier = exactPaths?.includes(selection?.path ?? "") && codeLookup?.includes("/")
    ? defaultOptions?.tiers.find(tier=>codeLookup.endsWith(tier === "Higher" ? "H" : "F") && /\d[HF]$/.test(codeLookup))
    : undefined;
  const chosenDefaults = defaultsChoice?.path === selection?.path ? defaultsChoice?.value : hintedTier ? {tier:hintedTier} : undefined;

  const exactSpec=exactSetupSpecification(board?.specifications??[], specChoice?.path===selection?.path ? specChoice?.code : undefined, chosenDefaults?.format, chosenDefaults?.tier);
  const selectedPath=selection?.path;
  const [routeMetadata,setRouteMetadata]=useState<{path:string;variants:InlineExamRouteVariant[];failed?:boolean}>();
  useEffect(()=>{
    if(!selectedPath||alreadySaved)return;
    const controller=new AbortController();
    fetch("/api/hub/exam-route-options?"+new URLSearchParams({course:selectedPath}),{signal:controller.signal})
      .then(response=>{if(!response.ok) throw new Error("Exam route unavailable");return response.json() as Promise<InlineExamRouteVariant[]>;})
      .then(variants=>{if(!controller.signal.aborted)setRouteMetadata({path:selectedPath,variants});})
      .catch(()=>{if(!controller.signal.aborted)setRouteMetadata({path:selectedPath,variants:[],failed:true});});
    return ()=>controller.abort();
  },[selectedPath,alreadySaved]);
  const routes=routeMetadata?.path===selectedPath?routeMetadata?.variants:undefined;
  const routePending=Boolean(selectedPath && !alreadySaved && !routes);
  const routeFailed=Boolean(routeMetadata?.path===selectedPath && routeMetadata?.failed);
  const exactRoute=routes?.find(v=>v.code===exactSpec?.code)??(routes?.length===1?routes[0]:undefined);
  const knownId=selectedPath?inlineExamRouteVariant(selectedPath):undefined;
  const routeModel=exactRoute ?? (selectedPath&&knownId&&meiCodes[selectedPath]?{id:knownId,code:exactSpec?.code??"",groups:[]}:undefined);
  const draftRoute=routeChoice && routeChoice.path===selectedPath && routeChoice.value.variant===routeModel?.id?routeChoice.value:undefined;
  const invalidRoute=Boolean(selectedPath && meiCodes[selectedPath] && draftRoute?.papers.length && !meiRouteKind(selectedPath,draftRoute.papers));


  useEffect(() => {
    if (inline) return;
    const element = dialog.current;
    const previous = document.activeElement;
    if (!element?.open) element?.showModal();
    search.current?.focus();
    return () => {
      element?.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [inline]);

  const optionClass = "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  const selected = "border-accent/60 bg-accent/15 font-semibold";
  const idle = "border-[var(--surface-border)] hover:bg-[var(--surface-strong)]";

  function focusStep(step: string) {
    if (!inline) return;
    requestAnimationFrame(() => {
      const node = document.getElementById(id + "-" + step);
      node?.focus({preventScroll:true});
      node?.scrollIntoView({block:"nearest"});
    });
  }
  function changeLevel(next: Level | "") {
    setFilterLevel(next); setChosen(""); setBoardCode(""); setMessage(""); setLimit(60);
  }

  const content = <div className={inline ? "" : "p-4 sm:p-6"}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={id + "-title"} className="text-xl font-bold">{inline ? "Browse by qualification" : addToDeskLabel}{level ? " · " + levelLabels[level] : ""}</h2>
            <p id={id + "-help"} className="mt-1 text-sm text-secondary">{inline ? "Pick a qualification or search. Then choose the exact course and add it to your desk here." : "Find the exact course by name, exam board or specification code."}</p>
          </div>
          {!inline && <button type="button" onClick={onClose} aria-label="Close subject picker" className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--surface-strong)]">
            <X className="size-5" aria-hidden="true" />
          </button>}
        </div>
        <label className="mt-4 block text-sm font-semibold" htmlFor={id + "-search"}>{inline ? "Search by subject, board, specification or paper code" : "Search subjects"}</label>
        <div className="relative mt-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-secondary" />
          <input type="search" ref={search} id={id + "-search"} value={query} placeholder={inline ? "e.g. OCR MEI Further Maths, H645 or 8461/1H" : "e.g. OCR MEI Further Maths or H645"} maxLength={100}
            onChange={event => { setQuery(event.target.value); setChosen(""); setBoardCode(""); setMessage(""); setLimit(60); }}
            className="min-h-11 w-full rounded-xl border border-[var(--surface-border-strong)] bg-primary pl-9 pr-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-accent" />
        </div>
        {inline && <div className="mt-4 grid gap-4 md:grid-cols-3">
          {shelves.map(shelf => <section key={shelf.label} aria-label={shelf.label} className="rounded-xl border border-[var(--surface-border)] bg-primary-light p-4">
            <h3 className="mb-2 text-sm font-bold text-secondary">{shelf.label}</h3>
            <ul className="grid gap-2">{shelf.levels.map(item => <li key={item}>
              <button type="button" aria-expanded={filterLevel===item} aria-controls={id+"-browse-results"}
                onClick={() => {changeLevel(filterLevel===item ? "" : item); if(filterLevel!==item)focusStep("subjects");}}
                className={optionClass + " bg-[var(--surface)] " + (filterLevel===item?selected:idle)}>
                <BookOpen className="size-4 shrink-0 text-accent" aria-hidden="true" /><span className="flex-1 font-semibold">{levelLabels[item]}</span>
                <ChevronDown className={`size-4 shrink-0 text-accent ${filterLevel===item?"rotate-180":""}`} aria-hidden="true" />
              </button>
            </li>)}</ul>
          </section>)}
        </div>}
        {!inline && !level && <label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
          Qualification <select value={filterLevel} onChange={event => changeLevel(event.target.value as Level | "")}
            className="min-h-11 rounded-lg border border-[var(--surface-border-strong)] bg-primary px-2">
            <option value="">Any qualification</option>
            {levels.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </label>}
        <div id={id+"-browse-results"} hidden={!browseOpen} className={inline?"mt-5 scroll-mt-40 rounded-2xl border border-[var(--surface-border)] bg-primary-light p-4 sm:p-5":""}>
        {inline && filterLevel && <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 border-b border-[var(--surface-border)] pb-2">
          <p className="text-sm font-bold">{levelLabels[filterLevel]}</p>
          <div className="flex flex-wrap gap-x-4">
            <button type="button" onClick={() => changeLevel("")} className="min-h-11 text-sm font-semibold text-secondary hover:underline">Clear qualification filter</button>
            <Link href={`/${filterLevel}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent hover:underline">View all {levelLabels[filterLevel]} subjects <ArrowRight size={15} aria-hidden="true"/></Link>
          </div>
        </div>}
        {codeLookup && paperMatches?.code !== codeLookup && <p role="status" className="text-sm text-secondary">Checking exam code {codeLookup}…</p>}
        {!catalogue && !metadataUnavailable && <p className="mt-3 text-sm text-secondary" role="status">Loading courses…</p>}
        {metadataUnavailable && <p className="mt-3 text-sm text-secondary" role="status">Specification codes aren’t available right now. You can still search by subject and exam board.</p>}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <section aria-labelledby={id + "-subjects"}>
            <h3 id={id + "-subjects"} tabIndex={-1} className="mb-2 scroll-mt-40 text-sm font-bold">{inline ? "1. Choose a subject" : "Subjects"} <span className="font-normal text-secondary">({visible.length})</span></h3>
            {visible.length ? (
              <ul className="max-h-52 space-y-1.5 overflow-y-auto p-1">
                {visible.slice(0, inline ? limit : 60).map(item => (
                  <li key={key(item)}>
                    <button type="button" aria-pressed={chosen === key(item)} className={optionClass + " " + (chosen === key(item) ? selected : idle)}
                      onClick={() => { setChosen(key(item)); setBoardCode(item.boards.length === 1 ? item.boards[0].code : ""); setMessage(""); focusStep(item.boards.length === 1 ? "choices" : "boards"); }}>
                      <span>{item.label}{!level && <span className="block text-xs text-secondary">{levelLabels[item.level]}</span>}</span>{chosen === key(item) && <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (catalogue || metadataUnavailable) && (!codeLookup || paperMatches?.code === codeLookup) && <p role="status" className="text-sm text-secondary">No courses match. Try a shorter search or a different qualification.</p>}
            {inline && visible.length > limit && <button type="button" onClick={()=>setLimit(limit+60)} className="min-h-11 text-sm font-semibold text-accent hover:underline">Show more subjects ({visible.length-limit} more)</button>}
            {!inline && visible.length > 60 && <p className="mt-2 text-xs text-secondary">Showing the first 60 courses. Search or choose a qualification to narrow the list.</p>}
          </section>
          <section aria-labelledby={id + "-boards"}>
            <h3 id={id + "-boards"} tabIndex={-1} className="mb-2 scroll-mt-40 text-sm font-bold">{inline && "2. "}{subject?.level === "ib" || level === "ib" ? "IB level" : "Exam board and specification"}</h3>
            {subject ? (
              <ul className="max-h-52 space-y-1.5 overflow-y-auto p-1">
                {subject.boards.map(item => (
                  <li key={item.code}>
                    <button type="button" aria-pressed={boardCode === item.code} className={optionClass + " " + (boardCode === item.code ? selected : idle)}
                      onClick={() => { setBoardCode(item.code); setMessage(""); focusStep("choices"); }}>
                      <span>{item.name}{item.specifications.length > 0 && <span className="mt-0.5 block text-xs text-secondary">{item.specifications.map(spec => spec.code).join(" · ")}</span>}</span>{boardCode === item.code && <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-secondary">Choose a subject to see its options.</p>}
          </section>
        </div>
        {inline && selection && <h3 id={id+"-choices"} tabIndex={-1} className="mt-5 scroll-mt-40 border-t border-[var(--surface-border)] pt-3 text-sm font-bold">3. Set up your course</h3>}
        {selection && !alreadySaved && defaultOptions && hasSubjectDefaultOptions(defaultOptions) && <div className="mt-4 rounded-xl border border-[var(--surface-border)] p-3">
          <SubjectDefaultFields options={defaultOptions} value={chosenDefaults} onChange={value => {setDefaultsChoice({ path: selection.path, value });setSpecChoice(undefined);}} />
          <p className="mt-2 text-xs text-secondary">This sets your starting filters. Change the default later in My Desk, or switch filters for a one-off.</p>
        </div>}
        {selection && !alreadySaved && defaultsPending && <p role="status" className="mt-3 text-xs text-secondary">Checking whether this course has tier or format options…</p>}
        {selection && !alreadySaved && defaultsFailed && <p role="status" className="mt-3 text-xs text-secondary">Couldn’t load the default options. You can still add the subject and edit it later.</p>}
              {selection && board && board.specifications.length > 1 && !alreadySaved && <label className="mt-4 block text-xs font-semibold">Your specification
                <select className="mt-1 block min-h-11 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary px-2" value={exactSpec?.code??""}
                  onChange={event=>setSpecChoice({path:selection.path,code:event.target.value})}>
                  <option value="">No preferred specification</option>
                  {board.specifications.map(spec=><option key={spec.code} value={spec.code}>{spec.code} · {spec.name}</option>)}
                </select>
              </label>}
        {inline && selection && !alreadySaved && routeFailed && <p role="status" className="mt-3 text-xs text-secondary">Couldn’t load optional papers or texts. You can choose them later in My Desk.</p>}
        {inline && selection && !alreadySaved && routePending && <p role="status" className="mt-3 text-xs text-secondary">Checking optional papers and texts…</p>}
        {selection && !alreadySaved && routeModel && (routeModel.groups.length>0 || meiCodes[selection.path]) && <InlineExamRouteFields path={selection.path} model={routeModel}
          value={draftRoute??priorRoute} onChange={value=>setRouteChoice({path:selection.path,value})} />}
        {(!inline || selection) && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--surface-border)] pt-4">
          <div className="min-w-0 flex-1 text-sm">
            {selection && board && <><p className="font-semibold">{selection.name} · {selection.level} · {selection.board}</p>
              {board.specifications.length > 0
                ? <ul className="mt-1 space-y-0.5 text-xs text-secondary">{board.specifications.map(spec => <li key={spec.code}>{spec.code} · {spec.name}</li>)}</ul>
                : <p className="mt-1 text-xs text-secondary">No specification code listed for this course.</p>}
            </>}
            <p role="status" className="text-xs text-secondary">{message} {blocked && <Link href={SUBJECT_SUPPORT_HREF} className="inline-flex min-h-11 items-center font-semibold text-accent underline">Contact support</Link>}</p>
            {inline && selection && <div className="mt-1 flex flex-wrap gap-x-4 text-xs font-semibold text-accent">
              <Link href={selection.path} className="inline-flex min-h-11 items-center gap-1 hover:underline">Visit course page <ArrowRight size={14} aria-hidden="true"/></Link>
              {alreadySaved && <Link href={deskSubjectsHref} className="inline-flex min-h-11 items-center gap-1 hover:underline">View my desk <ArrowRight size={14} aria-hidden="true"/></Link>}
            </div>}
          </div>
          <button type="button" disabled={!selection || alreadySaved || defaultsPending || invalidRoute || routePending}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-accent/40 bg-accent/15 px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              if (!selection || alreadySaved || defaultsPending || invalidRoute || routePending) return;
              const extraPaths = [...saved.map(item => item.path), ...accountRoster, ...(accountPaths ?? [])];
              const restriction = studySubjectAddBlock(selection.path, extraPaths);
              setBlocked(restriction);
              if (restriction) { setMessage(subjectAddBlockText(restriction)); return; }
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
              if (addStudySubject(pinned, extraPaths)) {
                setMessage(selection.name + " added to My Desk.");
                onAdd?.(pinned);
              } else {
                setMessage("Couldn’t save your subject. Check that browser storage is available.");
              }
            }}>
            {alreadySaved ? <Check className="size-4" aria-hidden="true" /> : <FolderPlus className="size-4" aria-hidden="true" />}
            {alreadySaved ? "On my desk" : addToDeskLabel}
          </button>
        </div>}
      </div>
    </div>;
  if (inline) return <section aria-labelledby={id+"-title"}>{content}</section>;
  return <dialog ref={dialog} aria-labelledby={id + "-title"} aria-describedby={id + "-help"}
    onCancel={event => { event.preventDefault(); onClose?.(); }}
    className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-[var(--surface-border-strong)] bg-primary-light p-0 text-foreground shadow-2xl backdrop:bg-black/65">
    {content}
  </dialog>;
}
