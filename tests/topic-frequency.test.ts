import assert from "node:assert/strict";
import test from "node:test";
import {buildTopicFrequency} from "../src/lib/topicFrequency";

test("counts unique entries and distinct real sittings with recognized tags, separating exact tiers",()=>{
  const outlines=[{id:"x",label:"Course",groups:[{id:"m",title:"Module",topics:[{id:"parent",title:"Topic",displayNumber:"1",children:[{id:"child",title:"Skill",displayNumber:"1.1"}]}]}]}];
  const base={year:2025,tier:"higher",codes:["1","1.1"]};
  const [scope]=buildTopicFrequency(outlines,[
    {...base,id:"q1",sitting:"June 2025"}, {...base,id:"q1",sitting:"june 2025"},
    {...base,id:"q2",sitting:"November 2025",tier:"foundation"},
    {...base,id:"q3",sitting:"October 2025",codes:["unknown"]},
    {...base,id:"q4",sitting:"Specimen June 2025"},
  ]);
  assert.deepEqual(scope.tiers[0].sittings,["November 2025","June 2025"]);
  assert.deepEqual(scope.tiers[0].topics[0].hits,[1,1]);
  assert.deepEqual(scope.tiers.find(t=>t.id==="higher")?.sittings,["June 2025"]);
  assert.deepEqual(buildTopicFrequency(outlines,[]),[]);
});
