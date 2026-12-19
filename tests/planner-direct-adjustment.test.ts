import assert from "node:assert/strict";
import test from "node:test";
import {adjustPlannerSlot,samePlannerSlot} from "../src/lib/plannerDirectAdjustment";

const source={date:"2026-12-19",time:"10:00",duration:45};
test("moves between days without changing duration, and snaps vertical movement to five minutes",()=>{
  assert.deepEqual(adjustPlannerSlot(source,"move",27,"2026-12-20"),{date:"2026-12-20",time:"10:25",duration:45});
  assert.deepEqual(adjustPlannerSlot(source,"move",0,"2026-12-18"),{...source,date:"2026-12-18"});
  assert.ok(samePlannerSlot(source,adjustPlannerSlot(source,"move",2)));
});
test("move and resize respect calendar day boundaries and minimum and maximum lengths",()=>{
  assert.equal(adjustPlannerSlot(source,"move",+1020).time,"23:15");
  assert.equal(adjustPlannerSlot(source,"move",-1020).time,"00:00");
  assert.equal(adjustPlannerSlot(source,"resize",+1020).duration,480);
  assert.equal(adjustPlannerSlot(source,"resize",-1020).duration,5);
  assert.equal(adjustPlannerSlot({...source,time:"23:45",duration:10},"resize",45).duration,15);
});
test("resize never changes the date or start; invalid movement does not change the block",()=>{
  assert.deepEqual(adjustPlannerSlot(source,"resize",13,"2026-12-20"),{...source,duration:60});
  assert.equal(adjustPlannerSlot(source,"move",Number.NaN),source);
  assert.equal(adjustPlannerSlot(source,"move",24,"not-a-date"),source);
});
