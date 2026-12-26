import test from "node:test";
import assert from "node:assert/strict";
import { createStudyRecovery, parseStudyRecovery, previewStudyRecovery, applyStudyRecovery, type RecoveryCategory } from "../src/lib/studyRecovery";
import { bankBucket, bankStorageKey } from "../src/lib/questionBankStorage";
import { plannerStorageKey } from "../src/lib/plannedStudy";
import { paperAnswerStorageKey } from "../src/components/topical/paperAnswers";
class TestStorage {
  data=new Map<string,string>();fail?:string;
  get length(){return this.data.size;}key(i:number){return [...this.data.keys()][i]??null;}
  getItem(key:string){return this.data.get(key)??null;}
  setItem(key:string,value:string){if(key===this.fail)throw Error("quota");this.data.set(key,value);}
  removeItem(key:string){this.data.delete(key);}
}
const owner="user_one", other="user_two", path="/gcse/biology/aqa";
const id="aqa-gcse-biology-2024-1-01.1", id2="aqa-gcse-biology-2024-1-01.2";
const attempt="try-abc", collection="12345678-1234-1234-1234-123456789abc";
const all=new Set<RecoveryCategory>(["attempts","bookmarks","collections","shortcuts","plan"]);
const session={attemptId:attempt,ids:[id,id2],at:0,mode:"practice",startedAt:1000,savedAt:2000,elapsedMs:500,runStartedAt:1800,marks:{},prior:{},visited:[id],flagged:[id2]};
function data(storage:TestStorage){
  storage.setItem(bankStorageKey(owner,"practice-session",path+":"+attempt),JSON.stringify(session));
  storage.setItem(paperAnswerStorageKey(owner,attempt+":"+id),JSON.stringify({at:2000,text:"My saved answer",workingText:"10 + 12"}));
  storage.setItem(bankStorageKey(owner,"scores",bankBucket(id)),JSON.stringify({[id]:{awarded:1,max:2,method:"self",at:2000}}));
  storage.setItem(bankStorageKey(owner,"bookmarks",bankBucket(id)),JSON.stringify([id]));
  storage.setItem(bankStorageKey(owner,"practice-collection",collection),JSON.stringify({id:collection,name:"Practice",course:path,ids:[id],createdAt:1000}));
  storage.setItem(bankStorageKey(owner,"revision-shortcuts"),JSON.stringify([{href:path+"/past-papers",label:"Papers"}]));
  storage.setItem(plannerStorageKey(owner),JSON.stringify([{id:"block-one",title:"Review biology",date:"2026-12-23",time:"17:00",duration:30,subjectKey:path}]));
}
test("one file selectively restores exact current profile data, never another account or arbitrary keys",async()=>{
  const source=new TestStorage();data(source);
  source.setItem(bankStorageKey(other,"scores",bankBucket(id2)),JSON.stringify({[id2]:{awarded:2,max:2,method:"self"}}));
  source.setItem(bankStorageKey(owner,"legacy-provenance","stuff"),"PRIVATE-METADATA");
  const file=await createStudyRecovery(owner,all,source);
  const raw=await file.text();
  assert(!raw.includes("PRIVATE-METADATA")&&!raw.includes(other));
  await assert.rejects(parseStudyRecovery(file,other),/different ElevateU profile/);
  const parsed=await parseStudyRecovery(file,owner);
  const target=new TestStorage();
  const preview=previewStudyRecovery(target,owner,parsed,new Set(["attempts","plan"]));
  assert.equal(preview.counts.attempts.added,3);
  await applyStudyRecovery(target,owner,preview);
  assert.equal(JSON.parse(target.getItem(paperAnswerStorageKey(owner,attempt+":"+id))!).workingText,"10 + 12");
  assert.equal(JSON.parse(target.getItem(bankStorageKey(owner,"practice-session",path+":"+attempt))!).runStartedAt,undefined);
  assert.equal(target.getItem(bankStorageKey(owner,"bookmarks",bankBucket(id))),null);
  assert.equal(JSON.parse(target.getItem(plannerStorageKey(owner))!)[0].title,"Review biology");
});
test("same-session collisions keep local session and never pair imported working with it",async()=>{
  const source=new TestStorage();data(source);
  const parsed=await parseStudyRecovery(await createStudyRecovery(owner,all,source),owner);
  const target=new TestStorage();
  const sessionKey=bankStorageKey(owner,"practice-session",path+":"+attempt);
  target.setItem(sessionKey,JSON.stringify({...session,savedAt:4000,at:1,submittedAt:4000}));
  const preview=previewStudyRecovery(target,owner,parsed,all);
  assert.equal(preview.counts.attempts.kept,2);
  await applyStudyRecovery(target,owner,preview);
  assert.equal(JSON.parse(target.getItem(sessionKey)!).submittedAt,4000);
  assert.equal(target.getItem(paperAnswerStorageKey(owner,attempt+":"+id)),null);
});
test("reject changed state after preview; rollback atomic local writes on quota failure",async()=>{
  const source=new TestStorage();data(source);
  const parsed=await parseStudyRecovery(await createStudyRecovery(owner,all,source),owner);
  const target=new TestStorage();let preview=previewStudyRecovery(target,owner,parsed,all);
  target.setItem(plannerStorageKey(owner),"[]");
  await assert.rejects(applyStudyRecovery(target,owner,preview),/changed since the preview/);
  assert.equal(target.length,1);
  preview=previewStudyRecovery(target,owner,parsed,all);target.fail=plannerStorageKey(owner);
  await assert.rejects(applyStudyRecovery(target,owner,preview),/could not save/);
  assert.equal(target.length,1);
  assert.equal(target.getItem(plannerStorageKey(owner)),"[]");
});
test("bad backup metadata and off-origin links cannot create restore writes",async()=>{
  const source=new TestStorage();
  source.setItem(bankStorageKey(owner,"revision-shortcuts"),JSON.stringify([{href:"https://attacker.invalid",label:"Wrong"}]));
  await assert.rejects(createStudyRecovery(owner,all,source),/invalid saved record/);
  await assert.rejects(parseStudyRecovery(new Blob(["not a backup"]),owner),/Study Desk backup/);
});

