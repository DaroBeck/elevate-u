"use client";

import {
  BookPlus, CalendarDays, LayoutTemplate, Printer, Workflow, Shapes, ChevronDown, ChevronRight, Copy, Eraser, Hand, FilePlus2, Hash, Highlighter, Lasso, Link2, Maximize2, Menu,
  Minimize2, NotebookPen, PanelRight, PenLine, Plus, Redo2, RotateCcw, Search, Settings2, Sparkles, Star, Trash2, Type, Undo2, X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/react";
import {
  createNotebook, createNotebookNote, createNotebookSection, createNotebookSubpage, duplicateNotebookNote, notebookBacklinks,
  notebookContentText, notebookNoteLinks, renameNotebook, renameNotebookSection, restoreNotebookNote, searchNotebookNotes,
  notebookInitialPageId, trashVisibleNotebookNote, updateNotebookNote, type NotebookNote, type NotebookState,
} from "@/lib/notebook";
import { ensureNotebookSubjectShelf, notebookSubjectShelves, type NotebookShelfSubject, type NotebookSubjectShelf } from "@/lib/notebookSubjectShelves";
import { addNotebookExample } from "@/lib/notebookExample";
import { notebookTemplates, type NotebookTemplate } from "@/lib/notebookTemplates";
import { getOrCreateNotebookDay, localNotebookDay } from "@/lib/notebookDaily";
import { handwritingPage, highlighterColours, penColours, handwritingShapes, type HandwritingShape, type HandwritingStroke, type HighlighterColour, type PenColour } from "@/lib/notebookHandwriting";
import { NotebookCanvas } from "../NotebookCanvas";
import { duplicateNotebookWorkspaceParts, notebookWorkspaceCanvasKey } from "@/lib/notebookWorkspaceBundle";
import { retargetCopiedPdfLinks } from "@/lib/notebookCitations";
import { revealNotebookToggleAncestors } from "../notebookEditing";
import { NotebookEditor } from "../NotebookEditor";
import { useNotebookSession } from "../useNotebookSession";
import { HandwritingLayer, type WriteTool } from "./HandwritingLayer";
import { setStudioPrefs, useStudioPrefs, type Paper } from "./studioPrefs";
import { useHandwriting } from "./useHandwriting";

const sectionColours = ["#4f7df3", "#e2589b", "#2bb673", "#f0793a", "#9b6cf0", "#e0b12e", "#22b5b0", "#e05252"];
const paperNames: Record<Paper, string> = { plain: "Plain", lined: "Lined", grid: "Squared", dots: "Dotted" };
const dateLabel = (t: number) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(t);
const shortDate = (t: number) => {
  const days = Math.floor((Date.now() - t) / 864e5);
  return days < 1 ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(t) : days < 7 ? new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(t) : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(t);
};
const iconBtn = "grid size-9 shrink-0 place-items-center rounded-lg text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground disabled:opacity-35 aria-pressed:bg-[var(--surface-strong)] aria-pressed:text-foreground";

function headings(content: JSONContent) {
  const result:{level:number;text:string}[]=[];
  function visit(node:JSONContent){if(node.type==="heading")result.push({level:Number(node.attrs?.level??1),text:notebookContentText(node).trim()||"Untitled heading"});for(const child of node.content??[])visit(child);}
  visit(content);return result.slice(0,60);
}
function snippet(note: NotebookNote) { return notebookContentText(note.content).replace(/\s+/g, " ").trim().slice(0, 90); }

type Rename = { kind: "notebook" | "section"; id: string; value: string };

/** My Notebook as a full workspace: notebooks and sections down the side, pages you can type and write on. */
export function NotebookStudio({ scope, initialNoteId, onClassic, subjects=[] }: { scope: string; initialNoteId?: string; onClassic: (noteId?:string) => void; subjects?:readonly NotebookShelfSubject[] }) {
  const { state, status, update, commit, flush, externalVersion } = useNotebookSession(scope);
  const prefs = useStudioPrefs();
  const [noteId, setNoteId] = useState(initialNoteId);
  const [tabs,setTabs]=useState<string[]>(initialNoteId?[initialNoteId]:[]);
  const [pageViews,setPageViews]=useState<Record<string,"paper"|"canvas">>({});
  const [shape,setShape]=useState<HandwritingShape>("freehand"),[constrain,setConstrain]=useState(false);
  const [copying,setCopying]=useState(false),[notice,setNotice]=useState("");
  const [sectionPick, setSectionPick] = useState<string>();
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"pages" | "starred" | "trash">("pages");
  const [tool, setTool] = useState<WriteTool>("type");
  const [rename, setRename] = useState<Rename>();
  const [navOpen, setNavOpen] = useState(false);
  const [openBooks, setOpenBooks] = useState<Set<string>>(new Set());
  const [undo, setUndo] = useState<{ id?: string; past: HandwritingStroke[][]; future: HandwritingStroke[][] }>({ past: [], future: [] });
  const scroller = useRef<HTMLDivElement>(null);
  const pageBody = useRef<HTMLDivElement>(null);
  const [contentUnits, setContentUnits] = useState(0);
  const [ruleOffset, setRuleOffset] = useState(0);

  const active = useMemo(() => state?.notes.filter(n => n.archivedAt === null) ?? [], [state]);
  // Freeze the first choice before rendering interactive controls. Recomputing
  // "most recently edited" on every sync can silently switch the visible page.
  if(state && noteId===undefined)setNoteId(notebookInitialPageId(active));
  const note = active.find(n => n.id === noteId);
  const section = state?.sections.find(s => s.id === (sectionPick ?? note?.sectionId)) ?? state?.sections[0];
  const book = state?.notebooks.find(b => b.id === section?.notebookId) ?? state?.notebooks[0];
  const ink = useHandwriting(scope, note?.id);
  const flushInk=ink.flush;
  const paper = (note && prefs.pages[note.id]) || prefs.paper;
  const canvasOpen=note&&pageViews[note.id]==="canvas";
  const writing = !canvasOpen&&tool !== "type";
  const history = useMemo(() => undo.id === note?.id ? undo : { id: note?.id, past: [] as HandwritingStroke[][], future: [] as HandwritingStroke[][] }, [undo, note?.id]);

  const open = useCallback((id: string) => {
    if(!flushInk()||!flush()){setNotice("Couldn’t save this page. Your changes are still open.");return;}
    setNoteId(id);setTabs(t=>{const previous=noteId===undefined?note?.id:noteId;const base=[...new Set([...t,...(previous?[previous]:[])])];return base.includes(id)?base:[...base.slice(-11),id];});setSectionPick(undefined);setNavOpen(false);setTool(t=>t==="lasso"?"pen":t);scroller.current?.scrollTo({top:0});
  }, [flushInk,flush,noteId,note?.id]);
  const showCanvas=(open:boolean)=>{
    if(!note||!ink.flush()||!flush())return;
    setPageViews(v=>({...v,[note.id]:open?"canvas":"paper"}));
    setTool("type");
  };
  const addIdeaPage=(title:string,body:string)=>{
    if(!note||!flush())return;
    let id="";
    const saved=commit(current=>{
      const result=createNotebookNote(current,note.sectionId,title);
      id=result.id;
      if(!id)return current;
      const paragraphs=body.split(/\r?\n/).map(line=>line?{type:"paragraph",content:[{type:"text",text:line}]}:{type:"paragraph"});
      return updateNotebookNote(result.state,id,{content:{type:"doc",content:paragraphs.length?paragraphs:[{type:"paragraph"}]}});
    });
    if(saved&&id){setTabs(t=>[...t.filter(s=>s!==id).slice(-11),id]);return id;}
  };
  async function duplicatePage(){
    if(!note||copying||!ink.flush()||!flush())return;
    setCopying(true);setNotice("");
    try{
      let id="";
      const source=note.id,saved=commit(current=>{
        const result=duplicateNotebookNote(current,source);id=result.id;
        const copy=result.state.notes.find(n=>n.id===id);
        return copy?updateNotebookNote(result.state,id,{content:retargetCopiedPdfLinks(copy.content,source,id)}):result.state;
      });
      if(!saved||!id){setNotice("Couldn’t copy this page. The original is unchanged.");return;}
      const extras=await duplicateNotebookWorkspaceParts(scope,source,id);
      open(id);setNotice(extras.failures?"Page copied, but some local tools could not be copied. Original unchanged.":"Page copied with local handwriting, files and tools.");
    }finally{setCopying(false);}
  }
  const act = (fn: (s: NotebookState) => { state: NotebookState; id?: string } | NotebookState, then?: (id: string) => void) => {
    let made = "";
    const saved=commit(current => { const r = fn(current); if ("state" in r) { made = r.id ?? ""; return r.state; } return r; });
    if (saved && made && then) then(made);
  };

  // Typed content can run past the handwriting area; keep the page tall enough to write beside it.
  useEffect(() => {
    const el = pageBody.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setContentUnits(el.offsetHeight * handwritingPage.width / Math.max(1, el.offsetWidth));
      // Line the paper's rules up with the typed text.
      const prose = el.querySelector<HTMLElement>(".ProseMirror");
      if (prose) setRuleOffset(Math.round((prose.getBoundingClientRect().top - el.getBoundingClientRect().top) % 32));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [note?.id,canvasOpen]);

  // Shortcuts in write mode: P pen, H highlighter, E eraser, L lasso, T type, Ctrl+Z / Ctrl+Shift+Z.
  const doUndo = useCallback(() => {
    const prev = history.past.at(-1);
    if (!prev) return;
    setUndo({ id: note?.id, past: history.past.slice(0, -1), future: [...history.future, ink.data.strokes] });
    ink.change({ ...ink.data, strokes: prev });
  }, [history, ink, note?.id]);
  const doRedo = useCallback(() => {
    const next = history.future.at(-1);
    if (!next) return;
    setUndo({ id: note?.id, past: [...history.past, ink.data.strokes], future: history.future.slice(0, -1) });
    ink.change({ ...ink.data, strokes: next });
  }, [history, ink, note?.id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable='true']")) return;
      if(e.key==="Escape"&&prefs.full){setStudioPrefs({full:false});return;}
      if(canvasOpen)return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && writing) { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const map: Record<string, WriteTool> = { p: "pen", h: "highlighter", e: "eraser", l: "lasso", t: "type" };
      if (map[e.key.toLowerCase()]) setTool(map[e.key.toLowerCase()]);

    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [writing, doUndo, doRedo, prefs.full,canvasOpen]);

  useEffect(() => {
    document.documentElement.classList.toggle("notebook-full", prefs.full);
    return () => document.documentElement.classList.remove("notebook-full");
  }, [prefs.full]);

  if (!state) return <div className={`${shell(prefs.full)} grid place-items-center text-sm text-secondary`} role="status">{status.kind === "error" ? status.message : "Opening your notebook…"}</div>;

  const searching = query.trim().length > 0;
  const pages = searching ? searchNotebookNotes(state, query, view === "trash" ? { onlyTrash: true } : {}).slice(0, 80)
    : view === "starred" ? active.filter(n => n.favorite).sort((a, b) => b.updatedAt - a.updatedAt)
    : view === "trash" ? state.notes.filter(n => n.archivedAt !== null).sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0))
    : active.filter(n => n.sectionId === section?.id);
  const tree = (parent?: string, depth = 0): { note: NotebookNote; depth: number }[] => searching || view !== "pages"
    ? pages.map(n => ({ note: n, depth: 0 }))
    : pages.filter(n => (n.parentId ?? undefined) === parent || (!parent && n.parentId && !pages.some(p => p.id === n.parentId)))
      .sort((a, b) => a.createdAt - b.createdAt)
      .flatMap(n => [{ note: n, depth }, ...(depth < 6 ? tree(n.id, depth + 1) : [])]);
  const list = tree();
  const shelves=notebookSubjectShelves(state,subjects);
  function chooseShelf(shelf:NotebookSubjectShelf){
    if(!flushInk()||!flush())return;
    let sectionId:string|undefined,bookId:string|undefined;
    const saved=commit(current=>{const resolved=ensureNotebookSubjectShelf(current,shelf.subject);sectionId=resolved.sectionId;bookId=resolved.notebookId;return resolved.state;});
    if(!saved||!sectionId){setNotice("Couldn’t open that subject shelf.");return;}
    const candidate=active.find(n=>n.sectionId===sectionId);
    if(candidate)open(candidate.id);else{setNoteId("");setSectionPick(sectionId);}
    if(bookId)setOpenBooks(current=>new Set(current).add(bookId!));
    setQuery("");setView("pages");setNavOpen(!candidate);
  }
  const openTabs=[...new Set([...tabs,...(note?[note.id]:[])])].map(id=>active.find(n=>n.id===id)).filter((n):n is NotebookNote=>Boolean(n));
  function closeTab(id:string){
    if(!flush()||!ink.flush())return;
    const next=openTabs.filter(n=>n.id!==id);
    if(note?.id===id){const before=openTabs.findIndex(n=>n.id===id);const target=next[Math.min(Math.max(0,before-1),next.length-1)];if(target){setNoteId(target.id);setSectionPick(undefined);scroller.current?.scrollTo({top:0});}else setNoteId("");}
    setTabs(next.map(n=>n.id));
  }
  const colourOf = (sectionId: string) => {
    const s = state.sections.find(x => x.id === sectionId);
    const siblings = state.sections.filter(x => x.notebookId === s?.notebookId);
    return sectionColours[Math.max(0, siblings.findIndex(x => x.id === sectionId)) % sectionColours.length];
  };

  const newPage = (parent?: string) => {
    const target = section ?? state.sections[0];
    if (!target) return;
    act(s => parent ? createNotebookSubpage(s, parent, "Untitled page") : createNotebookNote(s, target.id, "Untitled page"), id => { open(id); setView("pages"); requestAnimationFrame(() => document.getElementById("studio-title")?.focus()); });
  };
  const fromTemplate = (template: NotebookTemplate) => {
    const target = section ?? state.sections[0];
    if (!target) return;
    act(s => {
      const made = createNotebookNote(s, target.id, template.title);
      return made.id ? { state: updateNotebookNote(made.state, made.id, { content: template.content() }), id: made.id } : made;
    }, id => { open(id); setView("pages"); });
  };
  const printPage = () => {
    if(!flushInk()||!flush())return;
    const root = document.documentElement;
    root.classList.add("nb-printing");
    const done = () => { root.classList.remove("nb-printing"); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    window.print();
  };
  const outline = note ? headings(note.content) : [];
  const backlinks = note ? notebookBacklinks(state, note.id) : [];
  const outgoing = note ? notebookNoteLinks(state, note.id) : [];
  const inkHeight = Math.max(ink.data.height, Math.ceil(contentUnits + 120));

  const sidebar = <nav aria-label="Notebooks" className="flex h-full min-h-0 flex-col border-r border-[var(--surface-border)] bg-[var(--surface)]">
    <div className="space-y-2 p-3">
      <label className="flex min-h-10 items-center gap-2 rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 text-sm">
        <Search className="size-4 text-secondary" aria-hidden="true" />
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search every page" className="w-full bg-transparent focus:outline-none" />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X className="size-3.5" aria-hidden="true" /></button>}
      </label>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => newPage()} className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-[var(--site-action)] text-xs font-semibold text-white hover:opacity-90"><FilePlus2 className="size-3.5" aria-hidden="true" />New page</button>
        <button type="button" onClick={() => act(s => { const r = getOrCreateNotebookDay(s, localNotebookDay(new Date())); return { state: r.state, id: r.id }; }, open)}
          className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--surface-border)] text-xs font-semibold hover:bg-[var(--surface-strong)]"><CalendarDays className="size-3.5" aria-hidden="true" />Today</button>
      </div>
      <details className="nb-templates group rounded-lg border border-[var(--surface-border)] text-xs">
        <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 px-3 font-semibold"><LayoutTemplate className="size-3.5" aria-hidden="true" />New page from a template<ChevronDown className="ml-auto size-3.5 transition group-open:rotate-180" aria-hidden="true" /></summary>
        <ul className="space-y-0.5 px-1 pb-1">{notebookTemplates.map(t => <li key={t.id}>
          <button type="button" onClick={e => { fromTemplate(t); e.currentTarget.closest("details")?.removeAttribute("open"); }} className="w-full rounded-md px-2 py-1.5 text-left hover:bg-[var(--surface-strong)]">
            <span className="block font-semibold">{t.name}</span><span className="block text-[0.68rem] text-secondary">{t.description}</span>
          </button></li>)}</ul>
      </details>
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
      {!searching && view === "pages" && <>
        <details className="mb-2 rounded-xl border border-[var(--surface-border)] p-2" open={shelves.some(sh=>sh.subject?.path===(section?.coursePath??section?.restoredCoursePath))}>
          <summary className="min-h-9 cursor-pointer text-xs font-semibold">My subject shelves</summary>
          <ul className="space-y-1">{shelves.map(s=><li key={s.key}><button type="button" className="flex min-h-9 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-xs hover:bg-[var(--surface-strong)] aria-current:bg-[var(--surface-strong)]" aria-current={s.sectionId===section?.id?"page":undefined} onClick={()=>chooseShelf(s)}><span className="min-w-0"><strong className="block truncate">{s.title}</strong>{s.subject&&<small className="text-secondary">{s.subject.level} · {s.subject.board}</small>}</span><span className="text-secondary">{s.noteCount}</span></button></li>)}</ul>
        </details>
        <p className="flex items-center justify-between px-2 pb-1 pt-2 text-[0.68rem] font-bold uppercase tracking-wider text-secondary">Notebooks
          <button type="button" onClick={() => act(s => { const b = createNotebook(s, "New notebook"); const sec = createNotebookSection(b.state, b.id, "Notes"); return { state: sec.state, id: b.id && sec.id ? `${b.id} ${sec.id}` : "" }; }, ids => { const [bid, sid] = ids.split(" "); setOpenBooks(o => new Set(o).add(bid)); setSectionPick(sid); setRename({ kind: "notebook", id: bid, value: "New notebook" }); })} aria-label="New notebook" className="grid size-6 place-items-center rounded hover:bg-[var(--surface-strong)]"><BookPlus className="size-3.5" aria-hidden="true" /></button>
        </p>
        <ul className="space-y-0.5">
          {state.notebooks.map(b => {
            const expanded = b.id === book?.id || openBooks.has(b.id);
            const secs = state.sections.filter(s => s.notebookId === b.id);
            return <li key={b.id}>
              <div className="group flex items-center gap-1">
                <button type="button" onClick={() => setOpenBooks(o => { const n = new Set(o); if (n.has(b.id)) n.delete(b.id); else n.add(b.id); return n; })} aria-expanded={expanded} aria-label={`${expanded ? "Collapse" : "Expand"} ${b.title}`} className="grid size-6 place-items-center text-secondary">
                  {expanded ? <ChevronDown className="size-3.5" aria-hidden="true" /> : <ChevronRight className="size-3.5" aria-hidden="true" />}
                </button>
                {rename?.kind === "notebook" && rename.id === b.id ? <RenameField rename={rename} setRename={setRename} onSave={v => act(s => renameNotebook(s, b.id, v))} />
                  : <button type="button" onDoubleClick={() => setRename({ kind: "notebook", id: b.id, value: b.title })} onClick={() => { const first = secs[0]; if (first) setSectionPick(first.id); setOpenBooks(o => new Set(o).add(b.id)); }}
                    className={`flex min-h-8 flex-1 items-center gap-2 truncate rounded-lg px-1.5 text-left text-sm font-semibold ${b.id === book?.id ? "text-foreground" : "text-secondary hover:text-foreground"}`}>
                    <span className="h-4 w-3 shrink-0 rounded-sm" style={{ background: `linear-gradient(90deg, ${sectionColours[state.notebooks.indexOf(b) % 8]} 30%, ${sectionColours[state.notebooks.indexOf(b) % 8]}aa)` }} aria-hidden="true" />
                    <span className="truncate">{b.title}</span>
                  </button>}
              </div>
              {expanded && <ul className="ml-5 mt-0.5 space-y-0.5 border-l border-[var(--surface-border)] pl-2">
                {secs.map(s => <li key={s.id}>
                  {rename?.kind === "section" && rename.id === s.id ? <RenameField rename={rename} setRename={setRename} onSave={v => act(st => renameNotebookSection(st, s.id, v))} />
                    : <button type="button" onClick={() => { setSectionPick(s.id); setNavOpen(true); }} onDoubleClick={() => setRename({ kind: "section", id: s.id, value: s.title })} aria-current={s.id === section?.id ? "true" : undefined}
                      className="flex min-h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-[0.8rem] hover:bg-[var(--surface-strong)] aria-[current=true]:bg-[var(--surface-strong)] aria-[current=true]:font-semibold">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: colourOf(s.id) }} aria-hidden="true" />
                      <span className="flex-1 truncate">{s.title}</span>
                      <span className="text-[0.68rem] text-secondary">{active.filter(n => n.sectionId === s.id).length || ""}</span>
                    </button>}
                </li>)}
                <li><button type="button" onClick={() => act(s => createNotebookSection(s, b.id, "New section"), id => { setSectionPick(id); setRename({ kind: "section", id, value: "New section" }); })}
                  className="flex min-h-7 w-full items-center gap-2 rounded-lg px-2 text-left text-xs text-secondary hover:text-foreground"><Plus className="size-3" aria-hidden="true" />Section</button></li>
              </ul>}
            </li>;
          })}
        </ul>
      </>}
      <p className="flex items-center justify-between px-2 pb-1 pt-4 text-[0.68rem] font-bold uppercase tracking-wider text-secondary">
        {searching ? `${list.length} result${list.length === 1 ? "" : "s"}` : view === "starred" ? "Starred" : view === "trash" ? "Trash" : section?.title ?? "Pages"}
        {view === "pages" && !searching && <button type="button" onClick={() => newPage()} aria-label="New page in this section" className="grid size-6 place-items-center rounded hover:bg-[var(--surface-strong)]"><Plus className="size-3.5" aria-hidden="true" /></button>}
      </p>
      <ul className="space-y-0.5">
        {list.map(({ note: n, depth }) => <li key={n.id} style={{ paddingLeft: depth * 12 }}>
          <div className={`group flex items-start gap-1 rounded-lg pr-1 ${n.id === note?.id ? "bg-[var(--surface-strong)]" : "hover:bg-[var(--surface-strong)]/60"}`}>
            <button type="button" onClick={() => view !== "trash" && open(n.id)} className="min-w-0 flex-1 px-2 py-1.5 text-left">
              <span className="flex items-center gap-1.5">
                {(searching || view !== "pages") && <span className="size-2 shrink-0 rounded-full" style={{ background: colourOf(n.sectionId) }} aria-hidden="true" />}
                <span className="truncate text-[0.82rem] font-semibold">{n.title || "Untitled page"}</span>
                {n.favorite && <Star className="size-3 shrink-0 fill-amber-400 text-amber-400" aria-label="Starred" />}
              </span>
              <span className="block truncate text-[0.7rem] text-secondary">{shortDate(n.updatedAt)} · {snippet(n) || "No text yet"}</span>
            </button>
            {view === "trash"
              ? <button type="button" onClick={() => { act(s => restoreNotebookNote(s, n.id)); open(n.id); setView("pages"); }} className="mt-1.5 flex min-h-7 items-center gap-1 rounded-md px-2 text-xs font-semibold text-accent hover:bg-[var(--surface)]"><RotateCcw className="size-3" aria-hidden="true" />Restore</button>
              : <button type="button" onClick={() => newPage(n.id)} aria-label={`Add a subpage to ${n.title}`} title="Add subpage" className="mt-1 grid size-7 place-items-center rounded-md text-secondary opacity-0 hover:bg-[var(--surface)] focus:opacity-100 group-hover:opacity-100"><Plus className="size-3.5" aria-hidden="true" /></button>}
          </div>
        </li>)}
        {!list.length && <li className="px-2 py-3 text-xs text-secondary">{searching ? "Nothing matches." : view === "trash" ? "Trash is empty." : view === "starred" ? "Star a page to keep it here." : "No pages in this section yet."}</li>}
      </ul>
    </div>
    <div className="grid grid-cols-3 gap-1 border-t border-[var(--surface-border)] p-2 text-[0.72rem]">
      {(["pages", "starred", "trash"] as const).map(v => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
        className="flex min-h-8 items-center justify-center gap-1 rounded-lg text-secondary hover:text-foreground aria-pressed:bg-[var(--surface-strong)] aria-pressed:font-semibold aria-pressed:text-foreground">
        {v === "pages" ? <Hash className="size-3" aria-hidden="true" /> : v === "starred" ? <Star className="size-3" aria-hidden="true" /> : <Trash2 className="size-3" aria-hidden="true" />}{v[0].toUpperCase() + v.slice(1)}
      </button>)}
    </div>
  </nav>;

  const tools: [WriteTool, string, typeof PenLine][] = [["type", "Type (T)", Type], ["pen", "Pen (P)", PenLine], ["highlighter", "Highlighter (H)", Highlighter], ["eraser", "Eraser (E)", Eraser], ["lasso", "Lasso: select and move writing (L)", Lasso]];

  const toolbar = <div className="flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-[var(--surface-border)] bg-primary-light/80 px-2 py-1.5 backdrop-blur">
    <button type="button" className={`${iconBtn} lg:hidden`} onClick={() => setNavOpen(true)} aria-label="Show notebooks and pages"><Menu className="size-4" aria-hidden="true" /></button>
    {note&&<div className="flex shrink-0 gap-1" role="group" aria-label="Notebook studio surface">
      <button type="button" aria-pressed={!canvasOpen} className={iconBtn} onClick={()=>showCanvas(false)} title="Typed and handwritten page" aria-label="Paper page"><NotebookPen size={16}/></button>
      <button type="button" aria-pressed={!!canvasOpen} className={iconBtn} onClick={()=>showCanvas(true)} title="Idea Canvas" aria-label="Open Idea Canvas"><Workflow size={16}/></button>
    </div>}
    {!canvasOpen&&<div role="radiogroup" aria-label="Type or write" className="flex rounded-xl bg-[var(--surface-strong)] p-0.5">
      {tools.map(([id, label, Icon]) => <button key={id} type="button" role="radio" aria-checked={tool === id} title={label} aria-label={label} onClick={() => setTool(id)}
        className={`grid size-8 place-items-center rounded-lg ${tool === id ? "bg-primary-light text-foreground shadow-sm" : "text-secondary hover:text-foreground"}`}><Icon className="size-4" aria-hidden="true" /></button>)}
    </div>}
    {!canvasOpen&&(tool === "pen" || tool === "highlighter") && <div className="flex items-center gap-1 pl-1">
      {tool === "pen"
        ? (Object.keys(penColours) as PenColour[]).map(c => <Swatch key={c} colour={penColours[c]} label={c === "ink" ? "Ink" : c} on={prefs.penColour === c} pick={() => setStudioPrefs({ penColour: c })} />)
        : (Object.keys(highlighterColours) as HighlighterColour[]).map(c => <Swatch key={c} colour={highlighterColours[c]} label={c} on={prefs.hlColour === c} pick={() => setStudioPrefs({ hlColour: c })} />)}
      <span className="mx-0.5 h-6 w-px shrink-0 bg-[var(--surface-border)]" aria-hidden="true" />
      {(tool === "pen" ? [1.8, 3.5, 6.5] : [10, 18, 28]).map(w => {
        const on = (tool === "pen" ? prefs.penSize : prefs.hlSize) === w;
        return <button key={w} type="button" aria-pressed={on} aria-label={`Width ${w}`} onClick={() => setStudioPrefs(tool === "pen" ? { penSize: w } : { hlSize: w })} className={`${iconBtn} size-8`}>
          <span className="rounded-full bg-current" style={{ width: Math.min(18, Math.max(3, w * (tool === "pen" ? 1.4 : 0.6))), height: Math.min(18, Math.max(3, w * (tool === "pen" ? 1.4 : 0.6))) }} />
        </button>;
      })}
    </div>}
    {!canvasOpen&&tool === "pen"&&<label className="flex shrink-0 items-center gap-1 px-2 text-xs font-semibold" title="Draw precise geometry"><Shapes size={16}/><select value={shape} onChange={e=>setShape(e.target.value as HandwritingShape)} aria-label="Pen shape" className="min-h-9 rounded-md bg-primary-light px-1 text-foreground">{handwritingShapes.map(s=><option value={s} key={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></label>}
    {!canvasOpen&&tool==="pen"&&shape!=="freehand"&&<label className="flex shrink-0 items-center gap-1 px-1 text-xs"><input type="checkbox" checked={constrain} onChange={e=>setConstrain(e.target.checked)}/> Lock proportions/angle</label>}
    {!canvasOpen&&tool === "eraser" && <div className="flex items-center gap-1 pl-1 text-xs text-secondary">Size
      {[12, 22, 40].map(w => <button key={w} type="button" aria-pressed={prefs.eraserSize === w} onClick={() => setStudioPrefs({ eraserSize: w })} className={iconBtn} aria-label={`Eraser size ${w}`}><span className="rounded-full border border-current" style={{ width: w / 2.5, height: w / 2.5 }} /></button>)}
    </div>}
    {writing && <>
      <button type="button" className={iconBtn} onClick={doUndo} disabled={!history.past.length} aria-label="Undo writing" title="Undo (Ctrl+Z)"><Undo2 className="size-4" aria-hidden="true" /></button>
      <button type="button" className={iconBtn} onClick={doRedo} disabled={!history.future.length} aria-label="Redo writing" title="Redo (Ctrl+Shift+Z)"><Redo2 className="size-4" aria-hidden="true" /></button>
    </>}
    <div className="ml-auto flex shrink-0 items-center gap-1">
      {writing && <label className="flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs text-secondary hover:bg-[var(--surface-strong)]" title="Only a stylus writes; fingers scroll. Turns on by itself when a pen is used.">
        <input type="checkbox" checked={prefs.penOnly} onChange={e => setStudioPrefs({ penOnly: e.target.checked })} className="size-3.5 accent-[var(--color-accent)]" /><span className="hidden 2xl:inline">Pen only</span><Hand className="size-4 2xl:hidden" aria-label="Pen only" /></label>}
      {!canvasOpen&&<PaperPicker paper={paper} onPick={p => note && setStudioPrefs({ paper: p, pages: { ...prefs.pages, [note.id]: p } })} />}
      <button type="button" className={`${iconBtn} hidden xl:grid`} aria-pressed={prefs.side} onClick={() => setStudioPrefs({ side: !prefs.side })} aria-label="Outline and links" title="Outline and links"><PanelRight className="size-4" aria-hidden="true" /></button>
      <button type="button" className={iconBtn} onClick={() => setStudioPrefs({ full: !prefs.full })} aria-label={prefs.full ? "Leave full screen" : "Full screen"} title={prefs.full ? "Leave full screen (Esc)" : "Full screen"}>
        {prefs.full ? <Minimize2 className="size-4" aria-hidden="true" /> : <Maximize2 className="size-4" aria-hidden="true" />}</button>
      <button type="button" className={iconBtn} onClick={()=>{if(ink.flush()&&flush())onClassic(note?.id);}} aria-label="All notebook tools" title="All notebook tools: attachments, canvas, databases, study cards, history, import and export"><Settings2 className="size-4" aria-hidden="true" /></button>
    </div>
  </div>;

  const sidePanel = note && prefs.side && <aside aria-label="About this page" className="hidden w-64 shrink-0 overflow-y-auto border-l border-[var(--surface-border)] bg-[var(--surface)] p-4 text-sm xl:block">
    <SideBlock title="Outline">
      {outline.length ? <ul className="space-y-1">{outline.map((h, i) => <li key={i} style={{ paddingLeft: (h.level - 1) * 10 }}>
        <button type="button" className="truncate text-left text-[0.8rem] text-secondary hover:text-foreground" onClick={() => {showCanvas(false);requestAnimationFrame(()=>requestAnimationFrame(()=>{const heading=pageBody.current?.querySelectorAll<HTMLElement>(".ProseMirror h1, .ProseMirror h2, .ProseMirror h3, .ProseMirror h4, .ProseMirror h5, .ProseMirror h6")[i];if(heading){revealNotebookToggleAncestors(heading);heading.scrollIntoView({block:"start"});}}));}}>{h.text}</button>
      </li>)}</ul> : <p className="text-xs text-secondary">Headings you add appear here. Type <kbd className="rounded bg-[var(--surface-strong)] px-1">/</kbd> then “Heading”.</p>}
    </SideBlock>
    <SideBlock title={`Linked from (${backlinks.length})`}>
      {backlinks.length ? <PageLinks notes={backlinks} open={open} /> : <p className="text-xs text-secondary">Type <kbd className="rounded bg-[var(--surface-strong)] px-1">[[</kbd> on another page to link it here.</p>}
    </SideBlock>
    {outgoing.length > 0 && <SideBlock title={`Links to (${outgoing.length})`}><PageLinks notes={outgoing} open={open} /></SideBlock>}
    <SideBlock title="Tags"><Tags note={note} onChange={tags => act(s => updateNotebookNote(s, note.id, { tags }))} /></SideBlock>
    <SideBlock title="Page">
      <dl className="space-y-1 text-xs text-secondary">
        <div className="flex justify-between"><dt>Created</dt><dd>{dateLabel(note.createdAt)}</dd></div>
        <div className="flex justify-between"><dt>Edited</dt><dd>{shortDate(note.updatedAt)}</dd></div>
        <div className="flex justify-between"><dt>Words</dt><dd>{notebookContentText(note.content).split(/\s+/).filter(Boolean).length}</dd></div>
        <div className="flex justify-between"><dt>Pen strokes</dt><dd>{ink.data.strokes.length}</dd></div>
      </dl>
    </SideBlock>
  </aside>;

  return <div className={shell(prefs.full)}>
    <div className="hidden w-72 shrink-0 lg:block">{sidebar}</div>
    {navOpen && <div className="fixed inset-0 z-[75] flex lg:hidden" onClick={() => setNavOpen(false)}>
      <div className="h-full w-[85vw] max-w-xs bg-primary-light shadow-2xl" onClick={e => e.stopPropagation()}>{sidebar}</div>
      <div className="flex-1 bg-black/40" />
    </div>}
    <section className="flex min-w-0 flex-1 flex-col" aria-label="Page">
      {toolbar}
      {openTabs.length>0&&<div aria-label="Open notebook pages" className="flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--surface-border)] bg-[var(--surface)] px-2 py-1">{openTabs.map(tab=><div key={tab.id} className={"flex min-w-0 shrink-0 items-center gap-1 rounded-lg border px-1 "+(tab.id===note?.id?"border-accent bg-[var(--surface-strong)]":"border-[var(--surface-border)]")}><button type="button" aria-current={tab.id===note?.id?"page":undefined} className="max-w-44 min-h-9 truncate px-2 text-left text-xs font-semibold" onClick={()=>open(tab.id)}>{tab.title}</button><button type="button" className="grid size-8 place-items-center rounded-md hover:bg-[var(--surface-strong)]" onClick={()=>closeTab(tab.id)} aria-label={"Close tab: "+tab.title}><X size={13}/></button></div>)}</div>}
      <div className="flex min-h-0 flex-1">
        <div ref={scroller} className="nb-desk min-w-0 flex-1 overflow-y-auto overscroll-contain px-2 py-4 sm:px-6 sm:py-8">
          {note&&canvasOpen?<div className="mx-auto max-w-[1200px] min-h-[60vh]"><header className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs text-secondary">Visual workspace</p><h2 className="text-lg font-bold">{note.title}</h2></div><button type="button" className="hub-soft" onClick={()=>showCanvas(false)}>Return to paper</button></header><NotebookCanvas key={scope+":"+note.id} storageKey={notebookWorkspaceCanvasKey(scope,note.id)} notes={active} onOpenNote={open} onCreateNote={addIdeaPage}/></div>:note ? <article key={note.id} className={`nb-paper nb-paper-${paper} @container relative mx-auto max-w-[820px] rounded-sm shadow-[0_1px_2px_rgba(0,0,0,.12),0_12px_40px_-12px_rgba(0,0,0,.35)]`}
            style={{ ["--nb-offset" as string]: `${ruleOffset}px` }}>
            <div className="grid">
              <div className="col-start-1 row-start-1" style={{ aspectRatio: `${handwritingPage.width} / ${inkHeight}` }} aria-hidden="true" />
              <div ref={pageBody} className="col-start-1 row-start-1 min-w-0 self-start">
                <header className="px-[clamp(1rem,5cqw,3.5rem)] pb-2 pt-10">
                  <div className="flex items-center gap-2 text-[0.72rem] text-[var(--nb-muted)]">
                    <span className="size-2 rounded-full" style={{ background: colourOf(note.sectionId) }} aria-hidden="true" />
                    {state.notebooks.find(b => b.id === state.sections.find(s => s.id === note.sectionId)?.notebookId)?.title} › {state.sections.find(s => s.id === note.sectionId)?.title}
                    <span className="ml-auto flex items-center gap-0.5">
                      <button type="button" onClick={() => act(s => updateNotebookNote(s, note.id, { favorite: !note.favorite }))} aria-pressed={note.favorite} aria-label={note.favorite ? "Unstar page" : "Star page"} className="grid size-8 place-items-center rounded-md hover:bg-black/5">
                        <Star className={`size-4 ${note.favorite ? "fill-amber-400 text-amber-400" : ""}`} aria-hidden="true" /></button>
                      <button type="button" onClick={printPage} aria-label="Print page" title="Print or save as PDF" className="grid size-8 place-items-center rounded-md hover:bg-black/5"><Printer className="size-4" aria-hidden="true" /></button>
                      <button type="button" onClick={()=>void duplicatePage()} disabled={copying} aria-label="Duplicate page" title="Duplicate" className="grid size-8 place-items-center rounded-md hover:bg-black/5"><Copy className="size-4" aria-hidden="true" /></button>
                      <button type="button" onClick={() => {
                        const target={id:note.id,title:note.title};
                        if(!window.confirm(`Move “${target.title}” and its subpages to Trash? You can restore them later.`))return;
                        if(!ink.flush()||!flush())return;
                        let changed=false;
                        const saved=commit(s=>{const next=trashVisibleNotebookNote(s,target);changed=next!==s;return next;});
                        if(saved&&changed){setTabs(t=>t.filter(id=>id!==target.id));setNoteId("");setNotice(`Moved “${target.title}” to Trash.`);}
                        else if(saved)setNotice("That page changed in another tab. Review it before trying again.");
                      }} aria-label={`Move page to trash: ${note.title}`} title={`Move “${note.title}” to Trash`} className="grid size-8 place-items-center rounded-md hover:bg-black/5"><Trash2 className="size-4" aria-hidden="true" /></button>
                    </span>
                  </div>
                  <input id="studio-title" key={note.id+":"+externalVersion} defaultValue={note.title === "Untitled page" ? "" : note.title} placeholder="Untitled page" aria-label="Page title"
                    onChange={e => { const title = e.target.value || "Untitled page"; update(s => updateNotebookNote(s, note.id, { title })); }}
                    className="mt-2 w-full bg-transparent text-[2rem] font-extrabold leading-[3rem] tracking-tight text-[var(--nb-text)] placeholder:text-[var(--nb-muted)] focus:outline-none" />
                  <p className="text-xs leading-8 text-[var(--nb-muted)]">{dateLabel(note.createdAt)}{note.tags.length ? " · " + note.tags.map(t => "#" + t).join(" ") : ""}</p>
                </header>
                <div className="nb-editor text-[var(--nb-text)]">
                  <NotebookEditor key={note.id} variant="page" noteId={note.id} content={note.content} contentVersion={externalVersion}
                    onChange={content => update(s => updateNotebookNote(s, note.id, { content }))}
                    onWikiLink={id => open(id)} knownNotes={active.map(({ id, title }) => ({ id, title }))} />
                </div>
              </div>
            </div>
            {ink.ready && <HandwritingLayer key={note.id} shape={shape} constrain={constrain} data={{ ...ink.data, height: inkHeight }} onChange={next => { ink.change(next); }} tool={tool}
              settings={prefs} penOnly={prefs.penOnly} onPenSeen={() => { if (!prefs.penOnly) setStudioPrefs({ penOnly: true }); }}
              scroller={scroller} history={{ push: before => setUndo({ id: note.id, past: [...history.past.slice(-49), before], future: [] }) }} />}
          </article> : <Welcome onNew={() => newPage()} onExample={() => act(s => { const r = addNotebookExample(s); return { state: r.state, id: r.id }; }, open)} />}
          {note && <p className="mx-auto mt-4 max-w-[820px] text-center text-[0.72rem] text-secondary">
            {writing ? <>Writing mode. Use a stylus, finger or mouse{prefs.penOnly ? " (fingers scroll while Pen only is on)" : ""}. Press <kbd>T</kbd> to type again.</>
              : <>Type <kbd className="rounded bg-[var(--surface-strong)] px-1">/</kbd> for blocks, <kbd className="rounded bg-[var(--surface-strong)] px-1">[[</kbd> to link a page. Pick the pen to write by hand.</>}
            {ink.error && <span className="block text-red-500" role="alert">{ink.error}</span>}
          </p>}
        </div>
        {sidePanel}
      </div>
      <footer className="flex items-center gap-2 border-t border-[var(--surface-border)] px-3 py-1 text-[0.7rem] text-secondary">
        <span className={`size-1.5 rounded-full ${status.kind === "error" ? "bg-red-500" : status.kind === "dirty" ? "bg-amber-400" : "bg-emerald-500"}`} aria-hidden="true" />
        <span role="status">{status.kind === "error" ? status.message : status.kind === "dirty" ? "Saving…" : "Saved on this device"}</span>
        {notice&&<span role="status" className="text-xs">{notice}</span>}
        <span className="ml-auto hidden sm:inline">{active.length} page{active.length === 1 ? "" : "s"} · {state.notebooks.length} notebook{state.notebooks.length === 1 ? "" : "s"}</span>
      </footer>
    </section>
  </div>;
}

function shell(full: boolean) {
  return full ? "fixed inset-0 z-[60] flex bg-primary text-foreground" : "flex h-[calc(100dvh-15.5rem)] min-h-[32rem] overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-primary-light text-foreground";
}

function Swatch({ colour, label, on, pick }: { colour: string; label: string; on: boolean; pick: () => void }) {
  return <button type="button" onClick={pick} aria-pressed={on} aria-label={`${label[0].toUpperCase()}${label.slice(1)}`} title={label}
    className={`grid size-7 shrink-0 place-items-center rounded-full ${on ? "ring-2 ring-accent ring-offset-2 ring-offset-[var(--color-primary-light)]" : ""}`}>
    <span className="nb-swatch size-4 rounded-full border border-black/10" style={{ background: colour }} />
  </button>;
}

function PaperPicker({ paper, onPick }: { paper: Paper; onPick: (p: Paper) => void }) {
  return <label className="flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs text-secondary hover:bg-[var(--surface-strong)]">
    <span className="hidden 2xl:inline">Paper</span>
    <select value={paper} onChange={e => onPick(e.target.value as Paper)} className="bg-transparent font-semibold text-foreground focus:outline-none" aria-label="Paper">
      {(Object.keys(paperNames) as Paper[]).map(p => <option key={p} value={p}>{paperNames[p]}</option>)}
    </select>
  </label>;
}

function RenameField({ rename, setRename, onSave }: { rename: Rename; setRename: (r?: Rename) => void; onSave: (v: string) => void }) {
  return <form className="flex-1" onSubmit={e => { e.preventDefault(); onSave(rename.value); setRename(undefined); }}>
    <input autoFocus value={rename.value} onChange={e => setRename({ ...rename, value: e.target.value })} onBlur={() => { onSave(rename.value); setRename(undefined); }}
      onKeyDown={e => { if (e.key === "Escape") setRename(undefined); }} aria-label={`Rename ${rename.kind}`}
      className="min-h-8 w-full rounded-lg border border-accent bg-primary-light px-2 text-sm focus:outline-none" />
  </form>;
}

function SideBlock({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mb-5"><h3 className="mb-2 text-[0.68rem] font-bold uppercase tracking-wider text-secondary">{title}</h3>{children}</section>;
}

function PageLinks({ notes, open }: { notes: NotebookNote[]; open: (id: string) => void }) {
  return <ul className="space-y-1">{notes.slice(0, 20).map(n => <li key={n.id}>
    <button type="button" onClick={() => open(n.id)} className="flex w-full items-start gap-1.5 rounded-lg p-1.5 text-left hover:bg-[var(--surface-strong)]">
      <Link2 className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
      <span className="min-w-0"><strong className="block truncate text-[0.8rem]">{n.title}</strong><span className="block truncate text-[0.7rem] text-secondary">{snippet(n)}</span></span>
    </button></li>)}</ul>;
}

function Tags({ note, onChange }: { note: NotebookNote; onChange: (tags: string[]) => void }) {
  const [value, setValue] = useState("");
  return <div>
    <ul className="mb-2 flex flex-wrap gap-1">{note.tags.map(t => <li key={t} className="flex items-center gap-1 rounded-full bg-[var(--surface-strong)] py-0.5 pl-2 pr-1 text-xs">#{t}
      <button type="button" onClick={() => onChange(note.tags.filter(x => x !== t))} aria-label={`Remove tag ${t}`} className="grid size-4 place-items-center rounded-full hover:bg-black/10"><X className="size-3" aria-hidden="true" /></button></li>)}</ul>
    <form onSubmit={e => { e.preventDefault(); const t = value.trim().replace(/^#/, "").slice(0, 40); if (t && !note.tags.includes(t) && note.tags.length < 16) onChange([...note.tags, t]); setValue(""); }}>
      <input value={value} onChange={e => setValue(e.target.value)} placeholder="Add a tag" aria-label="Add a tag" className="min-h-8 w-full rounded-lg border border-[var(--surface-border)] bg-primary-light px-2 text-xs focus:outline-none" />
    </form>
  </div>;
}

function Welcome({ onNew, onExample }: { onNew: () => void; onExample: () => void }) {
  const features = [
    ["Notebooks, sections, pages", "Organise like a binder. Subpages nest inside pages."],
    ["Type or write by hand", "Pressure-sensitive pen, highlighter, eraser and lasso. Works with Apple Pencil and Windows pens."],
    ["Blocks with /", "Headings, to-dos, tables, callouts, equations and toggles."],
    ["Linked thinking", "Type [[ to link pages, then follow the backlinks."],
  ];
  return <div className="mx-auto max-w-2xl py-10 text-center">
    <Sparkles className="mx-auto size-10 text-brain" aria-hidden="true" />
    <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Your study notebook</h2>
    <p className="mt-2 text-secondary">Everything you write stays on this device.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      <button type="button" onClick={onNew} className="flex min-h-11 items-center gap-2 rounded-full bg-[var(--site-action)] px-5 font-semibold text-white hover:opacity-90"><FilePlus2 className="size-4" aria-hidden="true" />Start a page</button>
      <button type="button" onClick={onExample} className="min-h-11 rounded-full border border-[var(--surface-border-strong)] px-5 font-semibold hover:bg-[var(--surface-strong)]">Try an example notebook</button>
    </div>
    <ul className="mt-10 grid gap-3 text-left sm:grid-cols-2">{features.map(([t, d]) => <li key={t} className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4"><strong className="block text-sm">{t}</strong><span className="text-xs text-secondary">{d}</span></li>)}</ul>
  </div>;
}
