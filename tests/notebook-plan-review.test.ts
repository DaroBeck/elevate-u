import test from "node:test";
import assert from "node:assert/strict";
import { notebookReviewSlot, notebookReviewTask, notebookReviewTitle } from "../src/lib/notebookPlanReview";
import { parsePlanner } from "../src/lib/studyPlanner";
import { parseStudyInbox } from "../src/lib/studyInboxStorage";

const now=+new Date("2027-01-15T12:00:00");
const date="2027-01-16", id="note_a";
test("an Inbox review serializes only its neutral title, exact note link and requested duration",()=>{
  const result=notebookReviewTask(id,notebookReviewTitle,"20");
  assert.ok(result.ok);
  assert.deepEqual(result.task,{title:"Review notebook page",sourceHref:"/hub?view=notebook&noteId=note_a",duration:20});
  assert.equal(parseStudyInbox(JSON.stringify([{...result.task,id:"task1",createdAt:now,kind:"task"}]))[0]?.kind,"task");
  assert.equal(notebookReviewTask("bad&id=other","Title","25").ok,false);
  assert.equal(notebookReviewTask(id,"Title\nfoo","25").ok,false);
  assert.equal(notebookReviewTask(id,"Title","25.5").ok,false);
});
test("calendar review validates local future date, time and day boundary before any browser write",()=>{
  const result=notebookReviewSlot(id,"Revisit diagram","30",date,"17:00",now);
  assert.ok(result.ok);
  assert.equal(result.draft.noReview,true);
  assert.equal(parsePlanner(JSON.stringify([{...result.draft,id:"task1"}]))[0].sourceHref,"/hub?view=notebook&noteId=note_a");
  assert.equal(notebookReviewSlot(id,"Revisit diagram","30","2027-01-15","12:00",now).ok,false);
  assert.equal(notebookReviewSlot(id,"Revisit diagram","30","2027-02-30","17:00",now).ok,false);
  assert.equal(notebookReviewSlot(id,"Revisit diagram","30",date,"23:35",now).ok,false);
});
