import { cleanPaperCorrections, type NotebookPaperCorrection } from "./notebookPaperCorrections";
import { sanitizeNotebookRecall, type NotebookRecallCard } from "./notebookRecall";
import type { JSONContent } from "@tiptap/core";
import { sanitizeNotebookInk, type NotebookInkStroke } from "./notebookInk";

import { validateNotebookPaperWork, type NotebookPaperCapture } from "./notebookPaperCapture";
import { sanitizeNotebookSources, type NotebookSourceReference } from "./notebookSources";

export const NOTEBOOK_VERSION = 1 as const;
export const NOTEBOOK_LIMITS = {
  notebooks: 80, sections: 500, notes: 1200, title: 160, tags: 16,
  tagLength: 40, links: 100, noteText: 100_000, noteNodes: 12_000, depth: 32, versions: 8, pageDepth: 12,
} as const;

export interface Notebook {
  id: string; title: string; createdAt: number; updatedAt: number;
}
export interface NotebookSection extends Notebook {
  notebookId: string;
  coursePath?: string;
  /** Association for a restored copy, not a default filing destination. */
  restoredCoursePath?: string;
  purpose?: "general";
}
export interface NotebookResource {
  href: string; title: string;
}
export interface NotebookNoteVersion {
  id: string; title: string; savedAt: number; content: JSONContent;
}
export interface NotebookNote extends Notebook {
  sectionId: string;
  parentId?: string;
  archivedWith?: string;
  content: JSONContent;
  tags: string[];
  favorite: boolean;
  archivedAt: number | null;
  links: string[];
  resource?: NotebookResource;
  versions?: NotebookNoteVersion[];
  ink?: NotebookInkStroke[];
  recall?: NotebookRecallCard[];
  dailyDate?: string;
  captureId?: string;
  paperWork?: NotebookPaperCapture;
  paperCorrections?: NotebookPaperCorrection[];
  sources?: NotebookSourceReference[];
}
export interface NotebookState {
  version: typeof NOTEBOOK_VERSION;
  notebooks: Notebook[];
  sections: NotebookSection[];
  notes: NotebookNote[];
}
export interface NotebookSearchOptions {
  notebookId?: string; sectionId?: string; includeTrash?: boolean;
  onlyTrash?: boolean; favorite?: boolean; tag?: string; parentId?: string | null; now?:number;
}

const notebookCoursePattern = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
export function notebookCoursePath(value: unknown): string | undefined {
  return typeof value === "string" && value.length <= 210 && notebookCoursePattern.exec(value)?.[0] === value ? value : undefined;
}
export const defaultNotebookHomeId = "study-notebook";
export const defaultGeneralNotebookSectionId = "general-notes";

const idPattern = /^[a-zA-Z0-9_-]{1,100}$/;
export const isNotebookId = (input: unknown): input is string => typeof input === "string" && idPattern.test(input);
export const notebookNewId = (): string => globalThis.crypto.randomUUID();
const cleanTitle = (title: string, fallback: string) => title.trim().replace(/\s+/g, " ").slice(0, NOTEBOOK_LIMITS.title) || fallback;
const date = (now: number) => Number.isSafeInteger(now) && now >= 0 ? now : Date.now();
export function isNotebookDay(value:unknown):value is string {
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const day=new Date(value+"T12:00:00Z");
  return Number.isFinite(day.getTime())&&day.toISOString().slice(0,10)===value;
}
export const notebookBlankContent = (): JSONContent => ({ type: "doc", content: [{ type: "paragraph" }] });
export const emptyNotebookState = (): NotebookState => ({ version: NOTEBOOK_VERSION, notebooks: [], sections: [], notes: [] });
export function initialNotebookState(): NotebookState {
  const now = Date.now();
  return {
    version: NOTEBOOK_VERSION,
    notebooks: [{ id: defaultNotebookHomeId, title: "Study notebook", createdAt: now, updatedAt: now }],
    sections: [{ id: defaultGeneralNotebookSectionId, notebookId: defaultNotebookHomeId, title: "General", purpose: "general", createdAt: now, updatedAt: now }],
    notes: [],
  };
}
function addResult(state: NotebookState, id = "") {
  return { state, id };
}

