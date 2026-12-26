import assert from "node:assert/strict";
import test from "node:test";
import { blankBlock, emptyMethodDraft, interleavePlan, keepMethodDraft, methodRateCard, methodReviewCards, parseMethodDrafts,
  readMethodDrafts, resetMethodDraft, saveMethodNotebook, type MethodAuthoredInput } from "../src/lib/studyMethods";
import { loadNotebook, notebookStorageKeys, saveNotebook } from "../src/lib/notebookStorage";
import { updateNotebookNote } from "../src/lib/notebook";

const biology={path:"/gcse/biology/aqa",name:"Biology",board:"AQA",level:"GCSE"};
const other={...biology,path:"/gcse/biology/ocr",board:"OCR"};
function store(){
  const values=new Map<string,string>();
  return {values,getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);},removeItem:(key:string)=>{values.delete(key);}};
}
const input:MethodAuthoredInput={id:"session-1",method:"cornell",title:"Diffusion",subject:biology.path,
  sections:[{heading:"Cue",text:"A < B\nStudent's own words."},{heading:"Summary",text:"My summary."}],
  originalCards:[{prompt:"What moves?",answer:"Particles down a concentration gradient."}]};

test("method drafts are owner-local, separate per method and only reset the selected station",()=>{
  const s=store(),r=emptyMethodDraft();
  assert.equal(keepMethodDraft("owner-a","cornell",{...r,topic:"Cells",cueRows:[{id:"cue",cue:"Question",notes:"Answer",answer:"response",revealed:true,rating:"remembered"}]},s),true);
  assert.equal(keepMethodDraft("owner-a","blurt",{topic:"Gas exchange"},s),true);
  assert.equal(readMethodDrafts("owner-b",s),"");
  const parsed=parseMethodDrafts(readMethodDrafts("owner-a",s));
  assert.equal(parsed?.cornell?.cueRows[0].rating,"remembered");
  assert.equal(parsed?.blurt?.topic,"Gas exchange");
  assert.equal(resetMethodDraft("owner-a","cornell",s),true);
  const after=parseMethodDrafts(readMethodDrafts("owner-a",s));
  assert.equal(after?.cornell,undefined);
  assert.equal(after?.blurt?.topic,"Gas exchange");
});

test("malformed draft records are never silently overwritten",()=>{
  const s=store();
  keepMethodDraft("owner","recall",{topic:"Initial"},s);
  const key=[...s.values.keys()][0];
  s.values.set(key,"not JSON");
  assert.equal(keepMethodDraft("owner","recall",{topic:"Replacement"},s),false);
  assert.equal(resetMethodDraft("owner","recall",s),false);
  assert.equal(s.getItem(key),"not JSON");
});

test("only complete original cards are saved as actual Notebook cards after explicit opt-in; no copied protected content",()=>{
  const s=store();
  const noCards=saveMethodNotebook("a",{...input,originalCards:undefined},[biology,other],s,10);
  assert.ok(noCards.ok);
  let book=loadNotebook("a",s);
  assert.ok(book.ok);
  assert.equal(book.state.notes.length,1);
  assert.equal(book.state.notes[0].recall?.length,0);
  const saved=saveMethodNotebook("a",input,[biology,other],s,20);
  assert.ok(saved.ok);
  assert.equal(saved.noteId,noCards.noteId);
  assert.equal(saved.cards,1);
  book=loadNotebook("a",s);assert.ok(book.ok);
  assert.equal(book.state.notes.length,1);
  assert.equal(book.state.notes[0].resource?.href,biology.path);
  assert.equal(book.state.notes[0].recall?.[0].personal,true);
  assert.ok(JSON.stringify(book.state.notes[0].content).includes("A < B"));
  const otherBook=loadNotebook("b",s);assert.ok(otherBook.ok);
  assert.equal(otherBook.state.notes.length,0);
  const replay=saveMethodNotebook("a",input,[biology],s,30);
  assert.deepEqual(replay,saved);
});

