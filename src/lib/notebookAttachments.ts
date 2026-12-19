import { isNotebookPdfId, notebookPdfMarkLimits, readNotebookPdfMarkInput, readNotebookPdfMarks, type NotebookPdfMark, type NotebookPdfMarkInput } from "./notebookPdfMarks";

export const notebookAttachmentTypes = {
  "image/png": { extension: "png", name: "PNG" },
  "image/jpeg": { extension: "jpg", name: "JPEG" },
  "image/gif": { extension: "gif", name: "GIF" },
  "image/webp": { extension: "webp", name: "WebP" },
  "application/pdf": { extension: "pdf", name: "PDF" },
} as const;
export type NotebookAttachmentType = keyof typeof notebookAttachmentTypes;
export const attachmentLimits = {
  countPerPage: 12, bytesPerFile: 8 * 1024 * 1024, bytesPerPage: 24 * 1024 * 1024,
  countPerScope: 300, bytesPerScope: 120 * 1024 * 1024,
  maxRasterPixels: 24_000_000, maxRasterSide: 8192,
  bundleBytes: 34 * 1024 * 1024,
} as const;
export type NotebookAttachmentFile = { name: string; caption: string; type: NotebookAttachmentType; size: number; blob: Blob; pdfMarks?: NotebookPdfMark[]; portableId?: string };
export type NotebookAttachment = NotebookAttachmentFile & { id: string; createdAt: number; updatedAt: number };

const knownExtensions = /\.(?:png|jpe?g|gif|webp|pdf)$/i;
const encode = (text: string) => new TextEncoder().encode(text);
const asciiAt = (bytes: Uint8Array, text: string, offset = 0) => encode(text).every((n,index)=>bytes[offset+index]===n);
const recognized = (mime: unknown): mime is NotebookAttachmentType =>
  typeof mime === "string" && Object.prototype.hasOwnProperty.call(notebookAttachmentTypes, mime);

