import { isNotebookId, notebookContentText, type NotebookNote, type NotebookState } from "./notebook";

export type NotebookCollectionFilter = {
  tagAll: string[];
  phrase: string;
  notebookId: string;
  subjectPath: string;
  starred: boolean;
  resources: boolean;
  due: boolean;
  recentDays: 0 | 7 | 30 | 90;
};
export type NotebookCollection = {
  id: string; title: string; filter: NotebookCollectionFilter; pinned: boolean;
};
export type NotebookCollectionSubject = { path: string; name: string };
export type CollectionStorage = Pick<Storage, "getItem" | "setItem">;
export const collectionLimit = 32;
export const collectionFileLimit = 96_000;
export const emptyCollectionFilter = (): NotebookCollectionFilter => ({
  tagAll: [], phrase: "", notebookId: "", subjectPath: "", starred: false, resources: false, due: false, recentDays: 0,
});
const presets = [
  {id:"preset-all",title:"All pages",filter:emptyCollectionFilter(),pinned:true},
  {id:"preset-starred",title:"Starred",filter:{...emptyCollectionFilter(),starred:true},pinned:true},
  {id:"preset-due",title:"Review due",filter:{...emptyCollectionFilter(),due:true},pinned:true},
  {id:"preset-recent",title:"Edited this week",filter:{...emptyCollectionFilter(),recentDays:7},pinned:true},
  {id:"preset-resources",title:"Linked to a resource",filter:{...emptyCollectionFilter(),resources:true},pinned:false},
] satisfies NotebookCollection[];
export const notebookCollectionPresets: readonly NotebookCollection[] = presets;
const presetIds = new Set(presets.map(item => item.id));
const normalize = (input: string) => input.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const titleLimit = 80, tagLimit = 16, phraseLimit = 180;
const tidy = (text: string, limit: number) => text.trim().replace(/\s+/g, " ").slice(0, limit);
const subjectPattern = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|pre-u|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;

