import { bankBucket, bankOwnerPrefix, bankStorageKeys, parseBankBookmarks, questionIdIsValid, saveBankChanges, type BankStorage } from "./questionBankStorage";
import { parseBankScores } from "./questionBankMarks";
import { parsePracticeSession } from "./questionPracticeSessions";
import { parsePracticeCollection, validCollectionCourse } from "./practiceCollections";
import { parseShortcutHref } from "./revisionShortcuts";
import { plannerStorageKey } from "./plannedStudy";
import { parsePlanner } from "./studyPlanner";
import { loadNotebook, notebookStorageKeys, NOTEBOOK_BACKUP_FILE_LIMIT } from "./notebookStorage";
import { collectNotebookWorkspaceBundle, readNotebookWorkspaceBundle, restoreNotebookWorkspaceParts } from "./notebookWorkspaceBundle";
import { mergeNotebookBackup } from "./notebookBackup";
import { validateNotebookState } from "./notebook";
import { paperAnswerStorageKey, parsePortablePaperAnswer } from "@/components/topical/paperAnswers";

export const recoveryCategories = ["notebook", "attempts", "bookmarks", "collections", "shortcuts", "plan"] as const;
export type RecoveryCategory = typeof recoveryCategories[number];
type DataCategory = Exclude<RecoveryCategory, "notebook">;
export const recoveryLabels:Record<RecoveryCategory,string> = {
  notebook:"Notebook (pages, boards, databases and uploaded attachments)", attempts:"Question Bank attempts, scores and saved working",
  bookmarks:"Bookmarked questions", collections:"Saved practice collections", shortcuts:"Revision shortcuts", plan:"Study plan blocks",
};
const signature="ElevateU-study-recovery-v1\n", encoder=new TextEncoder(), decoder=new TextDecoder("utf-8",{fatal:true});
const headerSize=signature.length+4, metadataLimit=24_000_000;
export const recoveryFileLimit=90_000_000;
type RecordEntry={category:DataCategory;key:string;value:string};
type NotebookData=Extract<Awaited<ReturnType<typeof readNotebookWorkspaceBundle>>, {ok:true}>;
export type StudyRecovery={owner:string;exportedAt:number;categories:RecoveryCategory[];entries:RecordEntry[];notebook?:NotebookData};
const ownerValid=(owner:unknown):owner is string=>typeof owner==="string"&&owner.length>0&&owner.length<=180&&/^[a-zA-Z0-9_-]+$/.test(owner);
const kindPattern=/^(scores|session-scores|bookmarks):([0-9a-f]{2})$/;
const dataCategories=recoveryCategories.filter((x):x is DataCategory=>x!=="notebook");
function categoryOf(key:string): DataCategory|undefined {
  if(key==="plan")return "plan";
  if(key==="revision-shortcuts")return "shortcuts";
  if(key.startsWith("practice-collection:"))return "collections";
  if(key.startsWith("bookmarks:"))return "bookmarks";
  if(key.startsWith("scores:")||key.startsWith("session-scores:")||key.startsWith("answers:")||key.startsWith("practice-session:"))return "attempts";
}
function malformed(key:string):never { throw Error("Unreadable or invalid saved record: "+key.slice(0,120)+". No data was imported."); }
/** All portable record kinds are allowlisted, parsed by their actual storage readers and reserialized.
 * No credential, entitlement, draft publication, sync, external calendar or generic storage key is accepted. */
