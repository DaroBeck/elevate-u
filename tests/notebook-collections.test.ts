import assert from "node:assert/strict";
import test from "node:test";
import {initialNotebookState,type NotebookNote} from "../src/lib/notebook";
import {
  emptyCollectionFilter, filterNotebookCollection, loadNotebookCollections, mergeNotebookCollections,
  notebookCollectionKey, notebookCollectionRows, notebookCollectionSubjectPath, parseCollectionTags,
  readNotebookCollections, serializeNotebookCollections, updateNotebookCollections, type NotebookCollection,
} from "../src/lib/notebookCollections";
const now=1_800_000_000_000;
function note(id:string,title:string,text:string,patch:Partial<NotebookNote>={}):NotebookNote{
  return {id,title,content:{type:"doc",content:[{type:"paragraph",content:[{type:"text",text}]}]},links:[],favorite:false,archivedAt:null,tags:[],createdAt:1,updatedAt:now-100,sectionId:"general-notes",...patch};
}
const collection:NotebookCollection={id:"custom",title:"Biology review",pinned:true,filter:{...emptyCollectionFilter(),due:true,tagAll:["biology"],phrase:"cell surface"}};

test("combined filters use exact phrases, all tags, exact board routes and real due dates; trash is excluded",()=>{
  const resource={href:"/gcse/biology/aqa/revision-notes",title:"Cells"};
  const recall=[{id:"recall",prompt:"Try",answer:"Answer",createdAt:1,dueAt:now-100,step:0,attempts:1}];
  const target={resource,recall,tags:["Biology","exam"],favorite:true};
  const rows=notebookCollectionRows({...initialNotebookState(),notes:[
    note("good","Cells","Cell surface membranes",target),
    note("wrong","Wrong order","Surface of the cell",target),
    note("tag","One tag","Cell surface membranes",{...target,tags:["biology"]}),
    note("future","Next time","Cell surface membranes",{...target,recall:[{...recall[0],dueAt:now+1}]}),
    note("trash","Deleted","Cell surface membranes",{...target,archivedAt:1}),
    note("expired","Older","Cell surface membranes",{...target,updatedAt:now-8*86_400_000}),
    note("otherBoard","Different board","Cell surface membranes",{...target,resource:{...resource,href:"/gcse/biology/ocr/past-papers"}}),
  ]});
  assert.deepEqual(filterNotebookCollection(rows,{...collection.filter,tagAll:["biology","exam"],starred:true,resources:true,recentDays:7,subjectPath:"/gcse/biology/aqa",notebookId:"study-notebook"},now).map(row=>row.note.id),["good"]);
});
test("subject parsing accepts only exact local course routes and tags are normalized/deduped",()=>{
  assert.equal(notebookCollectionSubjectPath("/igcse/biology/edexcel/past-papers?paper=1"),"/igcse/biology/edexcel");
  assert.equal(notebookCollectionSubjectPath("//outside.example/gcse/biology/aqa"),"");
  assert.equal(notebookCollectionSubjectPath("/gcse/biology/aqa%2Fbad"),"");
  assert.deepEqual(parseCollectionTags(" #Biology, biology ,  Exam  Prompts "),["biology","exam prompts"]);
});
test("portable collection files validate completely and carry filters but no note content",()=>{
  const json=serializeNotebookCollections([collection])!;
  assert.deepEqual(readNotebookCollections(json),[collection]);
  assert.equal(readNotebookCollections("{}"),null);
  const changed=JSON.parse(json);changed.collections[0].content="note secret";
  assert.equal(JSON.stringify(readNotebookCollections(JSON.stringify(changed))).includes("note secret"),false);
  changed.collections[0].filter.subjectPath="https://untrusted.example";
  assert.equal(readNotebookCollections(JSON.stringify(changed)),null);
});
test("separate guest/account data and corrupt record protection",()=>{
  const local=new Map<string,string>();
  const store={getItem:(key:string)=>local.get(key)??null,setItem:(key:string,value:string)=>{local.set(key,value);}};
  assert.ok(updateNotebookCollections("user_1",()=>[collection],store).ok);
  assert.deepEqual(loadNotebookCollections("user_2",store),{ok:true,collections:[]});
  assert.deepEqual(loadNotebookCollections(undefined,store),{ok:true,collections:[]});
  local.set(notebookCollectionKey("user_1"),"{old corrupt}");
  assert.equal(updateNotebookCollections("user_1",()=>[],store).ok,false);
  assert.equal(local.get(notebookCollectionKey("user_1")),"{old corrupt}");
});
test("imports skip duplicate names and use new IDs rather than replacing existing views",()=>{
  const merged=mergeNotebookCollections([collection],[{...collection,title:"biOlogy review"},{...collection,title:"Physics"}]);
  assert.equal(merged.added,1);
  assert.equal(merged.skipped,1);
  assert.equal(merged.collections[0],collection);
  assert.notEqual(merged.collections[1].id,collection.id);
});
