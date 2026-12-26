import { addNotebookAttachments, exportNotebookAttachmentPack, importNotebookAttachmentPack, listNotebookAttachmentGroups, listNotebookAttachments, type NotebookAttachmentFile } from "./notebookAttachments";
import { exportNotebookBackup, parseNotebookBackup } from "./notebookBackup";
import { handwritingKey, portableHandwriting, type Handwriting } from "./notebookHandwriting";
import { parseNotebookCanvas, type NotebookCanvasData } from "./notebookCanvas";
import { loadNotebookDatabase, parseNotebookDatabase, remapDatabaseNoteRelations, saveNotebookDatabase, serializeNotebookDatabase, type NotebookDatabaseState } from "./notebookDatabase";
import { loadNotebookCollections, mergeNotebookCollections, readNotebookCollections, serializeNotebookCollections, updateNotebookCollections, type NotebookCollection } from "./notebookCollections";
import { NOTEBOOK_LIMITS, isNotebookId, type NotebookState } from "./notebook";

const signature="ElevateU-workspace-v1\n";
const encoder=new TextEncoder(), decoder=new TextDecoder("utf-8",{fatal:true});
const headerSize=signature.length+4;
const metaLimit=18_000_000;
export const notebookWorkspaceBundleLimit=64_000_000;
type ExportParts={noteId:string;canvas?:NotebookCanvasData;database?:NotebookDatabaseState;handwriting?:Handwriting;attachments?:Blob};
type ImportParts={noteId:string;canvas?:NotebookCanvasData;database?:NotebookDatabaseState;handwriting?:Handwriting;attachments?:NotebookAttachmentFile[]};
type BundleRead={ok:true;state:NotebookState;parts:ImportParts[];collections:NotebookCollection[]}|{ok:false;error:string};

export const notebookWorkspaceCanvasKey=(scope:string,noteId:string)=>"elevateu:notebook-canvas:v1:"+encodeURIComponent(scope)+":"+noteId;

export function writeNotebookWorkspaceBundle(state:NotebookState,parts:readonly ExportParts[],collections:readonly NotebookCollection[]=[]):Blob {
  const known=new Set(state.notes.map(page=>page.id));
  const seen=new Set<string>();const bytes:Blob[]=[];
  let sum=0;
  const records=parts.map(p=>{
    if(!known.has(p.noteId)||seen.has(p.noteId))throw Error("A workspace item does not belong to a unique notebook page.");
    seen.add(p.noteId);
    const attachments=p.attachments?.size??0;
    if(p.attachments&&attachments){sum+=attachments;bytes.push(p.attachments);}
    if(sum>notebookWorkspaceBundleLimit)throw Error("This workspace is too large for one backup. Export attachment packs separately.");
    return {noteId:p.noteId,...p.canvas&&{canvas:p.canvas},...p.database&&{database:serializeNotebookDatabase(p.database)},...p.handwriting&&{handwriting:p.handwriting},...attachments&&{attachmentBytes:attachments}};
  });
  const collectionPayload=collections.length?serializeNotebookCollections(collections):undefined;
  if(collections.length&&!collectionPayload)throw Error("Saved collections are invalid and could not be included.");
  const meta=encoder.encode(JSON.stringify({notebook:exportNotebookBackup(state,Date.now(),false),records,collections:collectionPayload}));
  if(meta.length>metaLimit||headerSize+meta.length+sum>notebookWorkspaceBundleLimit)throw Error("This workspace is too large for one backup. Export your vault or page packs separately.");
  const header=new Uint8Array(headerSize);
  header.set(encoder.encode(signature));
  new DataView(header.buffer).setUint32(signature.length,meta.length,true);
  return new Blob([header,meta,...bytes],{type:"application/octet-stream"});
}

