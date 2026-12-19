import assert from "node:assert/strict";
import {test} from "node:test";
import {notebookPageBatch,notebookPageWindow} from "../src/lib/notebookPageWindow";

test("large shelves render batches without hiding the active route or reordering rows",()=>{
  const rows=Array.from({length:500},(_,i)=>({id:"p"+i}));
  const initial=notebookPageWindow(rows,0,new Set(["p400"]));
  assert.equal(initial.shown.length,notebookPageBatch+1);
  assert.equal(initial.shown.at(-1),rows[400]);
  assert.equal(initial.remaining,449);
  const next=notebookPageWindow(rows,100,new Set(["p400"]));
  assert.equal(next.shown.length,101);
  assert.equal(next.shown[99],rows[99]);
  assert.equal(next.remaining,399);
  assert.deepEqual(notebookPageWindow(rows,500,new Set()).shown,rows);
});
test("an active row already shown is not duplicated; small lists and empty lists stay intact",()=>{
  const rows=[{id:"x"},{id:"y"}];
  assert.deepEqual(notebookPageWindow(rows,50,new Set(["x"])),{shown:rows,count:2,remaining:0});
  assert.deepEqual(notebookPageWindow([],0,new Set()),{shown:[],count:0,remaining:0});
});
