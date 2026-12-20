import {test} from "node:test";
import assert from "node:assert/strict";
import {
  addNotebookAttachments, deleteNotebookAttachment, deleteNotebookAttachmentPdfMark, deleteNotebookAttachments,
  exportNotebookAttachmentPack, importNotebookAttachmentPack, listNotebookAttachmentGroups, listNotebookAttachments, prepareNotebookAttachment,
  saveNotebookAttachmentPdfMark, updateNotebookAttachment,
} from "../src/lib/notebookAttachments";

type Row={scope:string;noteId:string;id:string};
type RequestBox={result?:unknown;error?:Error;onsuccess?:()=>void;onerror?:()=>void};
function scopedKey(row:Row){return JSON.stringify([row.scope,row.noteId,row.id]);}

/** A strict transaction fixture: writes are allowed only while dispatching a request event. */
function installStrictIndexedDb() {
  const storage=new Map<string,Map<string,Row>>();
  const connection={
    transaction(_names:string[],mode:string){
      const working=new Map([...storage].map(([name,rows])=>[name,new Map(rows)]));
      let active=true,remaining=0,aborted=false,completed=false;
      queueMicrotask(()=>{active=false;});
      const tx={
        error:null as Error|null,onabort:undefined as (()=>void)|undefined,onerror:undefined as ((event:{target:RequestBox})=>void)|undefined,
        oncomplete:undefined as (()=>void)|undefined,
        abort(){
          aborted=true;queueMicrotask(()=>tx.onabort?.());
        },
        objectStore(name:string){
          const selected=working.get(name)??new Map<string,Row>();
          working.set(name,selected);
          const filter=(index:string,key:unknown)=>[...selected.values()].filter(row=>index==="scope"?row.scope===key:
            Array.isArray(key)&&row.scope===key[0]&&row.noteId===key[1]);
          return {
            get:(key:unknown)=>schedule(()=>structuredClone(selected.get(JSON.stringify(key)))),
            index:(index:string)=>({
              getAll:(key:unknown)=>schedule(()=>structuredClone(filter(index,key))),
              getAllKeys:(key:unknown)=>schedule(()=>filter(index,key).map(row=>[row.scope,row.noteId,row.id])),
            }),
            add:(row:Row)=>schedule(()=>{
              if("blob" in row)throw new DOMException("WebKit cannot serialize this Blob payload","DataCloneError");
              selected.set(scopedKey(row),structuredClone(row));
            }),
            put:(row:Row)=>schedule(()=>selected.set(scopedKey(row),structuredClone(row))),
            delete:(key:unknown)=>schedule(()=>selected.delete(JSON.stringify(key))),
          };
        }
      };
      function schedule(run:()=>unknown) {
        if(!active||aborted||completed)throw new DOMException("Transaction inactive outside request callback","TransactionInactiveError");
        const request:RequestBox={};
        remaining++;
        queueMicrotask(()=>{
          if(aborted)return;
          active=true;
          try{request.result=run();request.onsuccess?.();}
          catch(error){
            request.error=error as Error;
            request.onerror?.();tx.onerror?.({target:request});tx.abort();
          }finally{active=false;remaining--;}
          if(!remaining&&!aborted&&!completed){
            completed=true;
            if(mode==="readwrite"){storage.clear();for(const [key,value] of working)storage.set(key,value);}
            tx.oncomplete?.();
          }
        });
        return request;
      }
      return tx;
    }
  };
  const globalSettings=Object.getOwnPropertyDescriptors(globalThis);
  Object.defineProperty(globalThis,"indexedDB",{configurable:true,value:{open(){
    const request:RequestBox={result:connection};
    queueMicrotask(()=>request.onsuccess?.());
    return request;
  }}});
  Object.defineProperty(globalThis,"IDBKeyRange",{configurable:true,value:{only:(key:unknown)=>key}});
  return ()=>{
    for(const key of ["indexedDB","IDBKeyRange"] as const){
      if(globalSettings[key])Object.defineProperty(globalThis,key,globalSettings[key]);
      else Reflect.deleteProperty(globalThis,key);
    }
  };
}

test("storage can add, rename, edit PDF marks and purge records with strict transaction active windows",async()=>{
  const cleanup=installStrictIndexedDb();
  try {
    const input=await prepareNotebookAttachment(new Blob(["%PDF-1.7\n"],{type:"application/pdf"}),"paper.pdf");
    const [file,sibling]=await addNotebookAttachments("account","page-a",[input,input]);
    const [other]=await addNotebookAttachments("account","page-b",[input]);
    const stored=await listNotebookAttachments("account","page-a");
    assert.equal(stored.length,2);
    assert.equal(await stored[0].blob.text(),"%PDF-1.7\n");
    assert.equal((await listNotebookAttachments("other-account","page-a")).length,0);

    const changed=await updateNotebookAttachment("account","page-a",file.id,"New title.pdf","Annotated");
    assert.equal(changed.name,"New title.pdf");assert.equal(changed.caption,"Annotated");
    const draft={page:2,title:"A note",text:"A short thought.",color:"violet" as const};
    const [created]=await saveNotebookAttachmentPdfMark("account","page-a",file.id,draft);
    const [updated]=await saveNotebookAttachmentPdfMark("account","page-a",file.id,{...draft,title:"Detailed note"},created.id);
    assert.equal(updated.title,"Detailed note");

    const groups=await listNotebookAttachmentGroups("account",new Set(["page-a","page-b"]));
    assert.equal(groups.get("page-a")?.find(row=>row.id===file.id)?.pdfMarks?.[0].title,"Detailed note");
    await assert.rejects(()=>updateNotebookAttachment("account","page-b",file.id,"Wrong page.pdf",""),/no longer on the page/);
    const packed=await exportNotebookAttachmentPack((await listNotebookAttachments("account","page-a")).filter(row=>row.id===file.id));
    const [parsed]=await importNotebookAttachmentPack(packed);
    assert.equal(parsed.portableId,file.id);
    const [ordinary]=await addNotebookAttachments("account","page-a",[parsed]);
    assert.notEqual(ordinary.id,file.id);
    const [restored]=await addNotebookAttachments("account","restored-note",[parsed],{preservePortableIds:true});
    assert.equal(restored.id,file.id);
    assert.equal(restored.pdfMarks?.[0].title,"Detailed note");
    const restoredBefore=await listNotebookAttachments("account","restored-note");
    await assert.rejects(()=>addNotebookAttachments("account","restored-note",[
      {...parsed,portableId:"new-id"},parsed,
    ],{preservePortableIds:true}),/Nothing was overwritten/);
    const restoredAfter=await listNotebookAttachments("account","restored-note");
    assert.deepEqual(restoredAfter.map(row=>row.id),restoredBefore.map(row=>row.id));
    await assert.rejects(()=>addNotebookAttachments("account","bad-restore",[parsed,parsed],{preservePortableIds:true}),/duplicate portable ID/);
    assert.deepEqual(await listNotebookAttachments("account","bad-restore"),[]);
    await deleteNotebookAttachment("account","page-a",ordinary.id);
    assert.deepEqual(await deleteNotebookAttachmentPdfMark("account","page-a",file.id,created.id),[]);
    await deleteNotebookAttachment("account","page-a",sibling.id);
    assert.equal((await listNotebookAttachments("account","page-a")).length,1);
    await deleteNotebookAttachments("account","page-a");
    assert.deepEqual(await listNotebookAttachments("account","page-a"),[]);
    assert.equal((await listNotebookAttachments("account","page-b"))[0].id,other.id);
  }finally{cleanup();}
});
