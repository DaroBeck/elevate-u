import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { LearningChecklist } from "../src/components/subjects/LearningChecklist";

test("the checklist groups deep topics without opening every section by default", () => {
  const html=renderToStaticMarkup(<LearningChecklist coursePath="/gcse/biology/aqa" outlines={[
    {id:"higher",label:"Higher",groups:[{id:"spec",title:"Outline",topics:[{id:"1",title:"Cells",children:[{id:"1.1",title:"Cell structure"}]}]}]},
    {id:"foundation",label:"Foundation",groups:[{id:"spec",title:"Outline",topics:[{id:"1",title:"Cells"}]}]}
  ]}/>);
  assert.match(html,/Course option/);
  assert.match(html,/0 of 2 confident/);
  assert.match(html,/Needs practice only/);
  assert.match(html,/<details class=/);
  assert.doesNotMatch(html,/<details open/);
  assert.match(html,/aria-label="Cell structure confidence"/);
  assert.doesNotMatch(html,/No topic outline/);
});
