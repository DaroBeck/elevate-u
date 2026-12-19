import test from "node:test";
import assert from "node:assert/strict";
import { notebookCaptureHref, notebookHref, notebookSource } from "../src/lib/notebookContext";

test("keeps exact paper and topic references without transferring unrelated parameters",()=>{
  const topic=notebookSource("/gcse/biology/aqa/learning-checklist?topic=cell%20biology&session=June&email=private","Cell biology");
  assert.ok(topic);
  assert.equal(new URL(topic.href,"https://local.invalid").searchParams.get("topic"),"cell biology");
  assert.equal(new URL(topic.href,"https://local.invalid").searchParams.get("email"),null);
  const paper=notebookCaptureHref("/gcse/biology/aqa/past-papers?focusPaper=June%202025%2F1H&planRun=private","Biology Paper 1");
  const source=new URL(paper,"https://local.invalid").searchParams.get("source")??"";
  assert.equal(source,"/gcse/biology/aqa/past-papers?focusPaper=June+2025%2F1H");
  assert.equal(new URL(paper,"https://local.invalid").searchParams.get("label"),"Biology Paper 1");
});

test("capture is restricted to subject URLs and local note links reject malformed IDs",()=>{
  for (const value of ["//foreign.invalid/foo","https://foreign.invalid/igcse/biology/aqa","/hub?view=admin","/gcse/biology/aqa\\evil"]) {
    assert.equal(notebookSource(value,"unsafe"),undefined);
  }
  assert.equal(notebookHref("note-id"),"/hub?view=notebook&noteId=note-id");
  assert.equal(notebookHref("bad&view=admin"),"/hub?view=notebook");
});