export function createNotebook(state: NotebookState, title: string, now = Date.now()) {
  if (state.notebooks.length >= NOTEBOOK_LIMITS.notebooks) return addResult(state);
  const id = notebookNewId();
  const record = { id, title: cleanTitle(title, "Untitled notebook"), createdAt: date(now), updatedAt: date(now) };
  return addResult({ ...state, notebooks: [...state.notebooks, record] }, id);
}
export function createNotebookSection(state: NotebookState, notebookId: string, title: string, now = Date.now()) {
  if (!state.notebooks.some(x => x.id === notebookId) || state.sections.length >= NOTEBOOK_LIMITS.sections) return addResult(state);
  const id = notebookNewId();
  const record = { id, notebookId, title: cleanTitle(title, "Untitled section"), createdAt: date(now), updatedAt: date(now) };
  return addResult({ ...state, sections: [...state.sections, record] }, id);
}
export function createNotebookNote(state: NotebookState, sectionId: string, title: string, resource?: NotebookResource, now = Date.now()) {
  if (!state.sections.some(x => x.id === sectionId) || state.notes.length >= NOTEBOOK_LIMITS.notes) return addResult(state);
  const id = notebookNewId();
  const record: NotebookNote = {
    id, sectionId, title: cleanTitle(title, "Untitled page"), createdAt: date(now), updatedAt: date(now),
    content: notebookBlankContent(), tags: [], favorite: false, archivedAt: null, links: [],
  };
  const valid = validNotebookResource(resource);
  if (valid) record.resource = valid;
  return addResult({ ...state, notes: [...state.notes, record] }, id);
}

export function notebookParentChain(state: NotebookState, id: string): NotebookNote[] {
  const byId = new Map(state.notes.map(note => [note.id, note]));
  const chain: NotebookNote[] = [];
  const seen = new Set([id]);
  let parent = byId.get(id)?.parentId;
  while (parent && !seen.has(parent)) {
    seen.add(parent);
    const note = byId.get(parent);
    if (!note) break;
    chain.unshift(note);
    parent = note.parentId;
  }
  return chain;
}
export function notebookSubpages(state: NotebookState, parentId: string, includeTrash = false) {
  return state.notes.filter(note => note.parentId === parentId && (includeTrash || note.archivedAt === null));
}
export function createNotebookSubpage(state: NotebookState, parentId: string, title: string, resource?: NotebookResource, now = Date.now()) {
  const parent = state.notes.find(note => note.id === parentId && note.archivedAt === null);
  if (!parent || notebookParentChain(state, parent.id).length + 1 > NOTEBOOK_LIMITS.pageDepth) return addResult(state);
  const result = createNotebookNote(state, parent.sectionId, title, resource, now);
  if (!result.id) return result;
  return addResult(reparentNotebookNote(result.state, result.id, parentId, now), result.id);
}

// Includes individually trashed descendants so section changes never orphan their saved parent links.
function pageSubtree(state: NotebookState, id: string) {
  const children = new Map<string, NotebookNote[]>();
  for (const note of state.notes) {
    if (!note.parentId) continue;
    const set = children.get(note.parentId) ?? [];
    set.push(note);
    children.set(note.parentId, set);
  }
  const ids = new Set([id]);
  const queue: Array<[string, number]> = [[id, 0]];
  let height = 0;
  for (let i = 0; i < queue.length; i++) {
    const [parentId, depth] = queue[i];
    height = Math.max(height, depth);
    for (const child of children.get(parentId) ?? []) {
      if (ids.has(child.id)) continue;
      ids.add(child.id); queue.push([child.id, depth + 1]);
    }
  }
  return { ids, height };
}
function relocateNotebookNote(state: NotebookState, id: string, sectionId: string, parentId: string | undefined, now: number) {
  const current = state.notes.find(note => note.id === id && note.archivedAt === null);
  if (!current || !state.sections.some(section => section.id === sectionId) ||
      (current.parentId === parentId && current.sectionId === sectionId)) return state;
  const { ids, height } = pageSubtree(state, id);
  if (parentId) {
    if (ids.has(parentId)) return state;
    const parent = state.notes.find(note => note.id === parentId && note.sectionId === sectionId && note.archivedAt === null);
    if (!parent || notebookParentChain(state, parentId).length + 1 + height > NOTEBOOK_LIMITS.pageDepth) return state;
  }
  return { ...state, notes: state.notes.map(note => {
    if (!ids.has(note.id)) return note;
    const updated = { ...note, sectionId, updatedAt: date(now) };
    if (note.id === id) {
      if (parentId) updated.parentId = parentId;
      else delete updated.parentId;
    }
    return updated;
  }) };
}
export function reparentNotebookNote(state: NotebookState, id: string, parentId?: string, now = Date.now()) {
  const target = state.notes.find(note => note.id === (parentId ?? id));
  return target ? relocateNotebookNote(state, id, target.sectionId, parentId, now) : state;
}
export function renameNotebook(state: NotebookState, id: string, title: string, now = Date.now()) {
  return { ...state, notebooks: state.notebooks.map(item => item.id === id ? { ...item, title: cleanTitle(title, "Untitled notebook"), updatedAt: date(now) } : item) };
}
export function renameNotebookSection(state: NotebookState, id: string, title: string, now = Date.now()) {
  return { ...state, sections: state.sections.map(item => item.id === id ? { ...item, title: cleanTitle(title, "Untitled section"), updatedAt: date(now) } : item) };
}

