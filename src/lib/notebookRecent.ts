import { isNotebookId } from "./notebook";

const maxRecent=24;
const key=(scope:string)=>"elevateu:notebook-recent:v1:"+encodeURIComponent(scope);
type StorageAccess=Pick<Storage,"getItem"|"setItem">;
export function parseNotebookRecent(value:unknown):string[]{
  if(!Array.isArray(value))return [];
  return [...new Set(value.filter(isNotebookId))].slice(0,maxRecent);
}
export function readNotebookRecent(scope:string,override?:StorageAccess):string[]{
  try{return parseNotebookRecent(JSON.parse((override??window.localStorage).getItem(key(scope))??"[]"));}
  catch{return [];}
}
export function rememberNotebookRecent(scope:string,noteId:string,override?:StorageAccess):string[]{
  if(!isNotebookId(noteId))return readNotebookRecent(scope,override);
  const next=[noteId,...readNotebookRecent(scope,override).filter(id=>id!==noteId)].slice(0,maxRecent);
  try{(override??window.localStorage).setItem(key(scope),JSON.stringify(next));}catch{ /* still show recents in this visit */ }
  return next;
}