export function safeAttachmentName(input: unknown, type: NotebookAttachmentType) {
  const raw=typeof input==="string"?input.normalize("NFKC"):"";
  const stem=raw.trim().replace(knownExtensions,"").replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,"")
    .replace(/[<>:"/\\|?*]/g," ").replace(/\s+/g," ").replace(/^[. ]+|[. ]+$/g,"").slice(0,92).replace(/\.+$/g,"");
  return (stem || "Attachment") + "." + notebookAttachmentTypes[type].extension;
}
export function safeAttachmentCaption(input: unknown) {
  return typeof input==="string" ? input.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim().slice(0,220) : "";
}
export function displayAttachmentSize(size:number) {
  if(size>=1024*1024)return (size/(1024*1024)).toFixed(1)+" MB";
  if(size>=1024)return Math.ceil(size/1024)+" KB";
  return size+" B";
}

function validRaster(width:number, height:number) {
  return Number.isInteger(width) && Number.isInteger(height) && width>0 && height>0 &&
    width<=attachmentLimits.maxRasterSide && height<=attachmentLimits.maxRasterSide && width*height<=attachmentLimits.maxRasterPixels;
}

function jpegDimensions(b:Uint8Array) {
  let i=2;
  for(let segments=0;segments<4000&&i+3<b.length;segments+=1) {
    if(b[i]!==255)return null;
    while(b[i]===255)i+=1;
    const marker=b[i++];
    if(marker===0xda||marker===0xd9)return null;
    if(marker===0xd8||marker===1||(marker>=0xd0&&marker<=0xd7))continue;
    const length=b[i]*256+b[i+1];
    if(!Number.isFinite(length)||length<2||i+length>b.length)return null;
    if(marker>=0xc0&&marker<=0xcf&&marker!==0xc4&&marker!==0xc8&&marker!==0xcc) {
      if(length<8)return null;
      return [b[i+5]*256+b[i+6],b[i+3]*256+b[i+4]] as const;
    }
    i+=length;
  }
  return null;
}
function webpDimensions(b:Uint8Array) {
  if(b.length<30)return null;
  if(asciiAt(b,"VP8X",12))return [1+b[24]+b[25]*256+b[26]*65536,1+b[27]+b[28]*256+b[29]*65536] as const;
  if(asciiAt(b,"VP8L",12)&&b[20]===0x2f)return [1+b[21]+(b[22]&0x3f)*256,1+(b[22]>>6)+(b[23]<<2)+((b[24]&0x0f)<<10)] as const;
  if(asciiAt(b,"VP8 ",12)&&b[23]===0x9d&&b[24]===1&&b[25]===0x2a)return [(b[26]+b[27]*256)&0x3fff,(b[28]+b[29]*256)&0x3fff] as const;
  return null;
}

export function inspectNotebookAttachment(bytes:Uint8Array):{type:NotebookAttachmentType; dimensions?:readonly[number,number]}|null {
  const b=bytes;
  if(b.length>=8&&asciiAt(b,"%PDF-")&&b[5]>=0x31&&b[5]<=0x32&&b[6]===0x2e&&b[7]>=0x30&&b[7]<=0x39)
    return {type:"application/pdf"};
  let dimensions:readonly[number,number]|null=null, type:NotebookAttachmentType|undefined;
  if(b.length>=24&&[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n)&&asciiAt(b,"IHDR",12)) {
    type="image/png";
    const d=new DataView(b.buffer,b.byteOffset,b.byteLength);
    dimensions=[d.getUint32(16),d.getUint32(20)];
  }else if((asciiAt(b,"GIF87a")||asciiAt(b,"GIF89a"))&&b.length>=13) {
    type="image/gif";dimensions=[b[6]+256*b[7],b[8]+256*b[9]];
  }else if(asciiAt(b,"RIFF")&&asciiAt(b,"WEBP",8)) {
    type="image/webp";dimensions=webpDimensions(b);
  }else if(b[0]===255&&b[1]===216&&b[2]===255){
    type="image/jpeg";dimensions=jpegDimensions(b);
  }
  if(type&&dimensions){
    if(!validRaster(...dimensions))throw new Error("This image is too large to preview. Use an image under 24 megapixels.");
    return {type,dimensions};
  }
  return null;
}

export async function prepareNotebookAttachment(blob:Blob,name:unknown,caption:unknown=""):Promise<NotebookAttachmentFile> {
  if(!(blob instanceof Blob)||blob.size<1||blob.size>attachmentLimits.bytesPerFile)throw new Error("Each attachment must be between 1 byte and 8 MB.");
  const isJpeg = blob.type==="image/jpeg" || blob.type==="image/jpg" || (typeof name==="string" && /\.jpe?g$/i.test(name));
  // Most formats need only the fixed header; allow a full capped scan for JPEG
  // EXIF and per-marker data that can place start-of-frame farther into the file.
  let examined = new Uint8Array(await blob.slice(0,isJpeg?blob.size:64).arrayBuffer());
  if(!isJpeg&&examined[0]===255&&examined[1]===216&&blob.size>64)examined=new Uint8Array(await blob.arrayBuffer());
  const format=inspectNotebookAttachment(examined);
  if(!format)throw new Error("Use a recognisable PNG, JPEG, GIF, WebP or PDF file.");
  const mime=blob.type==="image/jpg"?"image/jpeg":blob.type;
  if(mime&&mime!=="application/octet-stream"&&mime!==format.type)throw new Error("This file’s content doesn’t match its format.");
  return {name:safeAttachmentName(name,format.type),caption:safeAttachmentCaption(caption),type:format.type,size:blob.size,blob:blob.slice(0,blob.size,format.type)};
}

type StoredKey={scope:string; noteId:string; id:string};
type StoredRecord=Omit<NotebookAttachment,"blob"|"portableId">&StoredKey&{blob?:Blob};
type StoredPayload=StoredKey&{bytes:ArrayBuffer};
const databaseName="elevateu:my-notebook:attachments:v1", storeName="attachments", payloadName="attachment-bytes";
const storageKey=(record:StoredKey)=>[record.scope,record.noteId,record.id];
let opening:Promise<IDBDatabase>|undefined;

function db() {
  if(opening)return opening;
  opening=new Promise<IDBDatabase>((resolve,reject)=>{
    if(typeof indexedDB==="undefined"){reject(new Error("This browser doesn’t provide local attachment storage."));return;}
    const req=indexedDB.open(databaseName,2);
    req.onupgradeneeded=event=>{
      if(event.oldVersion<1){
        const os=req.result.createObjectStore(storeName,{keyPath:["scope","noteId","id"]});
        os.createIndex("page",["scope","noteId"]);
        os.createIndex("scope","scope");
      }
      if(event.oldVersion<2)req.result.createObjectStore(payloadName,{keyPath:["scope","noteId","id"]});
    };
    req.onsuccess=()=>{
      const connection=req.result;
      connection.onversionchange=()=>{connection.close();opening=undefined;};
      resolve(connection);
    };
    req.onerror=()=>reject(new Error("Local attachment storage couldn’t open."));
    req.onblocked=()=>reject(new Error("Close other ElevateU tabs and try opening attachments again."));
  }).catch(error=>{opening=undefined;throw error;});
  return opening;
}
function req<T>(request:IDBRequest<T>) {
  return new Promise<T>((resolve,reject)=>{
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error??new Error("Attachment storage couldn’t finish."));
  });
}
function done(transaction:IDBTransaction) {
  const result=new Promise<void>((resolve,reject)=>{
    transaction.oncomplete=()=>resolve();
    transaction.onabort=()=>reject(transaction.error??new Error("The attachment change wasn’t saved."));
    transaction.onerror=event=>reject((event.target as IDBRequest | null)?.error??transaction.error??new Error("The attachment change wasn’t saved."));
  });
  // A request can reject before the transaction; attach a handler synchronously.
  void result.catch(()=>undefined);
  return result;
}
function scopePage(scope:string,noteId:string) {
  if(typeof scope!=="string"||!scope||scope.length>200||typeof noteId!=="string"||!/^[a-zA-Z0-9_-]{1,128}$/.test(noteId))
    throw new Error("This notebook page cannot store attachments.");
  return [scope,noteId] as [string,string];
}
function publicRecord(row:StoredRecord,blob:Blob):NotebookAttachment {
  const marks=row.type==="application/pdf"?readNotebookPdfMarks(row.pdfMarks):null;
  return {id:row.id,name:row.name,caption:row.caption,type:row.type,size:row.size,blob,createdAt:row.createdAt,updatedAt:row.updatedAt,...marks?.length&&{pdfMarks:marks}};
}
function readAttachment(row:StoredRecord,payload:IDBObjectStore):Promise<NotebookAttachment> {
  // v1 stored Files/Blobs inline. Continue to read them without migration.
  if(row.blob instanceof Blob)return Promise.resolve(publicRecord(row,row.blob));
  return req(payload.get(storageKey(row)) as IDBRequest<StoredPayload|undefined>).then(data=>{
    if(!data||!(data.bytes instanceof ArrayBuffer)||data.bytes.byteLength!==row.size)
      throw new Error("An attachment’s local file could not be read. Its record hasn’t been deleted.");
    return publicRecord(row,new Blob([data.bytes],{type:row.type}));
  });
}

