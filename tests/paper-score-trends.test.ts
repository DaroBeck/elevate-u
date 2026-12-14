import assert from "node:assert/strict";
import { test } from "node:test";
import type { SavedPaperScore } from "../src/lib/paperChecklist";
import { nextVerifiedBoundary, paperScoreGroups, paperScorePercent } from "../src/lib/paperScoreTrends";

const base:SavedPaperScore={key:"2025|June 2025|Paper 1|Paper 1 · Foundation|8461/1F|Foundation|",label:"June 2025 · Paper 1 Foundation",value:"62",max:100};
const archive="gcse/biology/aqa";

test("report only the next published, exact raw-mark boundary",()=>{
  const row=nextVerifiedBoundary(archive,base);
  assert.equal(row?.grade,"4");
  assert.equal(row?.gap,1);
  assert.equal(row?.kind,"notional");
  assert.match(row!.source,/^https:\/\/www\.aqa\.org\.uk/);
  assert.equal(nextVerifiedBoundary(archive,{...base,value:"63"})?.gap,9);
  assert.equal(nextVerifiedBoundary(archive,{...base,value:"100"})?.grade,undefined);
  assert.equal(nextVerifiedBoundary(archive,{...base,value:"0"})?.gap,11);
});

test("wrong paper, time, tier, archive or score scale cannot yield a boundary",()=>{
  for(const key of [base.key.replace("June","November"),base.key.replace("1F","2F"),base.key.replaceAll("Foundation","Higher"),base.key+"modified",base.key+"|other"])assert.equal(nextVerifiedBoundary(archive,{...base,key}),undefined);
  assert.equal(nextVerifiedBoundary("igcse/biology/aqa",base),undefined);
  assert.equal(nextVerifiedBoundary(archive,{...base,max:200}),undefined);
  assert.equal(nextVerifiedBoundary(archive,{...base,max:undefined}),undefined);
  assert.equal(nextVerifiedBoundary(archive,{...base,value:"101"}),undefined);
});

test("single-paper qualification boundaries are distinct from notional paper boundaries",()=>{
  const row=nextVerifiedBoundary("level-3/additional-maths/ocr",{...base,key:"2025|June 2025|Paper 1|Additional Mathematics|6993/01||",value:"65"});
  assert.equal(row?.kind,"qualification");
  assert.equal(row?.grade,"A");
  assert.equal(row?.gap,2);
});

test("split trends into tier groups and leave unknown max scores without percentages",()=>{
  const higher={...base,key:base.key.replaceAll("Foundation","Higher").replace("1F","1H")};
  const modified={...base,key:base.key+"modified"};
  assert.deepEqual(paperScoreGroups([higher,modified,base]).map(([tier])=>tier),["Foundation","Foundation · other editions","Higher"]);
  assert.equal(paperScorePercent({...base,max:undefined}),undefined);
  assert.equal(paperScorePercent({...base,value:"0"}),0);
  assert.equal(paperScorePercent({...base,value:"101"}),undefined);
});
