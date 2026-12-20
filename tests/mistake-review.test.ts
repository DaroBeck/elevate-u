import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanMistakeReview, gradeRetry, masteredReview } from "../src/lib/mistakeReview";
import { DAY, mistakeIsDue, parseStudy, type Mistake } from "../src/lib/studyWorkspace";
import { reviewQueue } from "../src/lib/hubReviewQueue";
import { buildSavedRevision } from "../src/lib/savedRevision";

const now = Date.UTC(2026,11,18,14);
const previous = { awarded: 0, max: 2, method: "self", at: now-DAY } as const;
const full = { awarded: 2, max: 2, method: "self" } as const;
const original: Mistake = {
  id: "old-note", title: "Cell structure", subject:"AQA GCSE Biology", question:"1.6", notes:"Remember the definition.",
  href:"/gcse/biology/aqa/question-bank?item=gcse-biology-aqa-2025-june-2025-8461-1f-01-6", dueAt:now, createdAt: now-DAY,
};

test("graded retries preserve the first mark and retire only after two separate full-mark days", () => {
  const first = gradeRetry(undefined,previous,full,now)!;
  assert.equal(first.dueAt,now+3*DAY);
  assert.equal(first.history.original?.awarded,0);
  assert.equal(first.mastered,false);
  assert.equal(gradeRetry(first.history,full,full,now+1000),undefined);
  const second=gradeRetry(first.history,full,full,now+3*DAY)!;
  assert.equal(second.mastered,true);
  assert.equal(gradeRetry(second.history,full,full,now+7*DAY),undefined);
  assert.deepEqual(second.history.attempts.map(m=>m.awarded),[2,2]);
});

test("a partial mark resets the full-mark streak and schedules tomorrow", () => {
  const first=gradeRetry(undefined,previous,full,now)!;
  const partial=gradeRetry(first.history,full,{...full,awarded:1},now+3*DAY)!;
  assert.equal(partial.dueAt,now+4*DAY);
  const retry=gradeRetry(partial.history,full,full,now+4*DAY)!;
  assert.equal(retry.mastered,false);
  assert.equal(gradeRetry(retry.history,full,full,now+7*DAY)?.mastered,true);
});

test("mastered retry still displays notes and bookmark but no longer appears in the due queue", () => {
  const first=gradeRetry(undefined,previous,full,now)!;
  const future={...original,dueAt:first.dueAt,guidedReview:first.history};
  assert.equal(mistakeIsDue(future,now),false);
  const second=gradeRetry(first.history,full,full,now+3*DAY)!;
  const stored=parseStudy(JSON.stringify({mistakes:[{...original,dueAt:second.dueAt,guidedReview:second.history}]})).mistakes;
  assert.equal(mistakeIsDue(stored[0],now+100*DAY),false);
  assert.equal(reviewQueue([],stored,{today:"2027-05-03",now:now+100*DAY}).length,0);
  const rows=buildSavedRevision(["gcse-biology-aqa-2025-june-2025-8461-1f-01-6"],{},stored,now+100*DAY);
  assert.equal(rows[0].state,"mastered");
  assert.ok(rows[0].bookmark);
  assert.deepEqual(rows[0].notes,["Remember the definition."]);
  assert.equal(mistakeIsDue(original,now),true);
});

test("malformed persisted history and impossible marks cannot cause retirement", () => {
  assert.equal(cleanMistakeReview({attempts:[{awarded:5,max:2,at:now}]}),undefined);
  assert.equal(gradeRetry(undefined,previous,{...full,awarded:3},now),undefined);
  assert.equal(masteredReview(cleanMistakeReview({attempts:[{...full,at:now},{...full,at:now+1000}]})),false);
});

test("a later retry does not become the original mark when none was recorded", () => {
  const first = gradeRetry(undefined,undefined,{...full,awarded:1},now)!;
  const second = gradeRetry(first.history,{...full,awarded:1},full,now+DAY)!;
  assert.equal(second.history.original,undefined);
  assert.equal(cleanMistakeReview({attempts:[{awarded:"2",max:2,at:now}]}),undefined);
});