export async function collectNotebookWorkspaceBundle(scope:string,state:NotebookState) {
  const valid=new Set(state.notes.map(n=>n.id));
  const assets=await listNotebookAttachmentGroups(scope,valid);
  const parts:ExportParts[]=[];
  let budget=0;
  for(const note of state.notes){
    const storedDatabase=loadNotebookDatabase(scope,note.id);
    const db=storedDatabase?.revision?storedDatabase.state:undefined;
    const candidate=parseNotebookCanvas(localStorage.getItem(notebookWorkspaceCanvasKey(scope,note.id)));
    const canvas=candidate??undefined;
    const files=assets.get(note.id);
    const rawInk=localStorage.getItem(handwritingKey(scope,note.id));
    const handwriting=rawInk?portableHandwriting(JSON.parse(rawInk)):undefined;
    if(rawInk&&!handwriting)throw Error("A saved handwritten page is unreadable; keep the current browser data until it can be recovered.");
    if(!db&&!canvas&&!files?.length&&!handwriting)continue;
    const fileBytes=files?.reduce((sum,file)=>sum+file.size,0)??0;
    budget+=fileBytes;
    if(budget*1.34>notebookWorkspaceBundleLimit)throw Error("Attachment packs are too large for one workspace backup. Export individual pages’ attachments instead.");
    parts.push({noteId:note.id,canvas,database:db,handwriting,attachments:files?.length?await exportNotebookAttachmentPack(files):undefined});
  }
  const collections=loadNotebookCollections(scope);
  if(!collections.ok)throw Error(collections.error);
  return writeNotebookWorkspaceBundle(state,parts,collections.collections);
}

export async function readNotebookWorkspaceBundle(file:Blob):Promise<BundleRead>{
  try{
    if(file.size<headerSize||file.size>notebookWorkspaceBundleLimit)throw Error("Choose an ElevateU workspace backup under 64 MB.");
    const header=new Uint8Array(await file.slice(0,headerSize).arrayBuffer());
    if(decoder.decode(header.subarray(0,signature.length))!==signature)throw Error("This isn’t an ElevateU workspace backup.");
    const metaLength=new DataView(header.buffer).getUint32(signature.length,true);
    if(metaLength===0||metaLength>metaLimit||headerSize+metaLength>file.size)throw Error("The backup’s index is unreadable.");
    const manifest=JSON.parse(decoder.decode(await file.slice(headerSize,headerSize+metaLength).arrayBuffer()));
    if(typeof manifest?.notebook!=="string"||!Array.isArray(manifest.records)||manifest.records.length>NOTEBOOK_LIMITS.notes)throw Error("This backup has an invalid index.");
    const notebook=parseNotebookBackup(manifest.notebook);
    if(!notebook.ok)return notebook;
    const collections=manifest.collections===undefined?[]:typeof manifest.collections==="string"?readNotebookCollections(manifest.collections):null;
    if(!collections)throw Error("The saved collections in this backup are invalid.");
    const ids=new Set(notebook.state.notes.map(note=>note.id)), seen=new Set<string>();
    let position=headerSize+metaLength;
    const parts:ImportParts[]=[];
    for(const entry of manifest.records){
      if(!entry||!isNotebookId(entry.noteId)||!ids.has(entry.noteId)||seen.has(entry.noteId))throw Error("A data record doesn’t match a notebook page.");
      seen.add(entry.noteId);
      const canvas=entry.canvas===undefined?undefined:parseNotebookCanvas(JSON.stringify(entry.canvas));
      const database=entry.database===undefined?undefined:typeof entry.database==="string"?parseNotebookDatabase(entry.database):undefined;
      const handwriting=entry.handwriting===undefined?undefined:portableHandwriting(entry.handwriting);
      if(canvas===null||(entry.database!==undefined&&!database)||(entry.handwriting!==undefined&&!handwriting))throw Error("One of the boards, databases or handwritten pages is invalid.");
      const size=entry.attachmentBytes??0;
      if(typeof size!=="number"||!Number.isSafeInteger(size)||size<0||position+size>file.size)throw Error("An attachment range is unreadable.");
      const attachments=size?await importNotebookAttachmentPack(file.slice(position,position+size)):undefined;
      parts.push({noteId:entry.noteId,canvas,database,handwriting,attachments});
      position+=size;
    }
    if(position!==file.size)throw Error("Data beyond the end of the backup was not imported.");
    return {ok:true,state:notebook.state,parts,collections};
  }catch(error){
    return {ok:false,error:error instanceof Error?error.message:"Could not read the workspace backup."};
  }
}