function validated(entry:RecordEntry,owner:string):RecordEntry {
  const {key,value,category}=entry;
  if(typeof key!=="string"||key.length>600||typeof value!=="string"||value.length>NOTEBOOK_BACKUP_FILE_LIMIT||categoryOf(key)!==category)malformed(String(key));
  let raw:unknown;try{raw=JSON.parse(value);}catch{malformed(key);}
  const bucket=kindPattern.exec(key);
  if(bucket){
    if(bucket[1]==="bookmarks"){
      const items=parseBankBookmarks(value);
      if(!Array.isArray(raw)||raw.length!==items.length||items.some(id=>bankBucket(id)!==bucket[2]))malformed(key);
      return {...entry,value:JSON.stringify(items)};
    }
    const scores=parseBankScores(value);
    if(!raw||typeof raw!=="object"||Array.isArray(raw)||Object.keys(raw).length!==Object.keys(scores).length||Object.keys(scores).some(id=>bankBucket(id)!==bucket[2]))malformed(key);
    return {...entry,value:JSON.stringify(scores)};
  }
  if(key.startsWith("practice-session:")){
    const match=/^practice-session:(\/[^:]+):(try-[a-z0-9-]{1,80})$/i.exec(key), session=parsePracticeSession(value);
    if(!match||!validCollectionCourse(match[1])||!session||session.attemptId!==match[2]||session.ids.some(id=>!questionIdIsValid(id)))malformed(key);
    // An exported practice run becomes paused; timed exams retain their original deadline.
    const {runStartedAt,...rest}=session;
    void runStartedAt;
    return {...entry,value:JSON.stringify(rest)};
  }
  if(key.startsWith("answers:")){
    let id:string;try{id=decodeURIComponent(key.slice(key.lastIndexOf(":")+1));}catch{return malformed(key);}
    const answer=parsePortablePaperAnswer(raw);
    if(!questionIdIsValid(id)||!answer||paperAnswerStorageKey(owner,id)!==bankOwnerPrefix(owner)+key)malformed(key);
    return {...entry,value:JSON.stringify(answer)};
  }
  if(key.startsWith("practice-collection:")){
    const collection=parsePracticeCollection(value);
    if(!collection||key!=="practice-collection:"+collection.id)malformed(key);
    return {...entry,value:JSON.stringify(collection)};
  }
  if(key==="revision-shortcuts"){
    if(!Array.isArray(raw))malformed(key);
    const seen=new Set<string>(),items=raw.map(row=>{
      const href=parseShortcutHref(row?.href);
      if(!href||typeof row.label!=="string"||!row.label.trim()||row.label.length>230||/[\u0000-\u001f\u007f]/.test(row.label)||seen.has(href))malformed(key);
      seen.add(href);return {href,label:row.label.trim()};
    });
    return {...entry,value:JSON.stringify(items)};
  }
  if(key==="plan"){
    const items=parsePlanner(value);
    if(!Array.isArray(raw)||raw.length!==items.length||new Set(items.map(row=>row.id)).size!==items.length)malformed(key);
    // Do not silently turn an invalid/external source into a generic plan block.
    const byId=new Map(raw.map(row=>[row.id,row]));
    if(items.some(row=>byId.get(row.id)?.sourceHref&&!row.sourceHref))malformed(key);
    return {...entry,value:JSON.stringify(items)};
  }
  return malformed(key);
}
function records(storage:BankStorage,owner:string,selected:ReadonlySet<RecoveryCategory>){
  const entries:RecordEntry[]=[];
  for(const storageKey of bankStorageKeys(storage,owner)){
    const key=storageKey.slice(bankOwnerPrefix(owner).length),category=categoryOf(key);
    if(!category||!selected.has(category))continue;
    const value=storage.getItem(storageKey);
    if(value!==null)entries.push(validated({category,key,value},owner));
  }
  const plan=selected.has("plan")?storage.getItem(plannerStorageKey(owner)):null;
  if(plan!==null)entries.push(validated({category:"plan",key:"plan",value:plan},owner));
  return entries;
}
export async function createStudyRecovery(owner:string,selected:ReadonlySet<RecoveryCategory>,storage:BankStorage=localStorage){
  if(!ownerValid(owner))throw Error("Wait for the current profile to load.");
  if(!selected.size)throw Error("Choose at least one category.");
  const entries=records(storage,owner,selected);
  let notebook:Blob|undefined;
  const notebookKeys=notebookStorageKeys(owner);
  if(selected.has("notebook")&&(storage.getItem(notebookKeys.key)!==null||storage.getItem(notebookKeys.recovery)!==null)){
    const saved=loadNotebook(owner,storage);
    if(!saved.ok)throw Error(saved.error);
    notebook=await collectNotebookWorkspaceBundle(owner,saved.state);
  }
  const meta=encoder.encode(JSON.stringify({owner,exportedAt:Date.now(),categories:recoveryCategories.filter(x=>selected.has(x)),entries,notebookBytes:notebook?.size??0}));
  if(meta.length>metadataLimit||headerSize+meta.length+(notebook?.size??0)>recoveryFileLimit)throw Error("This selection is too large. Back up fewer categories at a time.");
  const header=new Uint8Array(headerSize);header.set(encoder.encode(signature));new DataView(header.buffer).setUint32(signature.length,meta.length,true);
  return new Blob([header,meta,...notebook?[notebook]:[]],{type:"application/octet-stream"});
}
export async function parseStudyRecovery(file:Blob,owner:string):Promise<StudyRecovery>{
  if(!ownerValid(owner))throw Error("Wait for the current profile to load.");
  if(file.size<headerSize||file.size>recoveryFileLimit)throw Error("Choose a Study Desk backup under 90 MB.");
  const header=new Uint8Array(await file.slice(0,headerSize).arrayBuffer());
  if(decoder.decode(header.subarray(0,signature.length))!==signature)throw Error("Choose an ElevateU Study Desk recovery file.");
  const size=new DataView(header.buffer).getUint32(signature.length,true);
  if(!size||size>metadataLimit||headerSize+size>file.size)throw Error("The backup index is unreadable.");
  const meta=JSON.parse(decoder.decode(await file.slice(headerSize,headerSize+size).arrayBuffer()));
  if(meta?.owner!==owner)throw Error("This backup belongs to a different ElevateU profile. Sign into the original account to restore it.");
  if(!Array.isArray(meta.categories)||!meta.categories.length||meta.categories.some((x:unknown)=>!recoveryCategories.includes(x as RecoveryCategory))||new Set(meta.categories).size!==meta.categories.length||
    !Number.isSafeInteger(meta.exportedAt)||meta.exportedAt<=0||!Array.isArray(meta.entries)||meta.entries.length>100_000||
    !Number.isSafeInteger(meta.notebookBytes)||meta.notebookBytes<0||headerSize+size+meta.notebookBytes!==file.size||
    (meta.notebookBytes&&!meta.categories.includes("notebook")))throw Error("The backup index is invalid.");
  const seen=new Set<string>(),entries:RecordEntry[]=meta.entries.map((entry:RecordEntry)=>{
    if(!entry||!dataCategories.includes(entry.category)||!meta.categories.includes(entry.category)||seen.has(entry.key))throw Error("A duplicate or unsupported backup record was found.");
    seen.add(entry.key);return validated(entry,owner);
  });
  let notebook:NotebookData|undefined;
  if(meta.notebookBytes){
    const result=await readNotebookWorkspaceBundle(file.slice(headerSize+size));
    if(!result.ok)throw Error(result.error);
    notebook=result;
  }
  return {owner,exportedAt:meta.exportedAt,categories:meta.categories,entries,notebook};
}
export type RecoveryCount={added:number;kept:number;identical:number};
export type RecoveryPreview={owner:string;counts:Record<RecoveryCategory,RecoveryCount>;before:Map<string,string|null>;writes:Map<string,string>;notebook?:NotebookData;noteIds:Map<string,string>;bookIds:Map<string,string>};
const ownKey=(owner:string,key:string)=>key==="plan"?plannerStorageKey(owner):bankOwnerPrefix(owner)+key;
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
export function previewStudyRecovery(storage:BankStorage,owner:string,backup:StudyRecovery,selected:ReadonlySet<RecoveryCategory>):RecoveryPreview{
  if(backup.owner!==owner||!ownerValid(owner))throw Error("The active profile changed. Reopen this backup.");
  const counts=Object.fromEntries(recoveryCategories.map(category=>[category,{added:0,kept:0,identical:0}])) as RecoveryPreview["counts"];
  const before=new Map<string,string|null>(),writes=new Map<string,string>();
  const snapshot=(key:string)=>{const value=storage.getItem(key);before.set(key,value);return value;};
  const noteIds=new Map<string,string>(),bookIds=new Map<string,string>();
  let notebook:NotebookData|undefined;
  if(selected.has("notebook")&&backup.notebook){
    const saved=loadNotebook(owner,storage);if(!saved.ok)throw Error(saved.error);
    const keys=notebookStorageKeys(owner);snapshot(keys.key);snapshot(keys.recovery);
    // Keep original local pages intact: import as copies, including conflicting editions.
    const merge=mergeNotebookBackup(saved.state,backup.notebook.state);
    if("error" in merge&&merge.error)throw Error(merge.error);
    if(!validateNotebookState(merge.state))throw Error("These notes exceed safe Notebook limits.");
    const encoded=JSON.stringify({kind:"elevateu.notebook.local",revision:saved.revision+1,state:merge.state});
    if(encoded.length>NOTEBOOK_BACKUP_FILE_LIMIT)throw Error("Restoring these pages would exceed Notebook browser storage limits.");
    writes.set(keys.key,encoded);
    for(const [old,id] of merge.noteIds)noteIds.set(old,id);
    for(const [old,id] of merge.bookIds)bookIds.set(old,id);
    counts.notebook.added=merge.imported.notes;
    notebook=backup.notebook;
  }
  // Determine all colliding session IDs before restoring any answered parts.
  const blockedAttempts=new Set<string>();
  const blockedCollections=new Set<string>();
  for(const entry of backup.entries){
    if(!selected.has(entry.category)&&!(selected.has("plan")&&entry.category==="collections"))continue;
    if(!entry.key.startsWith("practice-session:")&&!entry.key.startsWith("practice-collection:"))continue;
    const raw=snapshot(ownKey(owner,entry.key));
    if(raw===null){
      if(entry.category==="collections"&&!selected.has("collections"))blockedCollections.add(entry.key.slice(entry.key.lastIndexOf(":")+1));
      continue;
    }
    const prior=validated({...entry,value:raw},owner);
    if(!same(JSON.parse(prior.value),JSON.parse(entry.value))){
      if(entry.key.startsWith("practice-session:"))blockedAttempts.add(entry.key.slice(entry.key.lastIndexOf(":")+1));
      else blockedCollections.add(entry.key.slice(entry.key.lastIndexOf(":")+1));
    }
  }
  for(const entry of backup.entries){
    if(!selected.has(entry.category))continue;
    const key=ownKey(owner,entry.key),raw=snapshot(key),count=counts[entry.category],incoming=JSON.parse(entry.value);
    const local=raw===null?undefined:JSON.parse(validated({...entry,value:raw},owner).value);
    const bucket=kindPattern.exec(entry.key);
    if(bucket&&bucket[1]==="bookmarks"){
      const result=new Set<string>(local??[]);
      for(const id of incoming as string[]){if(result.has(id))count.identical++;else{result.add(id);count.added++;}}
      if(count.added&&result.size!==(local??[]).length)writes.set(key,JSON.stringify([...result]));
      continue;
    }
    if(bucket){
      const result={...local};
      let added=0;
      for(const [id,value] of Object.entries(incoming)){
        if(Object.hasOwn(result,id)){if(same(result[id],value))count.identical++;else count.kept++;}
        else{result[id]=value;count.added++;added++;}
      }
      if(added)writes.set(key,JSON.stringify(result));continue;
    }
    if(entry.key==="revision-shortcuts"||entry.key==="plan"){
      const rows=local??[],identity=entry.key==="plan"?"id":"href",existing=new Map(rows.map((row:Record<string,unknown>)=>[row[identity],row]));
      const additions=[];
      for(const original of incoming){
        // Avoid linking a restored block to a different local collection.
        let row=original;
        if(entry.key==="plan"&&row.sourceHref){
          const url=new URL(row.sourceHref,"https://elevateu.invalid");
          if(blockedCollections.has(url.searchParams.get("collection")??"")){count.kept++;continue;}
          const noteId=url.searchParams.get("noteId");
          if(noteId&&noteIds.has(noteId))row={...row,sourceHref:"/hub?view=notebook&noteId="+noteIds.get(noteId)};
        }
        const prior=existing.get(row[identity]);
        if(prior){if(same(prior,row))count.identical++;else count.kept++;}else{additions.push(row);count.added++;}
      }
      if(additions.length)writes.set(key,JSON.stringify([...rows,...additions]));continue;
    }
    if(entry.key.startsWith("answers:")){
      const id=decodeURIComponent(entry.key.slice(entry.key.lastIndexOf(":")+1)),attempt=/^(try-[a-z0-9-]+):/i.exec(id)?.[1];
      if(attempt&&blockedAttempts.has(attempt)){count.kept++;continue;}
    }
    if(raw!==null){if(same(local,incoming))count.identical++;else count.kept++;}
    else{writes.set(key,entry.value);count.added++;}
  }
  return {owner,counts,before,writes,notebook,noteIds,bookIds};
}
export async function applyStudyRecovery(storage:BankStorage,owner:string,preview:RecoveryPreview){
  if(owner!==preview.owner)throw Error("Your account changed. No data was restored.");
  for(const [key,raw] of preview.before)if(storage.getItem(key)!==raw)throw Error("Your saved work changed since the preview. Review the backup again before restoring.");
  if(!saveBankChanges(storage,preview.writes))throw Error("This browser could not save the selected recovery. No earlier saved entries were intentionally removed; check storage space and try fewer categories.");
  const result=preview.notebook?await restoreNotebookWorkspaceParts(owner,preview.notebook.parts,preview.noteIds,preview.notebook.collections,preview.bookIds):undefined;
  return {records:preview.writes.size,sidecars:result};
}
