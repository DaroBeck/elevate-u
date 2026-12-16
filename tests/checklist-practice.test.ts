import assert from "node:assert/strict";
import test from "node:test";
import { checklistTopicCodes, findBankPracticeTopic, checklistPracticeHref } from "../src/lib/checklistPractice";
import { questionBankDefaultFormat, questionBankDefaultTier } from "../src/lib/studySubjectDefaults";

test("a checklist practice link resolves the precise topic and option even when IDs repeat",()=>{
  const topic={id:"cell",title:"Cells",displayNumber:"1",children:[{id:"wall",title:"Cell wall",displayNumber:"1.1"}]};
  const a={id:"linear",label:"Linear",groups:[{id:"2",title:"Cells",topics:[topic]}]};
  const b={id:"modular",label:"Modular",groups:[{id:"2",title:"Cells",topics:[topic]}]};
  const codes=checklistTopicCodes(topic);
  assert.equal(checklistPracticeHref("/igcse/biology/edexcel","modular","2","cell",codes,new Set(["2.1"])),undefined);
  const href=checklistPracticeHref("/igcse/biology/edexcel","modular","2","cell",codes,new Set(["1.1"]));
  const params=new URL(href!,"https://example.test").searchParams;
  assert.equal(findBankPracticeTopic([a,b],params)?.outline.id,"modular");
  assert.equal(findBankPracticeTopic([a,b],params)?.topic.id,"cell");
  assert.equal(questionBankDefaultFormat(params,["linear","modular"],"linear"),undefined);
  assert.equal(questionBankDefaultTier(params,["foundation","higher"],"foundation"),"all");
  params.set("group","not-exact");
  assert.equal(findBankPracticeTopic([a,b],params),undefined);
  assert.equal(findBankPracticeTopic([a,b],new URLSearchParams({topic:"1.1"}))?.topic.id,"wall");
});
