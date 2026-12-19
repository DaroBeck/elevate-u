import assert from "node:assert/strict";
import test from "node:test";
import {initialNotebookState,updateNotebookNote} from "../src/lib/notebook";
import {clearQuickNoteDraft,keepQuickNoteDraft,loadQuickNoteDraft,quickNoteSubjectDefault,registerNotebookQuickWriter,saveNotebookQuickNote} from "../src/lib/notebookQuickCapture";
import {loadNotebook,notebookStorageKeys,saveNotebook} from "../src/lib/notebookStorage";

const biology={path:"/gcse/biology/aqa",name:"Biology",level:"GCSE",board:"AQA"};
const other={...biology,path:"/gcse/biology/ocr",board:"OCR"};
const draft={id:"quick-draft-1",title:"",body:"Cell membrane\n\nA < B",coursePath:biology.path};
function store(){
  const values=new Map<string,string>();
  return {
    values,
    getItem:(key:string)=>values.get(key)??null,
    setItem:(key:string,value:string)=>{values.set(key,value);},
    removeItem:(key:string)=>{values.delete(key);},
  };
}

test("adds an exact-course quick note without overwriting other account storage or rendering HTML",()=>{
  const s=store();
  const result=saveNotebookQuickNote("user_1",draft,[biology,other],s,1);
  assert.equal(result.ok,true);
  const account=loadNotebook("user_1",s);
  const guest=loadNotebook("visitor",s);
  assert.ok(account.ok&&guest.ok);
  assert.equal(guest.state.notes.length,0);
  const note=account.state.notes[0];
  assert.equal(note.title,"Cell membrane");
  assert.equal(note.resource?.href,biology.path);
  assert.equal(note.content.content?.[2].content?.[0].text,"A < B");
  assert.equal(account.state.sections.find(i=>i.id===note.sectionId)?.coursePath,biology.path);
  assert.deepEqual(saveNotebookQuickNote("user_1",draft,[biology,other],s,2),result);
  assert.equal(saveNotebookQuickNote("user_1",{...draft,body:"Other draft content"},[biology],s,3).ok,true);
  const edited=loadNotebook("user_1",s);
  assert.ok(edited.ok);
  assert.equal(edited.state.notes.length,2);
});

test("unknown context stays General; an explicitly removed subject needs a new choice",()=>{
  assert.equal(quickNoteSubjectDefault(biology.path,[biology,other]),biology.path);
  assert.equal(quickNoteSubjectDefault("Biology",[biology,other]),"");
  assert.equal(quickNoteSubjectDefault(other.path,[biology]),"");
  assert.equal(quickNoteSubjectDefault("https://example.org"+biology.path,[biology]),"");
  const s=store();
  assert.equal(saveNotebookQuickNote("visitor",draft,[other],s).ok,false);
  assert.equal(saveNotebookQuickNote("visitor",{...draft,coursePath:""},[other],s).ok,true);
  const book=loadNotebook("visitor",s);
  assert.ok(book.ok&&book.state.sections.find(section=>section.id===book.state.notes[0].sectionId)?.purpose==="general");
});

test("does not overwrite corrupt browser data, nor change a notebook if its revision changed mid-save",()=>{
  const s=store(), key=notebookStorageKeys("visitor").key;
  s.setItem(key,"do not replace");
  assert.equal(saveNotebookQuickNote("visitor",draft,[biology],s).ok,false);
  assert.equal(s.getItem(key),"do not replace");
  s.removeItem(key);
  assert.equal(saveNotebook(initialNotebookState(),"visitor",0,s).ok,true);
  let reads=0;
  const conflict={...s,getItem:(k:string)=>{
    if(k===key&&++reads===2){
      const live=JSON.parse(s.getItem(key)!);
      s.setItem(key,JSON.stringify({...live,revision:2}));
    }
    return s.getItem(k);
  }};
  assert.equal(saveNotebookQuickNote("visitor",draft,[biology],conflict).ok,false);
  const latest=loadNotebook("visitor",s);
  assert.ok(latest.ok&&latest.state.notes.length===0&&latest.revision===2);
});

test("an open session can commit its pending edits and quick note together; failed writer does not fall back",()=>{
  let state=initialNotebookState();
  const s=store();
  const original=saveNotebookQuickNote("visitor",{...draft,coursePath:""},[],s,1);
  const loaded=loadNotebook("visitor",s);
  assert.ok(original.ok&&loaded.ok);
  state=updateNotebookNote(loaded.state,original.noteId,{title:"Unsaved editor change"},2);
  const dispose=registerNotebookQuickWriter("visitor",change=>{state=change(state);return true;});
  try {
    const result=saveNotebookQuickNote("visitor",{...draft,id:"quick-draft-2"},[biology]);
    assert.ok(result.ok);
    assert.equal(state.notes[0].title,"Unsaved editor change");
    assert.equal(state.notes.length,2);
  } finally {dispose();}
  const refuse=registerNotebookQuickWriter("visitor",()=>false);
  try {assert.equal(saveNotebookQuickNote("visitor",draft,[biology]).ok,false);} finally {refuse();}
});

test("drafts stay separate, and clearing an earlier ID does not discard a replacement draft",()=>{
  const s=store();
  assert.equal(keepQuickNoteDraft("user_1",draft,s),true);
  assert.equal(loadQuickNoteDraft("visitor",s),undefined);
  assert.deepEqual(loadQuickNoteDraft("user_1",s),draft);
  clearQuickNoteDraft("user_1","another-tab",s);
  assert.deepEqual(loadQuickNoteDraft("user_1",s),draft);
  clearQuickNoteDraft("user_1",draft.id,s);
  assert.equal(loadQuickNoteDraft("user_1",s),undefined);
});