function normalizeTags(tags: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tag of tags) {
    if (typeof tag !== "string") continue;
    const trimmed = tag.trim().replace(/^#+/, "").replace(/\s+/g, " ").slice(0, NOTEBOOK_LIMITS.tagLength);
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= NOTEBOOK_LIMITS.tags) break;
  }
  return result;
}
export type NotebookNotePatch = Partial<Pick<NotebookNote, "sectionId" | "title" | "content" | "favorite" | "links" | "tags" | "ink" | "recall" | "dailyDate" | "captureId" | "paperWork" | "paperCorrections" | "sources">> & { resource?: NotebookResource | null };
export function updateNotebookNote(state: NotebookState, id: string, patch: NotebookNotePatch, now = Date.now()) {
  if (patch.sectionId && state.notes.some(note => note.id === id && note.sectionId !== patch.sectionId)) {
    state = relocateNotebookNote(state, id, patch.sectionId, undefined, now);
  }
  const index = state.notes.findIndex(item => item.id === id);
  if (index < 0) return state;
  const current = state.notes[index];
  if (current.archivedAt !== null) return state;
  const next = { ...current, updatedAt: date(now) };
  if (typeof patch.title === "string") next.title = cleanTitle(patch.title, "Untitled page");
  if (typeof patch.favorite === "boolean") next.favorite = patch.favorite;
  if (patch.tags) next.tags = normalizeTags(patch.tags);
  if (patch.ink !== undefined) next.ink = sanitizeNotebookInk(patch.ink);
  if (patch.recall !== undefined) next.recall = sanitizeNotebookRecall(patch.recall);
  if (patch.sources !== undefined) next.sources = sanitizeNotebookSources(patch.sources);
  if (isNotebookDay(patch.dailyDate)) next.dailyDate = patch.dailyDate;
  if (isNotebookId(patch.captureId)) next.captureId = patch.captureId;
  if(patch.paperCorrections!==undefined){
    const corrections=cleanPaperCorrections(patch.paperCorrections);
    if(corrections)next.paperCorrections=corrections;
  }
  if (patch.paperWork) {
    const work = validateNotebookPaperWork(patch.paperWork);
    if (work) next.paperWork = work;
  }
  if (patch.links) next.links = [...new Set(patch.links.filter(link => link !== id && state.notes.some(x => x.id === link && x.archivedAt === null)))].slice(0, NOTEBOOK_LIMITS.links);
  if (patch.content) {
    const safe = sanitizeNotebookContent(patch.content);
    if (safe) next.content = safe;
  }
  if (patch.resource === null) delete next.resource;
  else if (patch.resource) {
    const safe = validNotebookResource(patch.resource);
    if (safe) next.resource = safe;
  }
  return { ...state, notes: state.notes.map((item, i) => i === index ? next : item) };
}
export function moveNotebookNote(state: NotebookState, id: string, sectionId: string, now = Date.now()) {
  return relocateNotebookNote(state, id, sectionId, undefined, now);
}
export function duplicateNotebookNote(state: NotebookState, id: string, now = Date.now()) {
  const source = state.notes.find(item => item.id === id && item.archivedAt === null);
  if (!source) return addResult(state);
  const next = createNotebookNote(state, source.sectionId, `${source.title.slice(0, NOTEBOOK_LIMITS.title - 7)} (copy)`, source.resource, now);
  if (!next.id) return next;
  const copied = updateNotebookNote(next.state, next.id, { content: source.content, tags: source.tags, links: source.links, ink: source.ink, paperWork: source.paperWork, paperCorrections:source.paperCorrections, sources: source.sources, recall: source.recall?.map(card=>({id:notebookNewId(),prompt:card.prompt,answer:card.answer,createdAt:now,dueAt:now,step:0,attempts:0})) }, now);
  return addResult(source.parentId ? reparentNotebookNote(copied, next.id, source.parentId, now) : copied, next.id);
}
/** Resolve the initial page only once per mounted workspace. An explicit empty
 * selection stays empty; changes in another tab must never retarget page actions. */
export function notebookInitialPageId(notes: readonly NotebookNote[], selected?: string): string {
  return selected !== undefined ? selected : [...notes].filter(n => !n.archivedAt).sort((a,b)=>b.updatedAt-a.updatedAt)[0]?.id ?? "";
}

/** A named page action must still identify the same active, visible page.
 * Never fall back to a different note or a newly renamed page after a sync. */
