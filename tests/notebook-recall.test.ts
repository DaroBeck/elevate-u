import test from "node:test";
import assert from "node:assert/strict";
import { addNotebookRecall, notebookRecallTsv, orderNotebookRecall, parseRecallPairs, rateNotebookRecall, sanitizeNotebookRecall } from "../src/lib/notebookRecall";

test("study cards start due; remembered and forgotten answers schedule different intervals",()=>{
  const now=Date.UTC(2026,11,19,12);
  const {cards,card}=addNotebookRecall([],"What controls the cell?","The nucleus",now,"cell");
  assert.ok(card);
  assert.equal(orderNotebookRecall(cards,now).length,1);
  assert.equal(rateNotebookRecall(card,"again",now).dueAt,now+600_000);
  const first=rateNotebookRecall(card,"remembered",now);
  assert.equal(first.dueAt,now+86_400_000);
  assert.equal(rateNotebookRecall(first,"remembered",first.dueAt).dueAt,now+4*86_400_000);
  assert.equal(rateNotebookRecall(first,"hard",first.dueAt).step,0);
  assert.equal(orderNotebookRecall([first],now).length,0);
  assert.equal(orderNotebookRecall([first],now,true).length,1);
  assert.match(addNotebookRecall(cards,"What controls the cell?","The nucleus",now,"copy").error??"",/already exists/);
});

test("bounded import drops malformed cards, and a spreadsheet cannot execute a pasted formula",()=>{
  assert.equal(sanitizeNotebookRecall([{prompt:"bad",dueAt:1,answer:"bad"}]).length,0);
  const {pairs,skipped}=parseRecallPairs("Valid question :: Answer\n\nNo separator");
  assert.deepEqual(pairs,[{prompt:"Valid question",answer:"Answer"}]);
  assert.equal(skipped,1);
  const card=addNotebookRecall([],"=1+2","<script>\t",12,"safe").card!;
  assert.equal(notebookRecallTsv([card]),"'=1+2\t&lt;script&gt;\n");
});
