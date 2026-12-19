import type { JSONContent } from "@tiptap/core";
import { sanitizeNotebookInk, type NotebookInkStroke } from "./notebookInk";

export const NOTEBOOK_VERSION = 1 as const;
export const NOTEBOOK_LIMITS = {
  notebooks: 80, sections: 500, notes: 1200, title: 160, tags: 16,
  tagLength: 40, links: 100, noteText: 100_000, noteNodes: 12_000, depth: 32, versions: 8,
} as const;

export interface Notebook {
  id: string; title: string; createdAt: number; updatedAt: number;
}
export interface NotebookSection extends Notebook {
  notebookId: string;
}
export interface NotebookResource {
  href: string; title: string;
}
export interface NotebookNoteVersion {
  id: string; title: string; savedAt: number; content: JSONContent;
}
export interface NotebookNote extends Notebook {
  sectionId: string;
  content: JSONContent;
  tags: string[];
  favorite: boolean;
  archivedAt: number | null;
  links: string[];
  resource?: NotebookResource;
  versions?: NotebookNoteVersion[];
  ink?: NotebookInkStroke[];
}
export interface NotebookState {
  version: typeof NOTEBOOK_VERSION;
  notebooks: Notebook[];
  sections: NotebookSection[];
  notes: NotebookNote[];
}
export interface NotebookSearchOptions {
  notebookId?: string; sectionId?: string; includeTrash?: boolean;
  onlyTrash?: boolean; favorite?: boolean; tag?: string;
}