/**
 * Queue dependent requests inside the native read event. WebKit can deactivate
 * transactions before an awaited continuation gets a chance to add requests.
 */
function withAttachmentRows<R,T>(
  connection:IDBDatabase, mode:IDBTransactionMode,
  read:(store:IDBObjectStore)=>IDBRequest<R>,
  apply:(store:IDBObjectStore,payload:IDBObjectStore,result:R)=>T|Promise<T>,
) {
  const transaction=connection.transaction([storeName,payloadName],mode),completed=done(transaction);
  const value=new Promise<T>((resolve,reject)=>{
    const store=transaction.objectStore(storeName),payload=transaction.objectStore(payloadName);
    function fail(error:unknown){
      try{transaction.abort();}catch{/* A failed request can already have aborted. */}
      reject(error);
    }
    try{
      const reading=read(store);
      reading.onsuccess=()=>{
        try{resolve(apply(store,payload,reading.result));}
        catch(error){fail(error);}
      };
      reading.onerror=()=>fail(reading.error??new Error("Attachment storage couldn’t finish."));
    }catch(error){fail(error);}
  });
  return value.then(async result=>{await completed;return result;}).catch(handleDbError);
}

function handleDbError(error:unknown):never {
  if(error instanceof DOMException && (error.name==="QuotaExceededError" || error.name==="NS_ERROR_DOM_QUOTA_REACHED"))
    throw new Error("Your browser’s storage is full. Export or remove attachments to make space.");
  throw error;
}

export async function listNotebookAttachments(scope:string,noteId:string) {
  const key=scopePage(scope,noteId), connection=await db();
  return withAttachmentRows(connection,"readonly",os=>os.index("page").getAll(IDBKeyRange.only(key)) as IDBRequest<StoredRecord[]>,
    (_,data,rows)=>Promise.all(rows.sort((a,b)=>a.createdAt-b.createdAt).map(row=>readAttachment(row,data))));
}

