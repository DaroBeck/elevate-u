import assert from "node:assert/strict";
import test from "node:test";
import { addNotebookRecall, personalFlashcardTsv, rateNotebookRecall, sanitizeNotebookRecall } from "../src/lib/notebookRecall";
import { notebookDueReviewRefs } from "../src/lib/notebookReviewQueue";

test("exports only attested personal recall cards; notebook rating and sanitization preserve the flag",()=>{
  const a=addNotebookRecall([], "My question", "Step & check", 100, "a").card!;
  const b=addNotebookRecall([], "Imported title", "Restricted content", 100, "b").card!;
  const rated=rateNotebookRecall({...a,personal:true},"remembered",200);
  const safe=sanitizeNotebookRecall([rated,b]);
  assert.equal(personalFlashcardTsv(safe), "My question\tStep &amp; check\n");
  assert.equal(personalFlashcardTsv(safe,false), "My question\tStep & check");
  assert.equal(personalFlashcardTsv([b]), "");
  assert.deepEqual(notebookDueReviewRefs([{id:"note",archivedAt:null,recall:safe}],200).map(x=>x.cardId),["b"]);
});