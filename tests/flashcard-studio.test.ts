import assert from "node:assert/strict";
import test from "node:test";
import {buildCardDrafts,clozeDrafts,parseFlashcardDrafts,appendFlashcardDrafts} from "../src/lib/flashcardComposer";
import {flashcardDeckStats,matchesFlashcard} from "../src/lib/flashcardDeck";
import {initialFlashcardSchedule,scheduleFlashcardReview,upgradeFlashcardSchedule} from "../src/lib/flashcardScheduler";
import {addNotebookRecall,rateNotebookRecall,sanitizeNotebookRecall,personalFlashcardTsv,type NotebookRecallCard} from "../src/lib/notebookRecall";
import {notebookDueReviewRefs,resolveNotebookReviewCard,selectFlashcardBatch} from "../src/lib/notebookReviewQueue";
import {initialNotebookState,createNotebookNote,defaultGeneralNotebookSectionId,updateNotebookNote} from "../src/lib/notebook";
const now=Date.UTC(2026,11,24,10),day=86400000;
test("adaptive cards learn in short steps, Easy graduates, lapse reduces ease only once",()=>{
  const fresh=initialFlashcardSchedule();
  const again=scheduleFlashcardReview(fresh,"again",now);
  assert.equal(again.dueAt,now+60_000);assert.equal(again.schedule.ease,2.5);
  const first=scheduleFlashcardReview(again.schedule,"remembered",again.dueAt);
  assert.equal(first.schedule.phase,"learning");assert.equal(first.dueAt,again.dueAt+600_000);
  const next=scheduleFlashcardReview(first.schedule,"remembered",first.dueAt);
  assert.equal(next.schedule.phase,"review");assert.equal(next.dueAt,first.dueAt+day);
  const easy=scheduleFlashcardReview(fresh,"easy",now);
  assert.equal(easy.schedule.phase,"review");assert.equal(easy.dueAt,now+4*day);
  const failed=scheduleFlashcardReview(easy.schedule,"again",easy.dueAt,now,easy.dueAt);
  assert.equal(failed.schedule.phase,"relearning");assert.equal(failed.schedule.intervalDays,2);
  assert.equal(failed.schedule.lapses,1);assert.equal(failed.schedule.ease,2.3);
  const repeated=scheduleFlashcardReview(failed.schedule,"again",failed.dueAt);
  assert.equal(repeated.schedule.lapses,1);assert.equal(repeated.schedule.ease,2.3);
  const graduate=scheduleFlashcardReview(repeated.schedule,"remembered",repeated.dueAt);
  assert.equal(graduate.dueAt,repeated.dueAt+2*day);
  assert.equal(graduate.schedule.history.length,4);
});
test("review ordering and delayed recall influence next interval with bounded profiles",()=>{
  const review={...initialFlashcardSchedule(),phase:"review" as const,intervalDays:14};
  const stamp=now+14*day;
  const delays=(["hard","remembered","easy"] as const).map(r=>scheduleFlashcardReview(review,r,stamp,now,stamp).dueAt);
  assert.ok(delays[0]<delays[1]&&delays[1]<delays[2]);
  const late=scheduleFlashcardReview(review,"remembered",stamp+7*day,now,stamp);
  assert.ok(late.dueAt-(stamp+7*day)>delays[1]-stamp);
  assert.equal(scheduleFlashcardReview({...review,intervalDays:365},"easy",stamp).dueAt-stamp,365*day);
});
test("note syntax supports grouped cloze masks, hints, reverse, bidirectional and TSV while skipping malformed",()=>{
  assert.deepEqual(clozeDrafts("The {{c1::nucleus::organelle}} contains {{c2::DNA}}."),[
    {prompt:"The [organelle] contains DNA.",answer:"nucleus"},{prompt:"The nucleus contains […].",answer:"DNA"},
  ]);
  assert.deepEqual(clozeDrafts("{{c1::A}} and {{c1::B}}"),[{prompt:"[…] and […]",answer:"A · B"}]);
  assert.deepEqual(clozeDrafts("Broken {{c1::test"),[]);
  assert.equal(buildCardDrafts("bidirectional","a","A".repeat(401)).length,0);
  const {drafts,skipped}=parseFlashcardDrafts("Q >> A\nA << Q\nX <> Y\nT\tZ\nIncomplete\n{{c1::M}}");
  assert.equal(drafts.length,6);assert.equal(skipped,1);
  const imported=appendFlashcardDrafts([],drafts,{profile:"steady",tags:[" topic ","topic"],personal:false},now);
  assert.equal(imported.added,5);assert.equal(imported.skipped,1);assert.equal(personalFlashcardTsv(imported.cards),"");
  assert.deepEqual(imported.cards[0].tags,["topic"]);assert.equal(imported.cards[0].schedule?.phase,"new");
});
test("profile upgrade preserves legacy due date, sanitization retains flags and recorded history",()=>{
  const old=rateNotebookRecall(addNotebookRecall([],"Q","A",now,"old").card!,"remembered",now);
  const enhanced={...old,personal:true as const,suspended:true as const,marked:true as const,tags:["Topic"],schedule:upgradeFlashcardSchedule(old,"intensive")};
  assert.equal(enhanced.dueAt,old.dueAt);assert.equal(enhanced.schedule.history.length,0);
  const rated=rateNotebookRecall({...enhanced,suspended:undefined},"easy",old.dueAt);
  const restored=sanitizeNotebookRecall([rated])[0];
  assert.equal(restored.personal,true);assert.equal(restored.marked,true);assert.equal(restored.lastRating,"easy");assert.deepEqual(restored.schedule,rated.schedule);
  assert.equal(sanitizeNotebookRecall([{...rated,schedule:{...rated.schedule,ease:999}}])[0].schedule,undefined);
});
test("queue excludes suspended, prioritises existing reviews, caps new cards, allows nonmutating future practice",()=>{
  const mk=(id:string,over:Partial<NotebookRecallCard>):NotebookRecallCard=>({...addNotebookRecall([],id,id,now,id).card!,...over});
  const cards=[mk("new",{}),mk("review",{attempts:1,dueAt:now-5}),mk("susp",{suspended:true}),mk("future",{dueAt:now+day})];
  const state=initialNotebookState(),made=createNotebookNote(state,defaultGeneralNotebookSectionId,"Studio");
  assert.ok(made.id);
  const note=updateNotebookNote(made.state,made.id!,{recall:cards}).notes.find(n=>n.id===made.id)!;
  const refs=notebookDueReviewRefs([note],now);
  assert.deepEqual(selectFlashcardBatch([note],refs,12,0,"due").map(r=>r.cardId),["review"]);
  assert.deepEqual(selectFlashcardBatch([note],refs,12,5,"due").map(r=>r.cardId),["review","new"]);
  const future=notebookDueReviewRefs([note],now,undefined,undefined,true).find(r=>r.cardId==="future")!;
  assert.equal(resolveNotebookReviewCard(note,future,now),undefined);
  assert.equal(resolveNotebookReviewCard(note,future,now,true)?.id,"future");
  const stats=flashcardDeckStats(cards,now);assert.equal(stats.due,2);assert.equal(stats.total,4);assert.equal(stats.suspended,1);
  assert.equal(stats.workload[0].count,2);assert.equal(stats.workload[1].count,1);
  assert.equal(matchesFlashcard(cards[2],"suspended","","",now),true);assert.equal(matchesFlashcard(cards[2],"due","","",now),false);
});