test("edited draft creates one additional versioned note, then uses its new capture id to avoid duplicates",()=>{
  const s=store();
  const first=saveMethodNotebook("a",input,[biology],s,10);
  assert.ok(first.ok);
  const change={...input,sections:[{heading:"New own answer",text:"Updated"}]};
  const second=saveMethodNotebook("a",change,[biology],s,20);
  assert.ok(second.ok);
  assert.notEqual(second.captureId,first.captureId);
  assert.notEqual(second.noteId,first.noteId);
  assert.deepEqual(saveMethodNotebook("a",{...change,id:second.captureId},[biology],s,30),second);
  const loaded=loadNotebook("a",s);assert.ok(loaded.ok);
  assert.equal(loaded.state.notes.length,2);
});

test("rejects removed exact course and preserves unreadable notebook",()=>{
  const s=store();
  assert.equal(saveMethodNotebook("a",input,[other],s,10).ok,false);
  const key=notebookStorageKeys("a").key;
  s.setItem(key,"my broken but irreplaceable notes");
  assert.equal(saveMethodNotebook("a",input,[biology],s,10).ok,false);
  assert.equal(s.getItem(key),"my broken but irreplaceable notes");
});

test("spaced review consumes only exact-course original cards and updates actual due intervals without double rating",()=>{
  const s=store(),now=Date.UTC(2026,11,23,12);
  const saved=saveMethodNotebook("a",input,[biology,other],s,now);assert.ok(saved.ok);
  assert.ok(saveMethodNotebook("a",{...input,id:"session-2",subject:other.path},[biology,other],s,now).ok);
  let loaded=loadNotebook("a",s);assert.ok(loaded.ok);
  assert.equal(methodReviewCards(loaded.state,"",now).due.length,2);
  const queue=methodReviewCards(loaded.state,biology.path,now);
  assert.equal(queue.due.length,1);
  const original=queue.due[0],rated=methodRateCard("a",original,"remembered",s,now);
  assert.ok(rated.ok);
  assert.equal(rated.nextDue,now+86_400_000);
  assert.equal(methodRateCard("a",original,"remembered",s,now).ok,false);
  assert.equal(methodRateCard("b",original,"again",s,now).ok,false);
  loaded=loadNotebook("a",s);assert.ok(loaded.ok);
  const updated=methodReviewCards(loaded.state,biology.path,now);
  assert.equal(updated.due.length,0);
  assert.equal(updated.next,rated.nextDue);
  // Removing the personal attestation excludes the card from the method station.
  const source=loaded.state.notes.find(note=>note.id===original.noteId)!;
  const unverified=source.recall!.map(card=>({...card,personal:undefined}));
  const next=updateNotebookNote(loaded.state,source.id,{recall:unverified},now);
  assert.equal(saveNotebook(next,"a",loaded.revision,s).ok,true);
  assert.equal(methodReviewCards(next,biology.path,now).all.length,0);
});

test("interleaving refuses incomplete or duplicate topics and emits exact, bounded, alternating session blocks",()=>{
  const first={...blankBlock("a"),subject:biology.path,topic:"Cell biology",minutes:10};
  const second={...blankBlock("b"),subject:other.path,topic:"Cell biology",minutes:15};
  assert.equal(interleavePlan([first,{...second,subject:biology.path}],2,[biology,other]).ok,false);
  assert.equal(interleavePlan([first,blankBlock("b")],2,[biology,other]).ok,false);
  assert.equal(interleavePlan([first,second],2,[biology]).ok,false);
  const plan=interleavePlan([first,second],2,[biology,other]);assert.ok(plan.ok);
  assert.equal(plan.minutes,50);
  assert.deepEqual(plan.blocks.map(block=>block.subject),[biology.path,other.path,biology.path,other.path]);
  assert.equal(new Set(plan.blocks.map(block=>block.title)).size,4);
  assert.equal(interleavePlan([first,second],8,[biology,other]).ok,false);
});