export function parseCollectionTags(value: string): string[] {
  return [...new Set(value.split(",").map(s => normalize(s.replace(/^\s*#/, "")).slice(0,40)).filter(Boolean))].slice(0,tagLimit);
}

export function notebookCollectionSubjectPath(href?: string): string {
  if (!href || !href.startsWith("/") || href.startsWith("//")) return "";
  const parts = href.split(/[?#]/, 1)[0].split("/").slice(0,4).join("/");
  return subjectPattern.test(parts) ? parts : "";
}

function object(input: unknown): input is Record<string,unknown> {return !!input && typeof input === "object" && !Array.isArray(input);}
export function validateCollectionFilter(input: unknown): NotebookCollectionFilter | null {
  if (!object(input) || !Array.isArray(input.tagAll) || input.tagAll.length > tagLimit || input.tagAll.some(t=>typeof t !== "string" || t.length > 40 || t.includes(",")) ||
      typeof input.phrase !== "string" || input.phrase.length > phraseLimit ||
      typeof input.notebookId !== "string" || (input.notebookId !== "" && !isNotebookId(input.notebookId)) ||
      typeof input.subjectPath !== "string" || (input.subjectPath !== "" && !subjectPattern.test(input.subjectPath)) ||
      typeof input.starred !== "boolean" || typeof input.resources !== "boolean" || typeof input.due !== "boolean" ||
      !(input.recentDays === 0 || input.recentDays === 7 || input.recentDays === 30 || input.recentDays === 90)) return null;
  return {
    tagAll: parseCollectionTags(input.tagAll.join(",")), phrase: tidy(input.phrase, phraseLimit), notebookId: input.notebookId,
    subjectPath: input.subjectPath, starred: input.starred, resources: input.resources, due: input.due, recentDays: input.recentDays,
  };
}
function parseCollections(value: unknown): NotebookCollection[] | null {
  if (!Array.isArray(value) || value.length > collectionLimit) return null;
  const output: NotebookCollection[] = [];
  const ids = new Set<string>();
  for (const raw of value) {
    if (!object(raw) || !isNotebookId(raw.id) || presetIds.has(raw.id) || ids.has(raw.id) ||
       typeof raw.title !== "string" || raw.title.length > titleLimit || !raw.title.trim() || typeof raw.pinned !== "boolean") return null;
    const filter = validateCollectionFilter(raw.filter);
    if (!filter) return null;
    ids.add(raw.id);
    output.push({id:raw.id,title:tidy(raw.title,titleLimit),filter,pinned:raw.pinned});
  }
  return output;
}
export function serializeNotebookCollections(collections: readonly NotebookCollection[]) {
  const checked = parseCollections(collections);
  return checked ? JSON.stringify({format:"elevateu.notebook.collections.v1",collections:checked},null,2) : null;
}
export function readNotebookCollections(text: string): NotebookCollection[] | null {
  if (!text || text.length > collectionFileLimit) return null;
  try {
    const payload: unknown = JSON.parse(text);
    if (!object(payload) || payload.format !== "elevateu.notebook.collections.v1") return null;
    return parseCollections(payload.collections);
  } catch { return null; }
}
export function notebookCollectionKey(scope?: string) {
  return "elevateu:my-notebook-collections:v1:" + (scope ? "account:" + encodeURIComponent(scope) : "guest");
}
export type CollectionLoad = { ok:true; collections: NotebookCollection[] } | { ok:false; error:string };
export function loadNotebookCollections(scope?: string, override?: CollectionStorage): CollectionLoad {
  try {
    const raw = (override ?? window.localStorage).getItem(notebookCollectionKey(scope));
    const collections = raw === null ? [] : readNotebookCollections(raw);
    return collections ? {ok:true,collections} : {ok:false,error:"Saved collections couldn’t be read. They haven’t been replaced."};
  } catch {return {ok:false,error:"This browser won’t let ElevateU read its saved collections."};}
}
/** Apply a small action to the latest accessible collection state from this account. */
export function updateNotebookCollections(scope: string | undefined, update: (previous: readonly NotebookCollection[]) => NotebookCollection[] | string, override?: CollectionStorage): CollectionLoad {
  try {
    const storage = override ?? window.localStorage;
    const previous = loadNotebookCollections(scope, storage);
    if (!previous.ok) return previous;
    const next = update(previous.collections);
    if (typeof next === "string") return {ok:false,error:next};
    const serialized = serializeNotebookCollections(next);
    if (!serialized || serialized.length > collectionFileLimit) return {ok:false,error:"These collections couldn’t be saved. Your existing collections are unchanged."};
    storage.setItem(notebookCollectionKey(scope),serialized);
    return {ok:true,collections:next};
  } catch {return {ok:false,error:"This browser couldn’t save the collection. Your previous collections are unchanged."};}
}
export function mergeNotebookCollections(current: readonly NotebookCollection[], incoming: readonly NotebookCollection[]) {
  const used = new Set(current.map(item => normalize(item.title)));
  const output = [...current];
  let added = 0;
  let skipped = 0;
  for (const item of incoming) {
    const title = normalize(item.title);
    if (used.has(title) || output.length >= collectionLimit) { skipped++; continue; }
    output.push({...item,id:globalThis.crypto.randomUUID()});
    added++;
    used.add(title);
  }
  return {collections:output,added,skipped};
}

export type NotebookCollectionRow = {
  note: NotebookNote; notebookId: string; subjectPath: string; location: string;
  tags: Set<string>; firstDue: number | undefined; contains: (phrase: string) => boolean;
};
export function notebookCollectionRows(state: NotebookState): NotebookCollectionRow[] {
  const notebooks = new Map(state.notebooks.map(x=>[x.id,x.title]));
  const sections = new Map(state.sections.map(x=>[x.id,x]));
  return state.notes.filter(note=>note.archivedAt === null).map(note=>{
    const section = sections.get(note.sectionId);
    const notebookId = section?.notebookId ?? "";
    let text: string[] | undefined;
    const activeReviewCards=(note.recall??[]).filter(card=>!card.suspended);
    return {
      note, notebookId, subjectPath:notebookCollectionSubjectPath(note.resource?.href),
      location:[notebooks.get(notebookId),section?.title].filter(Boolean).join(" / "),
      tags:new Set(note.tags.map(normalize)),
      firstDue:activeReviewCards.length ? Math.min(...activeReviewCards.map(card=>card.dueAt)) : undefined,
      contains:(phrase:string)=>{
        text ??= [note.title, notebookContentText(note.content), note.resource?.title ?? ""].map(normalize);
        return text.some(field=>field.includes(phrase));
      },
    };
  }).sort((a,b)=>b.note.updatedAt-a.note.updatedAt || a.note.title.localeCompare(b.note.title));
}
export function filterNotebookCollection(rows: readonly NotebookCollectionRow[], filter: NotebookCollectionFilter, now: number) {
  const phrase = normalize(filter.phrase);
  const editedSince = now - filter.recentDays * 86_400_000;
  return rows.filter(row => (
    (!filter.notebookId || row.notebookId === filter.notebookId) &&
    (!filter.subjectPath || row.subjectPath === filter.subjectPath) &&
    (!filter.starred || row.note.favorite) &&
    (!filter.resources || !!row.note.resource) &&
    (!filter.due || (row.firstDue !== undefined && row.firstDue <= now)) &&
    (!filter.recentDays || row.note.updatedAt >= editedSince) &&
    filter.tagAll.every(tag=>row.tags.has(tag)) &&
    (!phrase || row.contains(phrase))
  ));
}