export function trashVisibleNotebookNote(state: NotebookState, target: Pick<NotebookNote,"id"|"title">, now=Date.now()) {
  const current=state.notes.find(n=>n.id===target.id && n.archivedAt===null);
  return current?.title===target.title ? trashNotebookNote(state,target.id,now) : state;
}
export function trashNotebookNote(state: NotebookState, id: string, now = Date.now()) {
  const current = state.notes.find(note => note.id === id && note.archivedAt === null);
  if (!current) return state;
  const { ids } = pageSubtree(state, id);
  return { ...state, notes: state.notes.map(item => item.archivedAt === null && ids.has(item.id)
    ? { ...item, archivedAt: date(now), updatedAt: date(now), ...(item.id !== id && { archivedWith: id }) } : item) };
}
export function restoreNotebookNote(state: NotebookState, id: string, now = Date.now()) {
  const current = state.notes.find(note => note.id === id && note.archivedAt !== null);
  if (!current) return state;
  const { ids } = pageSubtree(state, id);
  const marker = current.archivedWith ?? current.id;
  const activeParent = notebookParentChain(state, id).filter(note => note.archivedAt === null).at(-1)?.id;
  return { ...state, notes: state.notes.map(item => {
    if (item.id !== id && (!ids.has(item.id) || item.archivedWith !== marker)) return item;
    const restored = { ...item, archivedAt: null, updatedAt: date(now) };
    delete restored.archivedWith;
    if (item.id === id) {
      if (activeParent) restored.parentId = activeParent;
      else delete restored.parentId;
    }
    return restored;
  }) };
}
export function deleteNotebookNote(state: NotebookState, id: string) {
  const current = state.notes.find(note => note.id === id && note.archivedAt !== null);
  if (!current) return state;
  return { ...state, notes: state.notes.filter(item => item.id !== id).map(item => {
    if (!item.links.includes(id) && item.parentId !== id && item.archivedWith !== id) return item;
    const updated = { ...item, links: item.links.filter(link => link !== id) };
    if (item.parentId === id) {
      if (current.parentId) updated.parentId = current.parentId;
      else delete updated.parentId;
    }
    if (item.archivedWith === id) delete updated.archivedWith;
    return updated;
  }) };
}
export function checkpointNotebookNote(state: NotebookState, id: string, now = Date.now()) {
  return { ...state, notes: state.notes.map(item => {
    if (item.id !== id || item.archivedAt !== null) return item;
    const previous = item.versions?.[0];
    if (previous?.title === item.title && JSON.stringify(previous.content) === JSON.stringify(item.content)) return item;
    const snapshot = { id: notebookNewId(), title: item.title, content: item.content, savedAt: date(now) };
    return { ...item, versions: [snapshot, ...item.versions ?? []].slice(0, NOTEBOOK_LIMITS.versions) };
  }) };
}
export function restoreNotebookNoteVersion(state: NotebookState, id: string, versionId: string, now = Date.now()) {
  const current = state.notes.find(item => item.id === id);
  const snapshot = current?.versions?.find(item => item.id === versionId);
  return current && snapshot ? updateNotebookNote(checkpointNotebookNote(state, id, now), id, { title: snapshot.title, content: snapshot.content }, now) : state;
}

