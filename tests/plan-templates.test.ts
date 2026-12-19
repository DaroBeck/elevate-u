import assert from "node:assert/strict";
import test from "node:test";
import {makePlanTemplate,maxPlanTemplates,parsePlanTemplates} from "../src/lib/planTemplates";

const subject="/gcse/biology/aqa";
const base={title:"Biology",time:"16:30",duration:45,subjectKey:subject,color:"rose",sourceHref:subject+"/flashcards",resourceKind:"cards",noReview:true};
test("template keeps just reusable values, including exact resource, not scheduling or history",()=>{
  const tpl=makePlanTemplate("repeat-one","  After   school  ",{...base,date:"2027-02-01",status:"done",completedOn:"2027-02-01",movedFrom:"2027-01-30",reviewStage:2,reviewHandled:true,planKey:"existing"});
  assert.deepEqual(tpl,{id:"repeat-one",name:"After school",block:base});
});
test("template rejects bad names and times and removes unsafe or unrelated resource links",()=>{
  assert.equal(makePlanTemplate("good","bad\nname",base),undefined);
  assert.equal(makePlanTemplate("good","Late",{...base,time:"23:30"}),undefined);
  assert.equal(makePlanTemplate("good","Bad time",{...base,time:"25:00"}),undefined);
  for(const sourceHref of ["https://example.com/file","/gcse/physics/aqa/flashcards"]){
    const template=makePlanTemplate("good","A",{...base,sourceHref});
    assert.equal(template?.block.sourceHref,undefined);
    assert.equal(template?.block.resourceKind,undefined);
  }
});
test("restored templates deduplicate exact identities and names and retain the limit",()=>{
  const rows=Array.from({length:30},(_,i)=>makePlanTemplate("t"+i,"Template "+i,base));
  rows.splice(1,0,makePlanTemplate("dup","template 0",base));
  assert.equal(parsePlanTemplates(JSON.stringify(rows)).length,maxPlanTemplates);
  assert.equal(parsePlanTemplates(JSON.stringify(rows)).some(x=>x.id==="dup"),false);
  assert.deepEqual(parsePlanTemplates("{"),[]);
});
