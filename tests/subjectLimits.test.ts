import assert from "node:assert/strict";
import test from "node:test";
import { accountSubjectPaths, cleanRecentSubjectRemovals, subjectAddBlock, SUBJECT_CHANGE_COOLDOWN_MS, SUBJECT_LIMIT } from "../src/lib/subjectLimits";
import { parseStudy } from "../src/lib/studyWorkspace";
import { revisionDownloadAccess } from "../src/lib/membership";
import { subjectChangeStatus } from "../src/lib/onboarding";

const biology = "/gcse/biology/aqa";
const chemistry = "/gcse/chemistry/aqa";
const maths = "/gcse/mathematics/edexcel";
const now = Date.now();

test("15 distinct exact courses is the cap; editing saved courses stays available", () => {
  const paths = Array.from({length:SUBJECT_LIMIT-1},(_,i)=>`/gcse/course-${i}/aqa`);
  assert.equal(subjectAddBlock([...paths, paths[0]], [], biology, now), undefined);
  assert.deepEqual(subjectAddBlock([...paths, biology], [], chemistry, now), {reason:"limit"});
  assert.equal(subjectAddBlock([...paths, biology], [], biology, now), undefined);
  assert.deepEqual(subjectAddBlock([...paths, biology, chemistry], [], maths, now), {reason:"limit"});
});

test("removing a course pauses new names for exactly seven days, even with spare slots", () => {
  const removed = [{path:biology,at:now}, {path:maths,at:now-30_000}];
  assert.equal(subjectAddBlock([], removed, biology, now), undefined);
  assert.equal(subjectAddBlock([chemistry], removed, chemistry, now), undefined);
  assert.deepEqual(subjectAddBlock([], removed, chemistry, now+SUBJECT_CHANGE_COOLDOWN_MS-1),
    {reason:"cooldown",until:now+SUBJECT_CHANGE_COOLDOWN_MS});
  assert.equal(subjectAddBlock([], removed, chemistry, now+SUBJECT_CHANGE_COOLDOWN_MS), undefined);
  assert.equal(subjectChangeStatus(Date.now() - SUBJECT_CHANGE_COOLDOWN_MS).locked,false);
  assert.equal(subjectChangeStatus(Date.now() - SUBJECT_CHANGE_COOLDOWN_MS + 1_000).locked,true);
});

test("removals persist across reload; existing desks over the new cap are not discarded", () => {
  const paths = Array.from({length:SUBJECT_LIMIT+1},(_,i)=>({path:`/gcse/course-${i}/aqa`,name:`Course ${i}`}));
  const subjects = [...paths,paths[0]];
  const subjectRemovals = [{path:biology,at:now},{path:biology,at:now-1},{path:"/invalid",at:now},{path:chemistry,at:-1}];
  const stored = parseStudy(JSON.stringify({subjects,subjectRemovals}));
  assert.equal(stored.subjects.length,paths.length);
  assert.deepEqual(stored.subjectRemovals,[{path:biology,at:now}]);
  assert.deepEqual(cleanRecentSubjectRemovals(null),[]);
});

test("the account roster distinguishes course, qualification and board", () => {
  const roster = accountSubjectPaths([
    {level:"gcse",subject:"biology",board:"aqa"},
    {level:"gcse",subject:"biology",board:"aqa"},
    {level:"a-level",subject:"biology",board:"aqa"},
    {level:"gcse",subject:"biology",board:"../edexcel"},
    {level:"gcse",subject:"biology",board:"edexcel"},
  ]);
  assert.deepEqual(roster,[biology,"/a-level/biology/aqa","/gcse/biology/edexcel"]);
  assert.ok(!roster.includes("/gcse/biology/ocr"));
});


test("an original notes download requires paid Gold and the exact account subject", () => {
  const enrolled = [{level:"gcse", subject:"biology", board:"aqa"}];
  const gold = {tier:"master",onTrial:false,seasonPass:false} as const;
  assert.equal(revisionDownloadAccess(gold,enrolled,biology),"allowed");
  assert.equal(revisionDownloadAccess(gold,enrolled,"/gcse/biology/ocr"),"subject");
  assert.equal(revisionDownloadAccess(gold,[],biology),"subject");
  assert.equal(revisionDownloadAccess({...gold,onTrial:true},enrolled,biology),"plan");
  assert.equal(revisionDownloadAccess({...gold,tier:"novice"},enrolled,biology),"plan");
});
