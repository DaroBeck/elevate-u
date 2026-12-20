import assert from "node:assert/strict";
import test from "node:test";
import type { NotebookNote } from "../src/lib/notebook";
import { rateNotebookRecall, type NotebookRecallCard } from "../src/lib/notebookRecall";
import { notebookDueReviewRefs, notebookReviewBatch, notebookReviewKey, notebookReviewSessionLimit, resolveNotebookReviewCard } from "../src/lib/notebookReviewQueue";
const now=Date.now();
const card=(id:string,dueAt:number,createdAt=1):NotebookRecallCard=>({id,dueAt,createdAt,prompt:"A prompt",answer:"Secret answer",step:0,attempts:0});
const note=(id:string,recall:NotebookRecallCard[],archivedAt:number|null=null):NotebookNote=>({id,title:id,sectionId:"general",createdAt:1,updatedAt:1,archivedAt,content:{type:"doc"},links:[],tags:[],favorite:false,recall});
test("all-notebook queue excludes trash/future items, preserves chronology and keeps card IDs local to notes",()=>{
  const state=[note("b",[card("common",now-1)]),note("a",[card("common",now-200),card("future",now+1)]),note("trash",[card("old",1)],1)];
  const refs=notebookDueReviewRefs(state,now);
  assert.deepEqual(refs.map(notebookReviewKey),["a:common","b:common"]);
  assert.equal(JSON.stringify(refs).includes("answer"),false);
  assert.deepEqual(notebookDueReviewRefs(state,now,new Set(["b"])).map(notebookReviewKey),["b:common"]);
  assert.deepEqual(notebookDueReviewRefs(state,now,undefined,new Set(["a:common"])).map(notebookReviewKey),["b:common"]);
});
test("short batches cap the oldest due cards and never mutate original data",()=>{
  const cards=Array.from({length:24},(_,i)=>card("id-"+i,now-24+i));
  const n=note("one",cards);
  const refs=notebookDueReviewRefs([n],now);
  assert.equal(refs.length,24);
  assert.equal(notebookReviewBatch(refs).length,notebookReviewSessionLimit);
  assert.equal(notebookReviewBatch(refs).at(-1)?.cardId,"id-11");
  assert.equal(cards.length,24);
});
test("an archived, missing or externally re-rated card cannot be rated from an old queue slot",()=>{
  const c=card("one",now-2);const n=note("page",[c]);
  const ref=notebookDueReviewRefs([n],now)[0];
  assert.equal(resolveNotebookReviewCard(n,ref,now),c);
  assert.equal(resolveNotebookReviewCard(note("page",[rateNotebookRecall(c,"hard",now)]),ref,now),undefined);
  assert.equal(resolveNotebookReviewCard(note("page",[c],1),ref,now),undefined);
  assert.equal(resolveNotebookReviewCard(note("page",[]),ref,now),undefined);
});