export async function listNotebookAttachmentGroups(scope:string,noteIds:ReadonlySet<string>) {
  scopePage(scope,"backup");
  const connection=await db();
  return withAttachmentRows(connection,"readonly",os=>os.index("scope").getAll(IDBKeyRange.only(scope)) as IDBRequest<StoredRecord[]>,async (_,data,rows)=>{
    // All payload reads are queued by the synchronous map, before the first await.
    const selected=await Promise.all(rows.filter(row=>noteIds.has(row.noteId)).map(async row=>[row.noteId,await readAttachment(row,data)] as const));
    const grouped=new Map<string,NotebookAttachment[]>();
    for(const [noteId,entry] of selected){
      const pages=grouped.get(noteId)??[];
      pages.push(entry);grouped.set(noteId,pages);
    }
    return grouped;
  });
}

export type NotebookAttachmentMetadata=Pick<NotebookAttachment,"id"|"name"|"caption"|"size"|"type"|"createdAt"|"pdfMarks">&{noteId:string};
export async function listNotebookAttachmentMetadata(scope:string,noteIds:ReadonlySet<string>):Promise<NotebookAttachmentMetadata[]> {
  scopePage(scope,"asset-index");
  const connection=await db();
  // Search only indexes metadata. No attachment bodies are opened or transferred.
  return withAttachmentRows(connection,"readonly",os=>os.index("scope").getAll(IDBKeyRange.only(scope)) as IDBRequest<StoredRecord[]>,
    (_,data,rows)=>rows.filter(row=>noteIds.has(row.noteId)).map(row=>({id:row.id,noteId:row.noteId,name:row.name,caption:row.caption,
      size:row.size,type:row.type,createdAt:row.createdAt,pdfMarks:readNotebookPdfMarks(row.pdfMarks)??[]})));
}

export type AddNotebookAttachmentsOptions={preservePortableIds?:boolean};
export async function addNotebookAttachments(scope:string,noteId:string,files:readonly NotebookAttachmentFile[],options:AddNotebookAttachmentsOptions={}) {
  scopePage(scope,noteId);
  if(!files.length||files.length>attachmentLimits.countPerPage)throw new Error("Choose up to 12 attachments at a time.");
  // The writer owns validation too: callers cannot bypass the byte policy by forging metadata.
  const checked:Array<{file:NotebookAttachmentFile;bytes:ArrayBuffer;portableId?:string}>=[];
  const supplied=new Set<string>();
  let total=0;
  for(const file of files){
    const portableId=file.portableId;
    if(portableId!==undefined){
      if(!isNotebookPdfId(portableId)||supplied.has(portableId))throw new Error("Attachments contain an invalid or duplicate portable ID.");
      supplied.add(portableId);
    }
    const prepared=await prepareNotebookAttachment(file.blob,file.name,file.caption);
    total+=prepared.size;
    if(total>attachmentLimits.bytesPerPage)throw new Error("Attachments can use at most 24 MB per page.");
    const marks=readNotebookPdfMarks(file.pdfMarks);
    if(marks===null||(marks.length&&prepared.type!=="application/pdf"))throw new Error("This file contains invalid PDF page marks.");
    // Blob/File serialization can fail in WebKit or in an embedded browser.
    // Store a byte buffer in a separate object store, leaving metadata reads cheap.
    checked.push({file:{...prepared,...marks.length&&{pdfMarks:marks}},bytes:await prepared.blob.arrayBuffer(),portableId});
  }
  const connection=await db();
  const added=await withAttachmentRows(connection,"readwrite",os=>os.index("scope").getAll(IDBKeyRange.only(scope)) as IDBRequest<StoredRecord[]>,(os,data,all)=>{
    const existing=all.filter(row=>row.noteId===noteId);
    if(existing.length+checked.length>attachmentLimits.countPerPage)throw new Error("This page already has too many attachments (12 max).");
    if(existing.reduce((n,x)=>n+x.size,0)+total>attachmentLimits.bytesPerPage)throw new Error("Attachments can use at most 24 MB per page.");
    if(all.length+checked.length>attachmentLimits.countPerScope ||
       all.reduce((n,x)=>n+x.size,0)+total>attachmentLimits.bytesPerScope)
      throw new Error("Your notebook attachment storage is full. Export or remove attachments to make space.");
    const inPage=new Set(existing.map(row=>row.id));
    if(options.preservePortableIds&&[...supplied].some(id=>inPage.has(id)))
      throw new Error("An attachment ID already exists on this page. Nothing was overwritten.");
    // Reserve requested IDs before generating new IDs, even when the normal
    // import mode intentionally gives every incoming attachment a fresh ID.
    const unavailable=new Set([...inPage,...supplied]);
    function freshId(){
      for(let attempt=0;attempt<8;attempt++){
        const candidate=crypto.randomUUID();
        if(!unavailable.has(candidate)){unavailable.add(candidate);return candidate;}
      }
      throw new Error("Couldn’t allocate a new attachment ID. Nothing was overwritten.");
    }
    const rows=checked.map(({file,bytes,portableId})=>({
      file,bytes,id:options.preservePortableIds&&portableId?portableId:freshId(),
    }));
    const now=Date.now();
    return rows.map(({file,bytes,id})=>{
      const {blob,...fields}=file;
      const key={scope,noteId,id};
      const row:StoredRecord={...fields,...key,createdAt:now,updatedAt:now};
      os.add(row);
      data.add({...key,bytes} satisfies StoredPayload);
      return publicRecord(row,blob);
    });
  });
  return added;
}
export async function updateNotebookAttachment(scope:string,noteId:string,id:string,name:unknown,caption:unknown) {
  const prefix=scopePage(scope,noteId), connection=await db();
  return withAttachmentRows(connection,"readwrite",os=>os.get([...prefix,id]) as IDBRequest<StoredRecord|undefined>,(os,data,value)=>{
    if(!value)throw new Error("This attachment is no longer on the page.");
    value.name=safeAttachmentName(name,value.type);
    value.caption=safeAttachmentCaption(caption);
    value.updatedAt=Date.now();
    os.put(value);
    return readAttachment(value,data);
  });
}
/** Update a local PDF's sidecar marks in the same scoped, atomic IndexedDB row. */
async function changeNotebookAttachmentMarks(scope:string,noteId:string,attachmentId:string,mutate:(items:NotebookPdfMark[])=>NotebookPdfMark[]) {
  const prefix=scopePage(scope,noteId);
  if(!isNotebookPdfId(attachmentId))throw new Error("Invalid notebook attachment.");
  const connection=await db();
  return withAttachmentRows(connection,"readwrite",os=>os.get([...prefix,attachmentId]) as IDBRequest<StoredRecord|undefined>,(os,_,row)=>{
    if(!row||row.type!=="application/pdf")throw new Error("This PDF is no longer attached to the page.");
    const previous=readNotebookPdfMarks(row.pdfMarks);
    if(previous===null)throw new Error("The saved PDF marks couldn’t be read. They haven’t been overwritten.");
    const next=readNotebookPdfMarks(mutate(previous));
    if(next===null)throw new Error("This attachment has too many marks or contains an invalid mark.");
    row.pdfMarks=next;
    row.updatedAt=Date.now();
    os.put(row);
    return next;
  });
}

