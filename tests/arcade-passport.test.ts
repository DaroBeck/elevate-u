import test from "node:test";
import assert from "node:assert/strict";
import {arcadePassport,recentArcadeActivity} from "../src/lib/arcadePassport";
import {emptyArcadeStats} from "../src/lib/recallArcadeStats";
import {emptyRescue,type RescueProfile} from "../src/lib/topicRescue";
test("new passport has no fabricated activity or unlocked stamps",()=>{
  const result=arcadePassport(emptyArcadeStats,emptyRescue,[]);
  assert.equal(result.earned,0);
  assert.equal(result.stamps.length,9);
  assert.equal(recentArcadeActivity(emptyArcadeStats,emptyRescue,[]).length,0);
});
test("personal stamps count distinct real course results, not hours",()=>{
  const rescue:RescueProfile={courses:{"/gcse/biology/aqa":{rounds:1,questions:{a:{attempts:3,misses:2,lastOutcome:"correct",lastAt:3,firstSolvedAt:3},b:{attempts:1,misses:0,lastOutcome:"correct",lastAt:4,firstSolvedAt:4},c:{attempts:1,misses:0,lastOutcome:"correct",lastAt:5,firstSolvedAt:5}}}}};
  const result=arcadePassport({...emptyArcadeStats,rounds:1,answered:3,correct:2},rescue,[{coursePath:"/gcse/biology/aqa",topic:"Cells",solved:["a","a"],firstTry:["a"],updatedAt:5}]);
  assert.equal(result.earned,2);
  assert.equal(result.stamps.find(s=>s.id==="rescue-recover")?.current,1);
  assert.equal(result.stamps.find(s=>s.id==="trail-start")?.current,1);
});
