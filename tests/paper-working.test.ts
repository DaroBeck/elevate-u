import test from "node:test";
import assert from "node:assert/strict";
import {freshPaperAttemptKey,paperWorkingKey,readPaperWorking,workingFits} from "../src/lib/paperWorking";
import type {PaperWorking} from "../src/lib/paperWorking";

test("working sheets preserve labels and actual vectors without sharing account or attempt keys",()=>{
  const rows:PaperWorking[]=[{id:"question-1",label:"Question 1(a)",marks:[{id:"1",kind:"ink",width:5,opacity:1,color:"#000000",points:[{x:15,y:25,p:0.4}]}]}];
  assert.deepEqual(readPaperWorking(JSON.stringify(rows)),rows);
  assert.notEqual(paperWorkingKey("user-a","paper"),paperWorkingKey("user-b","paper"));
  assert.notEqual(paperWorkingKey("user-a","paper"),paperWorkingKey("user-a","plan"));
  assert.notEqual(paperWorkingKey("user-a","paper"),paperWorkingKey("user-a",freshPaperAttemptKey("user-a","paper")));
});
test("refuse an over-cap draft without taking only some strokes or sheets",()=>{
  const row:PaperWorking={id:"a",label:"Working",marks:[{id:"1",kind:"ink",width:5,opacity:1,color:"#000000",points:Array.from({length:1000},()=>({x:5,y:5,p:.5}))}]};
  assert.equal(workingFits(Array.from({length:20},()=>row)),true);
  assert.equal(workingFits(Array.from({length:21},()=>row)),false);
  assert.deepEqual(readPaperWorking(JSON.stringify(Array.from({length:25},()=>row))),[]);
});

test("an optional original PDF page survives restore separately from pen marks",()=>{
  const mark={id:"1",kind:"ink",width:5,opacity:1,color:"#000000",points:[{x:15,y:25,p:0.4}]} as const;
  const row={id:"q4",label:"Question 4",marks:[mark],page:17};
  assert.deepEqual(readPaperWorking(JSON.stringify([row])),[row]);
  for(const invalid of [0,-1,2.5,2001,"https://example.net","1e2"]){
    const [restored]=readPaperWorking(JSON.stringify([{...row,page:invalid}]));
    assert.equal(restored.page,undefined);
    assert.deepEqual(restored.marks,[mark]);
  }
});