export function saveNotebookAttachmentPdfMark(scope:string,noteId:string,attachmentId:string,input:NotebookPdfMarkInput,id?:string) {
  const data=readNotebookPdfMarkInput(input);
  if(!data||id!==undefined&&!isNotebookPdfId(id))throw new Error("Enter a valid PDF page mark.");
  return changeNotebookAttachmentMarks(scope,noteId,attachmentId,items=>{
    const now=Date.now();
    if(id){
      const current=items.find(item=>item.id===id);
      if(!current)throw new Error("This PDF mark no longer exists.");
      return items.map(item=>item.id===id?{...current,...data,region:data.region,updatedAt:Math.max(current.createdAt,now)}:item);
    }
    if(items.length===notebookPdfMarkLimits.count)throw new Error("This PDF already has 50 page marks. Remove one before adding another.");
    return [...items,{...data,id:crypto.randomUUID(),createdAt:now,updatedAt:now}];
  });
}
export function deleteNotebookAttachmentPdfMark(scope:string,noteId:string,attachmentId:string,id:string) {
  if(!isNotebookPdfId(id))throw new Error("Invalid PDF page mark.");
  return changeNotebookAttachmentMarks(scope,noteId,attachmentId,items=>items.filter(item=>item.id!==id));
}

export async function deleteNotebookAttachment(scope:string,noteId:string,id:string) {
  const prefix=scopePage(scope,noteId), connection=await db(), tx=connection.transaction([storeName,payloadName],"readwrite"), completed=done(tx);
  tx.objectStore(storeName).delete([...prefix,id]);
  tx.objectStore(payloadName).delete([...prefix,id]);
  try{await completed;}catch(error){handleDbError(error);}
}
export async function deleteNotebookAttachments(scope:string,noteId:string) {
  const prefix=scopePage(scope,noteId), connection=await db();
  await withAttachmentRows(connection,"readwrite",os=>os.index("page").getAllKeys(IDBKeyRange.only(prefix)),(os,data,keys)=>{
    for(const key of keys){os.delete(key);data.delete(key);}
  });
}