test("Notebook imports independent copies and restores plan links to those copies",async()=>{
  const {initialNotebookState,createNotebookNote,defaultGeneralNotebookSectionId}=await import("../src/lib/notebook");
  const {writeNotebookWorkspaceBundle}=await import("../src/lib/notebookWorkspaceBundle");
  const {saveNotebook,loadNotebook}=await import("../src/lib/notebookStorage");
  const created=createNotebookNote(initialNotebookState(),defaultGeneralNotebookSectionId,"Old revision note");
  const original=created.state;
  const target=new TestStorage();
  const latest={...original,notes:original.notes.map(n=>({...n,title:"Newer local revision note"}))};
  assert(saveNotebook(latest,owner,0,target).ok);
  const notebook=writeNotebookWorkspaceBundle(original,[]);
  const signature="ElevateU-study-recovery-v1\n",encoder=new TextEncoder();
  const entry={category:"plan",key:"plan",value:JSON.stringify([{id:"review",title:"Review notes",date:"2026-12-23",time:"16:00",duration:15,sourceHref:"/hub?view=notebook&noteId="+created.id}])};
  const meta=encoder.encode(JSON.stringify({owner,exportedAt:1234,categories:["notebook","plan"],entries:[entry],notebookBytes:notebook.size}));
  const header=new Uint8Array(signature.length+4);header.set(encoder.encode(signature));new DataView(header.buffer).setUint32(signature.length,meta.length,true);
  const backup=await parseStudyRecovery(new Blob([header,meta,notebook]),owner);
  const preview=previewStudyRecovery(target,owner,backup,new Set(["notebook","plan"]));
  assert.equal(preview.counts.notebook.added,1);
  await applyStudyRecovery(target,owner,preview);
  const restored=loadNotebook(owner,target);
  assert(restored.ok);
  assert.equal(restored.state.notes.length,2);
  assert.equal(restored.state.notes.find(n=>n.id===created.id)?.title,"Newer local revision note");
  const imported=restored.state.notes.find(n=>n.id!==created.id);
  assert.equal(imported?.title,"Old revision note");
  assert.equal(JSON.parse(target.getItem(plannerStorageKey(owner))!)[0].sourceHref,"/hub?view=notebook&noteId="+imported?.id);
});
