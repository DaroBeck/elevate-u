import { bankStorageKey, bankStorageKeys, questionIdIsValid, type BankStorage } from "./questionBankStorage";
import { questionBankRoutes } from "./questionBankRoutes";

export type PracticeCollection = { id: string; name: string; course: string; ids: string[]; createdAt: number };
export const collectionIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export const validCollectionCourse = (course: string) => questionBankRoutes.some(route => route.path === course);
export const validCollectionName = (name: string) => name.trim().length > 0 && name.trim().length <= 100 && !/[\u0000-\u001f\u007f]/.test(name);
const kind = "practice-collection";
const key = (owner: string, id: string) => bankStorageKey(owner, kind, id);

export function parsePracticeCollection(raw: string | null): PracticeCollection | undefined {
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value || typeof value.id !== "string" || !collectionIdPattern.test(value.id) ||
      typeof value.course !== "string" || !validCollectionCourse(value.course) ||
      typeof value.name !== "string" || !validCollectionName(value.name) ||
      !Number.isSafeInteger(value.createdAt) || value.createdAt < 0 ||
      !Array.isArray(value.ids) || !value.ids.length || value.ids.some((id: unknown) => typeof id !== "string" || !questionIdIsValid(id))) return;
    const ids = [...new Set<string>(value.ids)];
    return { id: value.id, name: value.name.trim(), course: value.course, ids, createdAt: value.createdAt };
  } catch { return; }
}
export function readPracticeCollections(storage: BankStorage, owner: string, course: string) {
  return bankStorageKeys(storage, owner, kind).flatMap(k => {
    const value = parsePracticeCollection(storage.getItem(k));
    return value && value.course === course && k === key(owner, value.id) ? [value] : [];
  }).sort((a,b) => b.createdAt - a.createdAt || a.name.localeCompare(b.name));
}
export function writePracticeCollection(storage: BankStorage, owner: string, item: PracticeCollection) {
  if (!owner || !parsePracticeCollection(JSON.stringify(item))) return false;
  try { storage.setItem(key(owner,item.id), JSON.stringify(item)); return true; } catch { return false; }
}
export function deletePracticeCollection(storage: BankStorage, owner: string, id: string) {
  if (!owner || !collectionIdPattern.test(id)) return false;
  try { storage.removeItem(key(owner,id)); return true; } catch { return false; }
}
export type CollectionStudyMode = "practice" | "exam";
/** A schedule link names a private collection and optional intended mode. Older
 * links have no mode and still let students choose; never infer a timer. */
export function collectionStudyMode(query: URLSearchParams): CollectionStudyMode | undefined {
  const value=query.get("collectionMode");
  return query.getAll("collectionMode").length===1 && (value==="practice" || value==="exam") ? value : undefined;
}
export function privateCollectionHref(course: string, id: string, mode?: CollectionStudyMode) {
  return validCollectionCourse(course) && collectionIdPattern.test(id) && (mode===undefined || mode==="practice" || mode==="exam")
    ? course + "/question-bank?" + new URLSearchParams({ collection:id, ...(mode ? {collectionMode:mode} : {}) }) : undefined;
}
/** Explicit shared links contain only exact public references, no name or account data. */
export function sharedCollectionHref(course: string, ids: readonly string[]) {
  if (!validCollectionCourse(course) || !ids.length || ids.some(id => !questionIdIsValid(id))) return;
  const query = new URLSearchParams();
  [...new Set(ids)].forEach(id => query.append("collectionQuestion", id));
  const href = course + "/question-bank?" + query;
  return href.length <= 7000 ? href : undefined;
}
export function resolveCollectionIds(ids: readonly string[], allowed: ReadonlySet<string>) {
  const unique = [...new Set(ids)];
  return { ids: unique.filter(id => allowed.has(id)), unavailable: unique.filter(id => !allowed.has(id)).length };
}