const normalizeSearch = (input: string) => input.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
export function notebookContentText(content: JSONContent): string {
  if (content.type === "text") return content.text ?? "";
  if (content.type === "notebookMath") return String(content.attrs?.formula ?? "");
  if (content.type === "hardBreak") return " ";
  if (content.type === "notebookToggle") return String(content.attrs?.title ?? "") + " " + (content.content ?? []).map(notebookContentText).join(" ");
  const separator = ["paragraph", "heading", "codeBlock"].includes(content.type ?? "") ? "" : " ";
  return (content.content ?? []).map(notebookContentText).join(separator);
}
// Editing one page reuses the indexed text of every other page in this browser session.
const notebookTextIndex=new WeakMap<JSONContent,string>();
const indexNotebookText=(body:JSONContent)=>{
  const indexed=notebookTextIndex.get(body);if(indexed!==undefined)return indexed;
  const content=normalizeSearch(notebookContentText(body));
  notebookTextIndex.set(body,content);return content;
};
export function searchNotebookNotes(state: NotebookState, query: string, options: NotebookSearchOptions = {}) {
  const sections = new Map(state.sections.map(section => [section.id, section]));
  const notebooks = new Map(state.notebooks.map(notebook => [notebook.id, notebook]));
  const needle = normalizeSearch(query).trim().slice(0, 300);
  const tokens = needle.match(/"[^"]+"|\S+/g)?.slice(0, 20) ?? [];
  const operators = new Set(tokens.filter(term => ["is:favorite", "is:favourite", "has:resource", "has:ink", "has:subpages", "has:cards", "is:daily", "is:due", "in:trash"].includes(term)));
  const terms = tokens.filter(term => !operators.has(term)).map(term => term.replace(/^"|"$/g, ""));
  const activeParents = operators.has("has:subpages") ? new Set(state.notes.filter(note => note.archivedAt === null && note.parentId).map(note => note.parentId)) : undefined;
  const now=operators.has("is:due")?(options.now??Date.now()):0;
  const tag = options.tag ? normalizeSearch(options.tag.replace(/^#/, "").trim()) : "";
  const result: { note: NotebookNote; score: number }[] = [];
  for (const note of state.notes) {
    if (options.onlyTrash || operators.has("in:trash") ? note.archivedAt === null : !options.includeTrash && note.archivedAt !== null) continue;
    if ((operators.has("is:favorite") || operators.has("is:favourite")) && !note.favorite) continue;
    if (operators.has("has:resource") && !note.resource && !note.sources?.length) continue;
    if (operators.has("has:ink") && !note.ink?.length) continue;
    if (activeParents && !activeParents.has(note.id)) continue;
    if (operators.has("has:cards") && !note.recall?.length) continue;
    if (operators.has("is:due") && !note.recall?.some(card=>!card.suspended&&card.dueAt<=now)) continue;
    if (operators.has("is:daily") && !note.dailyDate) continue;
    if (options.parentId !== undefined && (note.parentId ?? null) !== options.parentId) continue;
    if (options.favorite !== undefined && note.favorite !== options.favorite) continue;
    const section = sections.get(note.sectionId);
    if (options.sectionId && note.sectionId !== options.sectionId) continue;
    if (options.notebookId && section?.notebookId !== options.notebookId) continue;
    const tags = note.tags.map(normalizeSearch);
    if (tag && !tags.includes(tag)) continue;
    const title = normalizeSearch(note.title);
    const context = terms.length?[note.resource?.title,...note.sources?.map(source=>source.title)??[],section?.title,section&&notebooks.get(section.notebookId)?.title].filter(Boolean).join(" "):"";
    let content:string|undefined;
    const readContent=()=>content??=(indexNotebookText(note.content)+" "+normalizeSearch(context));
    if (!terms.every(term => term.startsWith("#") ? tags.includes(term.slice(1)) : title.includes(term) || tags.some(item => item.includes(term)) || readContent().includes(term))) continue;
    const score = !needle ? 0 : (title === needle ? 100 : title.includes(needle) ? 45 : 0) +
      terms.reduce((total, term) => total + (title.includes(term) ? 10 : 0) + (tags.includes(term.replace(/^#/, "")) ? 20 : 0), 0);
    result.push({ note, score });
  }
  return result.sort((a, b) => b.score - a.score || b.note.updatedAt - a.note.updatedAt || a.note.title.localeCompare(b.note.title)).map(row => row.note);
}

export function notebookWikiHref(id: string) {
  return "/hub?view=notebook&noteId=" + encodeURIComponent(id);
}
export function notebookWikiId(input: unknown) {
  if (typeof input !== "string" || !input.startsWith("/hub?")) return undefined;
  try {
    const url = new URL(input, "https://example.invalid");
    const id = url.searchParams.get("noteId");
    if (url.pathname === "/hub" && url.searchParams.get("view") === "notebook" && isNotebookId(id)) return id;
  } catch { /* Not a notebook URL. */ }
  return undefined;
}
export function notebookLinkedIds(note: NotebookNote): string[] {
  const found = new Set(note.links);
  function visit(node: JSONContent) {
    for (const mark of node.marks ?? []) {
      const key = mark.type === "link" ? notebookWikiId(mark.attrs?.href) : undefined;
      if (key) found.add(key);
    }
    for (const child of node.content ?? []) visit(child);
  }
  visit(note.content);
  found.delete(note.id);
  return Array.from(found);
}
export function notebookNoteLinks(state: NotebookState, noteId: string) {
  const current = state.notes.find(note => note.id === noteId);
  if (!current) return [];
  const links = new Set(notebookLinkedIds(current));
  return state.notes.filter(note => note.archivedAt === null && links.has(note.id));
}
export function notebookBacklinks(state: NotebookState, noteId: string) {
  return state.notes.filter(note => note.archivedAt === null && note.id !== noteId && notebookLinkedIds(note).includes(noteId));
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === "object" && input !== null && !Array.isArray(input);
}
export function safeNotebookHref(input: unknown): string | undefined {
  if (typeof input !== "string") return;
  const value = input.trim();
  if (!value || value.length > 4096 || /[\u0000-\u0020\u007f\\]/.test(value) ||
    /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(value) || value.startsWith("//")) return;
  if (value.startsWith("/")) return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "mailto:" && /^[^@?/#]+@[^@?/#]+$/.test(parsed.pathname) && !parsed.search && !parsed.hash) return parsed.href;
    if (!/^https?:\/\//i.test(value) || parsed.username || parsed.password) return;
    return parsed.href;
  } catch { return; }
}
function isNotebookPdf(href: string) {
  return /\.pdf$/i.test(new URL(href, "https://example.invalid").pathname);
}
export function validNotebookResource(input: unknown): NotebookResource | undefined {
  if (!isRecord(input) || typeof input.title !== "string") return;
  const href = safeNotebookHref(input.href);
  return href ? { href, title: cleanTitle(input.title, "Study resource") } : undefined;
}
const nodeTypes = new Set([
  "doc", "paragraph", "heading", "blockquote", "bulletList", "orderedList", "listItem", "codeBlock",
  "horizontalRule", "hardBreak", "text", "taskList", "taskItem", "table", "tableRow", "tableCell", "tableHeader",
  "inlineMath", "blockMath", "notebookCallout", "notebookMath", "notebookToggle",
]);
const blockTypes = new Set([
  "paragraph", "heading", "blockquote", "bulletList", "orderedList", "codeBlock",
  "horizontalRule", "taskList", "table", "notebookCallout", "notebookToggle", "blockMath",
]);
const inlineTypes = new Set(["text", "hardBreak", "notebookMath"]);
function validNotebookChildren(type: string, children: JSONContent[]) {
  const only = (types: ReadonlySet<string>) => children.every(node => node.type && types.has(node.type));
  if (type === "paragraph" || type === "heading") return only(inlineTypes);
  if (type === "codeBlock") return children.every(node => node.type === "text" && !node.marks?.length);
  if (type === "bulletList" || type === "orderedList") return children.length > 0 && children.every(node => node.type === "listItem");
  if (type === "taskList") return children.length > 0 && children.every(node => node.type === "taskItem");
  if (type === "listItem" || type === "taskItem") return children[0]?.type === "paragraph" && only(blockTypes);
  if (type === "table") return children.length > 0 && children.every(node => node.type === "tableRow");
  if (type === "tableRow") return children.length > 0 && children.every(node => node.type === "tableCell" || node.type === "tableHeader");
  if (type === "doc" || type === "blockquote" || type === "notebookCallout" || type === "notebookToggle" || type === "tableCell" || type === "tableHeader") {
    return (type === "doc" || children.length > 0) && only(blockTypes);
  }
  return children.length === 0;
}
const markTypes = new Set(["bold", "italic", "strike", "underline", "code", "link", "highlight", "textStyle", "subscript", "superscript"]);
const color = (value: unknown) => typeof value === "string" && (/^#[\da-f]{3,8}$/i.test(value) || /^(?:black|white|transparent|red|blue|green|yellow|orange|purple|pink|gray|grey|teal)$/i.test(value)) ? value : undefined;
const shortString = (value: unknown, max: number) => typeof value === "string" ? value.slice(0, max) : undefined;
const integer = (value: unknown, min: number, max: number) => typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max ? value : undefined;
function nodeAttrs(type: string, attrs: Record<string, unknown>): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};
  if (type === "heading") normalized.level = integer(attrs.level, 1, 6) ?? 2;
  if (type === "orderedList") normalized.start = integer(attrs.start, 1, 100_000) ?? 1;
  if (type === "codeBlock" && typeof attrs.language === "string" && /^[a-z\d+-]{1,40}$/i.test(attrs.language)) normalized.language = attrs.language;
  if (type === "taskItem") normalized.checked = attrs.checked === true;
  if (type === "tableCell" || type === "tableHeader") {
    normalized.colspan = integer(attrs.colspan, 1, 100) ?? 1;
    normalized.rowspan = integer(attrs.rowspan, 1, 100) ?? 1;
    normalized.colwidth = Array.isArray(attrs.colwidth) && attrs.colwidth.length <= 100 ? attrs.colwidth.map(x => integer(x, 10, 4000)).filter(x => x !== undefined) : null;
  }
  if ((type === "heading" || type === "paragraph") && typeof attrs.textAlign === "string" && ["left", "center", "right", "justify"].includes(attrs.textAlign)) normalized.textAlign = attrs.textAlign;
  if (type === "inlineMath" || type === "blockMath") normalized.latex = shortString(attrs.latex, 2000) ?? "";
  if (type === "notebookCallout") normalized.tone = ["info", "tip", "question"].includes(String(attrs.tone)) ? attrs.tone : "info";
  if (type === "notebookToggle") normalized.title = cleanTitle(shortString(attrs.title, 120) ?? "", "Details");
  if (type === "notebookMath") normalized.formula = shortString(attrs.formula, 300) ?? "";
  return normalized;
}
function sanitizeMarks(input: unknown): JSONContent["marks"] {
  if (!Array.isArray(input)) return undefined;
  const result: NonNullable<JSONContent["marks"]> = [];
  for (const item of input.slice(0, 16)) {
    if (!isRecord(item) || typeof item.type !== "string" || !markTypes.has(item.type) || result.some(mark => mark.type === item.type)) continue;
    const attrs = isRecord(item.attrs) ? item.attrs : {};
    if (item.type === "link") {
      const href = safeNotebookHref(attrs.href);
      if (href) result.push({ type: item.type, attrs: { href, target: isNotebookPdf(href) ? "_blank" : null, rel: "noopener noreferrer", title: shortString(attrs.title, 200) ?? null } });
    } else if (item.type === "highlight" || item.type === "textStyle") {
      const safeColor = color(attrs.color);
      const style: Record<string, string> = {};
      if (safeColor) style.color = safeColor;
      if (item.type === "textStyle") {
        if (typeof attrs.fontFamily === "string" && ["Sans serif", "Serif", "Monospace"].includes(attrs.fontFamily)) style.fontFamily = attrs.fontFamily;
        if (typeof attrs.fontSize === "string" && ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px"].includes(attrs.fontSize)) style.fontSize = attrs.fontSize;
      }
      result.push({ type: item.type, ...(Object.keys(style).length ? { attrs: style } : {}) });
    } else result.push({ type: item.type });
  }
  return result.length ? result : undefined;
}
export function sanitizeNotebookContent(input: unknown): JSONContent | null {
  if (!isRecord(input) || input.type !== "doc" || !Array.isArray(input.content)) return null;
  let usedNodes = 0, usedText = 0;
  const convert = (item: unknown, depth: number): JSONContent | null => {
    if (++usedNodes > NOTEBOOK_LIMITS.noteNodes || depth > NOTEBOOK_LIMITS.depth || !isRecord(item) || typeof item.type !== "string" || !nodeTypes.has(item.type) || depth > 0 && item.type === "doc") return null;
    if (item.type === "inlineMath" || item.type === "blockMath") {
      const attrs = isRecord(item.attrs) ? item.attrs : {};
      const atom = { type: "notebookMath", attrs: { formula: shortString(attrs.latex, 300) ?? "" } };
      return item.type === "blockMath" ? { type: "paragraph", content: [atom] } : atom;
    }
    const result: JSONContent = { type: item.type };

    if (item.type === "text") {
      if (typeof item.text !== "string" || !item.text || (usedText += item.text.length) > NOTEBOOK_LIMITS.noteText) return null;
      result.text = item.text;
    } else if (item.text !== undefined) return null;
    if (isRecord(item.attrs)) {
      const attrs = nodeAttrs(item.type, item.attrs);
      if (Object.keys(attrs).length) result.attrs = attrs;
    }
    const marks = sanitizeMarks(item.marks);
    if (marks) result.marks = marks;
    if (item.content !== undefined) {
      if (!Array.isArray(item.content) || item.type === "text" || item.content.length > NOTEBOOK_LIMITS.noteNodes) return null;
      const children: JSONContent[] = [];
      for (const child of item.content) {
        const parsed = convert(child, depth + 1);
        if (!parsed) return null;
        children.push(parsed);
      }
      if (children.length) result.content = children;
    }
    return validNotebookChildren(item.type, result.content ?? []) ? result : null;
  };
  const result = convert(input, 0);
  if (result && !result.content) result.content = notebookBlankContent().content;
  return result;
}

const validTime = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
function baseItem(input: unknown): Notebook | null {
  if (!isRecord(input) || !isNotebookId(input.id) || typeof input.title !== "string" || input.title.length > NOTEBOOK_LIMITS.title ||
    typeof input.createdAt !== "number" || typeof input.updatedAt !== "number" || !validTime(input.createdAt) || !validTime(input.updatedAt)) return null;
  return { id: input.id, title: cleanTitle(input.title, "Untitled"), createdAt: input.createdAt, updatedAt: input.updatedAt };
}
export function validateNotebookState(input: unknown): NotebookState | null {
  if (!isRecord(input) || input.version !== NOTEBOOK_VERSION || !Array.isArray(input.notebooks) || !Array.isArray(input.sections) || !Array.isArray(input.notes) ||
    input.notebooks.length > NOTEBOOK_LIMITS.notebooks || input.sections.length > NOTEBOOK_LIMITS.sections || input.notes.length > NOTEBOOK_LIMITS.notes) return null;
  const state = emptyNotebookState();
  const notebookIds = new Set<string>(), sectionIds = new Set<string>(), noteIds = new Set<string>();
  for (const raw of input.notebooks) {
    const base = baseItem(raw);
    if (!base || notebookIds.has(base.id)) return null;
    notebookIds.add(base.id);
    state.notebooks.push(base);
  }
  const courses = new Set<string>();
  let hasGeneral = false;
  for (const raw of input.sections) {
    const base = baseItem(raw);
    if (!base || !isRecord(raw) || !isNotebookId(raw.notebookId) || !notebookIds.has(raw.notebookId) || sectionIds.has(base.id)) return null;
    const coursePath = notebookCoursePath(raw.coursePath);
    const restoredCoursePath = notebookCoursePath(raw.restoredCoursePath);
    const purpose = raw.purpose === "general" ? "general" : undefined;
    if ((raw.coursePath !== undefined && !coursePath) || (raw.purpose !== undefined && !purpose) ||
        (raw.restoredCoursePath !== undefined && (!restoredCoursePath || coursePath || purpose || base.id === defaultGeneralNotebookSectionId)) ||
        (purpose && (hasGeneral || coursePath)) || (coursePath && (courses.has(coursePath) || base.id === defaultGeneralNotebookSectionId))) return null;
    if (coursePath) courses.add(coursePath);
    if (purpose) hasGeneral = true;
    sectionIds.add(base.id);
    state.sections.push({ ...base, notebookId: raw.notebookId, ...(coursePath && {coursePath}), ...(restoredCoursePath && {restoredCoursePath}), ...(purpose && {purpose}) });
  }
  for (const raw of input.notes) {
    const base = baseItem(raw);
    if (!base || !isRecord(raw) || !isNotebookId(raw.sectionId) || !sectionIds.has(raw.sectionId) || noteIds.has(base.id) ||
      typeof raw.favorite !== "boolean" || (raw.archivedAt !== null && (typeof raw.archivedAt !== "number" || !validTime(raw.archivedAt))) ||
      !Array.isArray(raw.links) || raw.links.length > NOTEBOOK_LIMITS.links || !raw.links.every(isNotebookId) || !Array.isArray(raw.tags) ||
      raw.tags.length > NOTEBOOK_LIMITS.tags || !raw.tags.every(tag => typeof tag === "string" && tag.length <= NOTEBOOK_LIMITS.tagLength)) return null;
    if ((raw.parentId !== undefined && !isNotebookId(raw.parentId)) || (raw.archivedWith !== undefined && !isNotebookId(raw.archivedWith))) return null;
    const content = sanitizeNotebookContent(raw.content);
    if (!content) return null;
    const item: NotebookNote = {
      ...base, sectionId: raw.sectionId, favorite: raw.favorite, archivedAt: raw.archivedAt, tags: normalizeTags(raw.tags), links: [...new Set(raw.links.filter(id => id !== base.id))], content,
    };
    if (raw.ink !== undefined) item.ink = sanitizeNotebookInk(raw.ink);
    if (raw.sources !== undefined) item.sources = sanitizeNotebookSources(raw.sources);
    if (raw.recall !== undefined) item.recall = sanitizeNotebookRecall(raw.recall);
    if (isNotebookDay(raw.dailyDate)) item.dailyDate = raw.dailyDate;
    if (isNotebookId(raw.captureId)) item.captureId = raw.captureId;
    if(raw.paperCorrections!==undefined){
      const corrections=cleanPaperCorrections(raw.paperCorrections);
      if(!corrections)return null;
      item.paperCorrections=corrections;
    }
    if (raw.paperWork !== undefined) {
      const work = validateNotebookPaperWork(raw.paperWork);
      if (!work) return null;
      item.paperWork = work;
    }
    if (isNotebookId(raw.parentId)) item.parentId = raw.parentId;
    if (isNotebookId(raw.archivedWith)) item.archivedWith = raw.archivedWith;
    noteIds.add(base.id);
    const resource = validNotebookResource(raw.resource);
    if (resource) item.resource = resource;
    if (raw.versions !== undefined) {
      if (!Array.isArray(raw.versions) || raw.versions.length > NOTEBOOK_LIMITS.versions) return null;
      const versionIds = new Set<string>();
      item.versions = [];
      for (const version of raw.versions) {
        if (!isRecord(version) || !isNotebookId(version.id) || versionIds.has(version.id) || typeof version.title !== "string" ||
          version.title.length > NOTEBOOK_LIMITS.title || typeof version.savedAt !== "number" || !validTime(version.savedAt)) return null;
        const content = sanitizeNotebookContent(version.content);
        if (!content) return null;
        versionIds.add(version.id);
        item.versions.push({ id: version.id, title: cleanTitle(version.title, "Untitled page"), savedAt: version.savedAt, content });
      }
    }
    state.notes.push(item);
  }
  const byId = new Map(state.notes.map(note => [note.id, note]));
  for (const item of state.notes) {
    const visited = new Set([item.id]);
    let cursor = item;
    while (cursor.parentId) {
      const parent = byId.get(cursor.parentId);
      if (!parent || visited.has(parent.id) || visited.size > NOTEBOOK_LIMITS.pageDepth || parent.sectionId !== item.sectionId ||
        (cursor.archivedAt === null && parent.archivedAt !== null)) return null;
      visited.add(parent.id);
      cursor = parent;
    }
    if (item.archivedWith) {
      const root = byId.get(item.archivedWith);
      if (item.archivedAt === null || !root || root.archivedAt === null || root.id === item.id || !visited.has(root.id)) return null;
    }
  }
  return state;
}