const idPattern = /^[a-zA-Z0-9_-]{1,100}$/;
export const isNotebookId = (input: unknown): input is string => typeof input === "string" && idPattern.test(input);
export const notebookNewId = (): string => globalThis.crypto.randomUUID();
const cleanTitle = (title: string, fallback: string) => title.trim().replace(/\s+/g, " ").slice(0, NOTEBOOK_LIMITS.title) || fallback;
const date = (now: number) => Number.isSafeInteger(now) && now >= 0 ? now : Date.now();
export const notebookBlankContent = (): JSONContent => ({ type: "doc", content: [{ type: "paragraph" }] });
export const emptyNotebookState = (): NotebookState => ({ version: NOTEBOOK_VERSION, notebooks: [], sections: [], notes: [] });
export function initialNotebookState(): NotebookState {
  const now = Date.now();
  return {
    version: NOTEBOOK_VERSION,
    notebooks: [{ id: "study-notebook", title: "Study notebook", createdAt: now, updatedAt: now }],
    sections: [{ id: "general-notes", notebookId: "study-notebook", title: "General", createdAt: now, updatedAt: now }],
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
export type NotebookNotePatch = Partial<Pick<NotebookNote, "sectionId" | "title" | "content" | "favorite" | "links" | "tags" | "ink">> & { resource?: NotebookResource | null };
export function updateNotebookNote(state: NotebookState, id: string, patch: NotebookNotePatch, now = Date.now()) {
  const index = state.notes.findIndex(item => item.id === id);
  if (index < 0) return state;
  const current = state.notes[index];
  if (current.archivedAt !== null) return state;
  const next = { ...current, updatedAt: date(now) };
  if (typeof patch.title === "string") next.title = cleanTitle(patch.title, "Untitled page");
  if (typeof patch.favorite === "boolean") next.favorite = patch.favorite;
  if (patch.sectionId && state.sections.some(item => item.id === patch.sectionId)) next.sectionId = patch.sectionId;
  if (patch.tags) next.tags = normalizeTags(patch.tags);
  if (patch.ink !== undefined) next.ink = sanitizeNotebookInk(patch.ink);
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
  return updateNotebookNote(state, id, { sectionId }, now);
}
export function duplicateNotebookNote(state: NotebookState, id: string, now = Date.now()) {
  const source = state.notes.find(item => item.id === id && item.archivedAt === null);
  if (!source) return addResult(state);
  const next = createNotebookNote(state, source.sectionId, `${source.title.slice(0, NOTEBOOK_LIMITS.title - 7)} (copy)`, source.resource, now);
  return next.id ? addResult(updateNotebookNote(next.state, next.id, { content: source.content, tags: source.tags, links: source.links, ink: source.ink }, now), next.id) : next;
}
export function trashNotebookNote(state: NotebookState, id: string, now = Date.now()) {
  return { ...state, notes: state.notes.map(item => item.id === id && item.archivedAt === null ? { ...item, archivedAt: date(now), updatedAt: date(now) } : item) };
}
export function restoreNotebookNote(state: NotebookState, id: string, now = Date.now()) {
  return { ...state, notes: state.notes.map(item => item.id === id && item.archivedAt !== null ? { ...item, archivedAt: null, updatedAt: date(now) } : item) };
}
export function deleteNotebookNote(state: NotebookState, id: string) {
  if (!state.notes.some(item => item.id === id && item.archivedAt !== null)) return state;
  return { ...state, notes: state.notes.filter(item => item.id !== id).map(item => item.links.includes(id) ? { ...item, links: item.links.filter(link => link !== id) } : item) };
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
  const separator = ["paragraph", "heading", "codeBlock"].includes(content.type ?? "") ? "" : " ";
  return (content.content ?? []).map(notebookContentText).join(separator);
}
export function searchNotebookNotes(state: NotebookState, query: string, options: NotebookSearchOptions = {}) {
  const sections = new Map(state.sections.map(section => [section.id, section]));
  const notebooks = new Map(state.notebooks.map(notebook => [notebook.id, notebook]));
  const needle = normalizeSearch(query).trim().slice(0, 300);
  const terms = needle.split(/\s+/).filter(Boolean).slice(0, 20);
  const tag = options.tag ? normalizeSearch(options.tag.replace(/^#/, "").trim()) : "";
  const result: { note: NotebookNote; score: number }[] = [];
  for (const note of state.notes) {
    if (options.onlyTrash ? note.archivedAt === null : !options.includeTrash && note.archivedAt !== null) continue;
    if (options.favorite !== undefined && note.favorite !== options.favorite) continue;
    const section = sections.get(note.sectionId);
    if (options.sectionId && note.sectionId !== options.sectionId) continue;
    if (options.notebookId && section?.notebookId !== options.notebookId) continue;
    const tags = note.tags.map(normalizeSearch);
    if (tag && !tags.includes(tag)) continue;
    const title = normalizeSearch(note.title);
    const context = [note.resource?.title, section?.title, section && notebooks.get(section.notebookId)?.title].filter(Boolean).join(" ");
    const text = terms.length > 0 ? normalizeSearch(notebookContentText(note.content) + " " + context) : "";
    if (!terms.every(term => term.startsWith("#") ? tags.includes(term.slice(1)) : title.includes(term) || tags.some(item => item.includes(term)) || text.includes(term))) continue;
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
  if (typeof input !== "string" || input.length > 4096 || /[\u0000-\u0020\u007f\\]/.test(input)) return;
  if (!input.startsWith("/") && !input.startsWith("https://") && !input.startsWith("http://")) return;
  if (input.startsWith("//")) return;
  try {
    const parsed = new URL(input, "https://example.invalid");
    if (parsed.username || parsed.password || !["https:", "http:"].includes(parsed.protocol)) return;
    return input;
  } catch { return; }
}
export function validNotebookResource(input: unknown): NotebookResource | undefined {
  if (!isRecord(input) || typeof input.title !== "string") return;
  const href = safeNotebookHref(input.href);
  return href ? { href, title: cleanTitle(input.title, "Study resource") } : undefined;
}
const nodeTypes = new Set([
  "doc", "paragraph", "heading", "blockquote", "bulletList", "orderedList", "listItem", "codeBlock",
  "horizontalRule", "hardBreak", "text", "taskList", "taskItem", "table", "tableRow", "tableCell", "tableHeader",
  "inlineMath", "blockMath", "notebookCallout", "notebookMath",
]);
const blockTypes = new Set([
  "paragraph", "heading", "blockquote", "bulletList", "orderedList", "codeBlock",
  "horizontalRule", "taskList", "table", "notebookCallout", "blockMath",
]);
const inlineTypes = new Set(["text", "hardBreak", "notebookMath", "inlineMath"]);
function validNotebookChildren(type: string, children: JSONContent[]) {
  const only = (types: ReadonlySet<string>) => children.every(node => node.type && types.has(node.type));
  if (type === "paragraph" || type === "heading") return only(inlineTypes);
  if (type === "codeBlock") return children.every(node => node.type === "text" && !node.marks?.length);
  if (type === "bulletList" || type === "orderedList") return children.length > 0 && children.every(node => node.type === "listItem");
  if (type === "taskList") return children.length > 0 && children.every(node => node.type === "taskItem");
  if (type === "listItem" || type === "taskItem") return children[0]?.type === "paragraph" && only(blockTypes);
  if (type === "table") return children.length > 0 && children.every(node => node.type === "tableRow");
  if (type === "tableRow") return children.length > 0 && children.every(node => node.type === "tableCell" || node.type === "tableHeader");
  if (type === "doc" || type === "blockquote" || type === "notebookCallout" || type === "tableCell" || type === "tableHeader") {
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
      if (href) result.push({ type: item.type, attrs: { href, target: /\.pdf(?:[?#]|$)/i.test(href) ? "_blank" : null, rel: "noopener noreferrer", title: shortString(attrs.title, 200) ?? null } });
    } else if (item.type === "highlight" || item.type === "textStyle") {
      const safeColor = color(attrs.color);
      result.push({ type: item.type, ...(safeColor ? { attrs: { color: safeColor } } : {}) });
    } else result.push({ type: item.type });
  }
  return result.length ? result : undefined;
}
export function sanitizeNotebookContent(input: unknown): JSONContent | null {
  if (!isRecord(input) || input.type !== "doc" || !Array.isArray(input.content)) return null;
  let usedNodes = 0, usedText = 0;
  const convert = (item: unknown, depth: number): JSONContent | null => {
    if (++usedNodes > NOTEBOOK_LIMITS.noteNodes || depth > NOTEBOOK_LIMITS.depth || !isRecord(item) || typeof item.type !== "string" || !nodeTypes.has(item.type) || depth > 0 && item.type === "doc") return null;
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
  for (const raw of input.sections) {
    const base = baseItem(raw);
    if (!base || !isRecord(raw) || !isNotebookId(raw.notebookId) || !notebookIds.has(raw.notebookId) || sectionIds.has(base.id)) return null;
    sectionIds.add(base.id);
    state.sections.push({ ...base, notebookId: raw.notebookId });
  }
  for (const raw of input.notes) {
    const base = baseItem(raw);
    if (!base || !isRecord(raw) || !isNotebookId(raw.sectionId) || !sectionIds.has(raw.sectionId) || noteIds.has(base.id) ||
      typeof raw.favorite !== "boolean" || (raw.archivedAt !== null && (typeof raw.archivedAt !== "number" || !validTime(raw.archivedAt))) ||
      !Array.isArray(raw.links) || raw.links.length > NOTEBOOK_LIMITS.links || !raw.links.every(isNotebookId) || !Array.isArray(raw.tags) ||
      raw.tags.length > NOTEBOOK_LIMITS.tags || !raw.tags.every(tag => typeof tag === "string" && tag.length <= NOTEBOOK_LIMITS.tagLength)) return null;
    const content = sanitizeNotebookContent(raw.content);
    if (!content) return null;
    const item: NotebookNote = {
      ...base, sectionId: raw.sectionId, favorite: raw.favorite, archivedAt: raw.archivedAt, tags: normalizeTags(raw.tags), links: [...new Set(raw.links.filter(id => id !== base.id))], content,
    };
    if (raw.ink !== undefined) item.ink = sanitizeNotebookInk(raw.ink);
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
  return state;
}
