import assert from "node:assert/strict";
import test from "node:test";
import { blurtSeconds, blurtTopics, reviewBlurt } from "../src/lib/blurtMode";

test("Blurt only exposes the public first notes subtopic, plain text, with course fallback",()=>{
  const topics=blurtTopics({topics:[{id:"one",title:"Cells",subtopics:[
    {id:"free",title:"Nucleus",html:"<p>The nucleus contains genetic material.</p><script>Forbidden hidden statement here.</script>"},
    {id:"paid",title:"Paid",html:"<p>Private premium content has five words.</p>"},
  ]}]},["Cell walls","Cell walls"]);
  assert.equal(topics.length,2);
  assert.deepEqual(topics[0].points,["The nucleus contains genetic material."]);
  assert.deepEqual(topics[1].points,[]);
  assert.equal(blurtTopics({topics:[]},["Cells"])[0].title,"Cells");
});

test("review separates missing and mentioned points without claiming correctness",()=>{
  const checks=reviewBlurt("The nucleus contains genetic material.",["The nucleus contains genetic material.","Mitochondria release energy during aerobic respiration."]);
  assert.deepEqual(checks.map(c=>c.status),["mentioned","revisit"]);
  assert.ok(checks[1].uncovered.includes("respiration"));
  assert.equal(blurtSeconds(10100,10000),1);
  assert.equal(blurtSeconds(10100,10300),0);
});

test("the notes-backed pilot is an exact course match",()=>{
  assert.equal(blurtTopics({topics:[]},[], "/gcse/biology/aqa")[0]?.points.length,6);
  assert.deepEqual(blurtTopics({topics:[]},[], "/gcse/biology/ocr-a"),[]);
});

test("the three Cell Biology pilots take precedence over timed-only duplicates", () => {
  const topics=blurtTopics({topics:[]},["Cell structure","Other topic"],"/gcse/biology/aqa");
  assert.equal(topics.filter(topic=>topic.points.length).length,3);
  assert.equal(topics.filter(topic=>topic.title==="Cell structure").length,1);
  assert.ok(topics.some(topic=>topic.title==="Other topic"&&!topic.points.length));
});
