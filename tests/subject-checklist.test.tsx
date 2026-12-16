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
  assert.match(html,/0 of 2 topics rated/);
  assert.match(html,/To work on/);
  assert.match(html,/aria-pressed="false" title="Getting there"/);
  assert.match(html,/<details class=/);
  assert.doesNotMatch(html,/<details open/);
  assert.match(html,/aria-label="Cell structure confidence"/);
  assert.doesNotMatch(html,/No topic outline/);
});

test("Edexcel chemistry checklist mounts common skills at AS and A-only material separately", async () => {
  const {buildBankOutline}=await import("../src/lib/questionBank");
  const {getCourseOverview}=await import("../src/lib/courseOverview");
  const {getBankSpecificationDetails}=await import("../src/lib/questionBankSpecDetails");
  const {checklistExtras}=await import("../src/lib/checklistOutlines");
  for (const level of ["as-level","a-level"] as const) {
    const keys=[level,"chemistry","edexcel"] as const;
    const outlines=buildBankOutline(getCourseOverview(...keys),...keys,await getBankSpecificationDetails(...keys));
    const rows=Object.values(checklistExtras(keys.join("/"),outlines)).flat();
    assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
    assert.equal(rows.length,level==="as-level"?12:34);
    assert.ok(rows.some(r=>r.title.includes("weighted mean")));
    assert.equal(rows.some(r=>r.title.includes("units of Kp")),level==="a-level");
  }
});