export function remapWorkspaceCanvas(board:NotebookCanvasData,noteIds:ReadonlyMap<string,string>):NotebookCanvasData {
  return {...board,cards:board.cards.map(card=>card.noteId?{...card,noteId:noteIds.get(card.noteId)}:card)};
}

/** The caller has already saved the new notes. Sidecar failures are reported, never blamed on successful note contents. */
export async function restoreNotebookWorkspaceParts(scope:string,parts:readonly ImportParts[],noteIds:ReadonlyMap<string,string>,collectionData:readonly NotebookCollection[]=[],bookIds:ReadonlyMap<string,string>=new Map()){
  let attachments=0, boards=0, databases=0, handwritings=0, failures=0, collections=0;
  for(const part of parts){
    const noteId=noteIds.get(part.noteId);
    if(!noteId){failures++;continue;}
    if(part.canvas){
      try{localStorage.setItem(notebookWorkspaceCanvasKey(scope,noteId),JSON.stringify(remapWorkspaceCanvas(part.canvas,noteIds)));boards++;}
      catch{failures++;}
    }
    if(part.database){
      if(saveNotebookDatabase(scope,noteId,remapDatabaseNoteRelations(part.database,noteIds,true)))databases++;else failures++;
    }
    if(part.handwriting){
      try {const key=handwritingKey(scope,noteId);if(localStorage.getItem(key)!==null)failures++;else {localStorage.setItem(key,JSON.stringify(part.handwriting));handwritings++;}}
      catch{failures++;}
    }
    if(part.attachments?.length){
      try{attachments+=(await addNotebookAttachments(scope,noteId,part.attachments,{preservePortableIds:true})).length;}
      catch{failures++;}
    }
  }
  if(collectionData.length){
    const portable=collectionData.flatMap(row=>{
      if(!row.filter.notebookId)return [row];
      const notebookId=bookIds.get(row.filter.notebookId);
      return notebookId?[{...row,filter:{...row.filter,notebookId}}]:[];
    });
    const saved=updateNotebookCollections(scope,existing=>{
      const result=mergeNotebookCollections(existing,portable);
      collections=result.added;return result.collections;
    });
    if(!saved.ok){failures++;collections=0;}
  }
  return {attachments,boards,databases,handwritings,collections,failures};
}

// The copied note has already been persisted under a fresh ID. Copy each tool
// independently, never mutating the source note or the source attachment.
export async function duplicateNotebookWorkspaceParts(scope:string,from:string,to:string){
  let failures=0;
  try{
    const files=await listNotebookAttachments(scope,from);
    if(files.length)await addNotebookAttachments(scope,to,files.map(file=>({...file,portableId:file.id})),{preservePortableIds:true});
  }catch{failures++;}
  try{
    const canvas=parseNotebookCanvas(localStorage.getItem(notebookWorkspaceCanvasKey(scope,from)));
    if(canvas)localStorage.setItem(notebookWorkspaceCanvasKey(scope,to),JSON.stringify({...canvas,cards:canvas.cards.map(card=>card.noteId===from?{...card,noteId:to}:card)}));
  }catch{failures++;}
  try{
    const db=loadNotebookDatabase(scope,from);
    if(db?.revision&&!saveNotebookDatabase(scope,to,remapDatabaseNoteRelations(db.state,new Map([[from,to]]))))failures++;
  }catch{failures++;}
  try{
    const raw=localStorage.getItem(handwritingKey(scope,from));
    if(raw){const ink=portableHandwriting(JSON.parse(raw));if(!ink)failures++;else localStorage.setItem(handwritingKey(scope,to),JSON.stringify(ink));}
  }catch{failures++;}
  return {failures};
}
