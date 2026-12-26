import test from "node:test";
import assert from "node:assert/strict";
import {directPlanSlot} from "../src/lib/directPlanSlot";
import {parsePlanner} from "../src/lib/studyPlanner";
const course="/gcse/biology/aqa", date="2027-01-12", time="17:30";
const now=+new Date("2027-01-10T12:00");
test("exact private practice set survives the planner round trip",()=>{
  const resource={kind:"collection" as const,label:"Cells",href:course+"/question-bank?collection=a1234567-1234-1234-1234-123456789012"};
  const result=directPlanSlot(resource,course,"Cells","25",date,time,now);
  assert.ok(result.ok);
  const [entry]=parsePlanner(JSON.stringify([{...result.draft,id:"block"}]));
  assert.equal(entry.sourceHref,resource.href);assert.equal(entry.duration,25);assert.equal(entry.noReview,true);
});
test("mock source is exact, and invalid or conflicting course targets and past times rejected",()=>{
  const resource={kind:"paper" as const,label:"Mock",href:course+"/past-papers?focusPaper=June+2025+Paper+1H"};
  const valid=directPlanSlot(resource,course,"Mock","60",date,time,now);
  assert.ok(valid.ok); assert.equal(valid.draft.sourceHref,resource.href);
  assert.equal(directPlanSlot(resource,"/gcse/biology/ocr","Mock","60",date,time,now).ok,false);
  assert.equal(directPlanSlot({...resource,href:resource.href+"&other=1"},course,"Mock","60",date,time,now).ok,false);
  assert.equal(directPlanSlot(resource,course,"Mock","60","2027-01-09",time,now).ok,false);
  assert.equal(directPlanSlot(resource,course,"Mock","60",date,"23:30",now).ok,false);
});


test("timed and untimed exact collection mode is not lost by the direct scheduling form",()=>{
  for(const mode of ["practice","exam"]) {
    const href=course+"/question-bank?collection=a1234567-1234-1234-1234-123456789012&collectionMode="+mode;
    const result=directPlanSlot({kind:"collection",label:"Cells",href},course,"Cells","25",date,time,now);
    assert.ok(result.ok);
    const [entry]=parsePlanner(JSON.stringify([{...result.draft,id:"block"}]));
    assert.equal(entry.sourceHref,href);
  }
});
