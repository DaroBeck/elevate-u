import {test} from "node:test";
import assert from "node:assert/strict";
import {readinessConfidence,readinessRecentQuestions,readinessTimedPapers,recordReadinessTimedStart,recordReadinessTimedFinish,hasReadinessTimedCompletion,selectReadinessOutline} from "../src/lib/examReadiness";
test("confidence counts only actual outline's rated and unrated rows",()=>{
  const outline={id:"linear",label:"Linear",rows:["a","b","c"]};
  assert.deepEqual(readinessConfidence(outline,{a:"confident",b:"practice",elsewhere:"confident"}),{total:3,confident:1,learning:0,practice:1,unrated:1});
  assert.equal(selectReadinessOutline([outline,{id:"modular",label:"Modular",rows:["x"]}])?.id,undefined);
  assert.equal(selectReadinessOutline([outline,{id:"modular",label:"Modular",rows:["x"]}],{format:"modular"})?.id,"modular");
});
test("recent scores use exact question id, tier, current marks and last 30 days",()=>{
  const now=40*864e5, questions=[{id:"h",marks:4,tier:"higher"},{id:"f",marks:2,tier:"foundation"},{id:"old",marks:4,tier:"higher"}];
  assert.deepEqual(readinessRecentQuestions(questions,{h:{awarded:2,max:4,at:now-100,method:"self"},f:{awarded:2,max:2,at:now-100,method:"checked"},old:{awarded:3,max:4,at:100,method:"self"}},now,{tier:"Higher"}),{available:2,marked:1,awarded:2,max:4});
});
test("timed papers require actual finished attempt, exact tier and account proof",()=>{
  const papers=[{key:"a",tier:"Higher"},{key:"b",tier:"Higher"},{key:"f",tier:"Foundation"}];
  const read=(key:string)=>({mode:key==="b"?"untimed":"timed",startedAt:100,totalSeconds:60,finishedAt:200});
  assert.deepEqual(readinessTimedPapers(papers,read,{},300,{tier:"Higher"},true),{available:2,completed:0});
  assert.deepEqual(readinessTimedPapers(papers,read,{a:{automaticAt:200}},300,{tier:"Higher"},true),{available:2,completed:1});
  const data=new Map<string,string>();const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
  recordReadinessTimedStart(store,"alice","course","a",100);
  recordReadinessTimedFinish(store,"bob","course","a",100,200);
  assert.equal(hasReadinessTimedCompletion(store,"bob","course","a",300),false);
  recordReadinessTimedFinish(store,"alice","course","a",100,200);
  assert.equal(hasReadinessTimedCompletion(store,"alice","course","a",300),true);
  recordReadinessTimedStart(store,"alice","course","a",400);
  assert.equal(hasReadinessTimedCompletion(store,"alice","course","a",500),true);
});