const bundleKind="elevateu.notebook.attachments";
const b64=/^[A-Za-z0-9+/]*={0,2}$/;
function encodeBase64(bytes:Uint8Array) {
  let raw="";
  for(let i=0;i<bytes.length;i+=0x6000)raw+=String.fromCharCode(...bytes.subarray(i,i+0x6000));
  return btoa(raw);
}
export async function exportNotebookAttachmentPack(files:readonly NotebookAttachment[]) {
  if(files.length>attachmentLimits.countPerPage||files.reduce((n,x)=>n+x.size,0)>attachmentLimits.bytesPerPage)throw new Error("Attachments exceed the export limit.");
  const items=[],portableIds=new Set<string>();
  for(const file of files){
    if(!isNotebookPdfId(file.id)||portableIds.has(file.id))throw new Error("Attachments contain an invalid or duplicate portable ID.");
    portableIds.add(file.id);
    items.push({
      name:file.name,caption:file.caption,type:file.type,size:file.size,portableId:file.id,
      data:encodeBase64(new Uint8Array(await file.blob.arrayBuffer())),
      ...file.type==="application/pdf"&&file.pdfMarks?.length&&{pdfMarks:file.pdfMarks},
    });
  }
  return new Blob([JSON.stringify({kind:bundleKind,version:1,items})],{type:"application/json"});
}
export async function importNotebookAttachmentPack(file:Blob) {
  if(file.size<1||file.size>attachmentLimits.bundleBytes)throw new Error("Choose an attachment pack under 34 MB.");
  let raw: {kind?:unknown; version?:unknown; items?:unknown};
  try{raw=JSON.parse(await file.text());}catch{throw new Error("This file is not an ElevateU attachment pack.");}
  if(!raw||typeof raw!=="object"||raw.kind!==bundleKind||raw.version!==1||!Array.isArray(raw.items)||
      !raw.items.length||raw.items.length>attachmentLimits.countPerPage)throw new Error("This file is not an ElevateU attachment pack.");
  let size=0;
  const files:NotebookAttachmentFile[]=[],portableIds=new Set<string>();
  for(const entry of raw.items) {
    if(!entry||typeof entry!=="object"||!recognized(entry.type)||!Number.isInteger(entry.size)||
       entry.size<1||entry.size>attachmentLimits.bytesPerFile||typeof entry.data!=="string"||
       entry.data.length!==Math.ceil(entry.size/3)*4||!b64.test(entry.data))throw new Error("This attachment pack contains an invalid file.");
    const portableId:unknown=entry.portableId;
    if(portableId!==undefined){
      if(!isNotebookPdfId(portableId)||portableIds.has(portableId))throw new Error("This attachment pack contains an invalid or duplicate portable ID.");
      portableIds.add(portableId);
    }
    size+=entry.size;
    if(size>attachmentLimits.bytesPerPage)throw new Error("An attachment pack can contain at most 24 MB of files.");
    const decoded=atob(entry.data);
    if(decoded.length!==entry.size)throw new Error("This attachment pack contains an invalid file.");
    const bytes=Uint8Array.from(decoded,c=>c.charCodeAt(0));
    const prepared=await prepareNotebookAttachment(new Blob([bytes],{type:entry.type}),entry.name,entry.caption);
    const marks=readNotebookPdfMarks(entry.pdfMarks);
    if(marks===null||(marks.length&&prepared.type!=="application/pdf"))throw new Error("This attachment pack contains invalid PDF page marks.");
    files.push({...prepared,...marks.length&&{pdfMarks:marks},...typeof portableId==="string"&&{portableId}});
  }
  return files;
}

/** Portable, whole-page file backup; intentionally excludes note text and account identifiers. */
export async function exportNotebookAttachmentPackForPage(scope:string,noteId:string) {
  return exportNotebookAttachmentPack(await listNotebookAttachments(scope,noteId));
}

/** Copy a pack to a page after validation. Existing attachments are left intact. */
export async function importNotebookAttachmentPackForPage(scope:string,noteId:string,bundle:Blob) {
  return addNotebookAttachments(scope,noteId,await importNotebookAttachmentPack(bundle));
}
