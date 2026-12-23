import {strict as assert} from "node:assert";
import {test} from "node:test";
import {buildSubjectTrails, completeTrailCheckpoint,parseTrailRecords,trailRecord,trailProgress,recordTrailSupport,recordTrailReview,trailMastery,trickyTrailCheckpoints,emptyTrailEvidence,trailCheckpointEvidence} from "../src/lib/bossTrails";
import type {ArcadeQuestion} from "../src/lib/arcadeQuestions";
const course="/gcse/mathematics/aqa";
const now=Date.UTC(2026,11,23,13);
function q(id:string,difficulty:1|2|3,topic="Algebra",withMethod=false):ArcadeQuestion{
  return {id,topic,difficulty,prompt:`Question ${id}\nFind the value.`,choices:["2","3","4"],correctIndex:1,explanation:"The answer is 3.",...(withMethod?{method:{prompt:"What method?",choices:["Add","Subtract"],correctIndex:0,explanation:"Use addition here."}}:{})};
}
const full=[q("a",1),q("b",2),q("c",3,"Algebra",true),q("d",3)];
test("orders difficulty and selects an authored method for the final boss",()=>{
  const [trail]=buildSubjectTrails(course,[q("d",3),q("b",2),q("c",3,"Algebra",true),q("a",1)]);
  assert.equal(trail.full,true);
  assert.deepEqual(trail.checkpoints.map(checkpoint=>checkpoint.question.difficulty),[1,2,3,3]);
  assert.equal(trail.checkpoints.at(-1)?.question.id,"c");
  assert.equal(trail.checkpoints.at(-1)?.boss,true);
});
test("missing levels are practice only; invalid duplicate IDs aren't used",()=>{
  const [trail]=buildSubjectTrails(course,[q("duplicate",1),q("duplicate",2),q("hard",3)]);
  assert.equal(trail.full,false);
  assert.equal(trail.checkpoints.length,1);
  assert.equal(trail.checkpoints[0].question.id,"hard");
  assert.equal(trail.checkpoints[0].boss,false);
  assert.equal(buildSubjectTrails(course,[q("a",1),q("b",2,"Another topic"),q("c",3)]).every(trail=>!trail.full),true);
  assert.deepEqual(buildSubjectTrails("https://example.org",full),[]);
});
test("requires sequential checkpoints, correct answer and authored method before final challenge completion",()=>{
  const [trail]=buildSubjectTrails(course,full);
  assert.equal(completeTrailCheckpoint([],trail,{questionId:"c",answerIndex:1,methodIndex:0,retried:false,now}),undefined);
  assert.equal(completeTrailCheckpoint([],trail,{questionId:"a",answerIndex:0,retried:false,now}),undefined);
  let records=completeTrailCheckpoint([],trail,{questionId:"a",answerIndex:1,retried:false,now})!;
  records=completeTrailCheckpoint(records,trail,{questionId:"b",answerIndex:1,retried:true,now})!;
  records=completeTrailCheckpoint(records,trail,{questionId:"d",answerIndex:1,retried:false,now})!;
  assert.equal(trailProgress(trail,trailRecord(records,trail)).solved,3);
  assert.equal(completeTrailCheckpoint(records,trail,{questionId:"c",answerIndex:1,retried:false,now}),undefined);
  assert.equal(completeTrailCheckpoint(records,trail,{questionId:"c",answerIndex:1,methodIndex:1,retried:true,now}),undefined);
  assert.equal(completeTrailCheckpoint(records,trail,{questionId:"c",answerIndex:2,methodIndex:0,retried:true,now}),undefined);
  records=completeTrailCheckpoint(records,trail,{questionId:"c",answerIndex:1,methodIndex:0,retried:true,now})!;
  const complete=trailProgress(trail,trailRecord(records,trail));
  assert.equal(complete.complete,true);assert.equal(complete.solved,4);assert.equal(complete.firstTry,2);
  assert.equal(completeTrailCheckpoint(records,trail,{questionId:"c",answerIndex:1,methodIndex:0,retried:false,now}),undefined);
});
test("persisted checkpoint records are exact to course and topic, malformed records ignored",()=>{
  const [trail]=buildSubjectTrails(course,full);
  const records=completeTrailCheckpoint([],trail,{questionId:"a",answerIndex:1,retried:false,now})!;
  const restored=parseTrailRecords(JSON.stringify(records));
  assert.deepEqual(restored,records);
  const [other]=buildSubjectTrails("/gcse/mathematics/edexcel",full);
  assert.equal(trailProgress(other,trailRecord(restored,other)).solved,0);
  assert.deepEqual(parseTrailRecords(JSON.stringify([{coursePath:"https://malicious.org",topic:"Algebra",solved:["a"],updatedAt:now}])),[]);
});
test("new authored checkpoint preserves prior solved IDs and remains incomplete until solved",()=>{
  const [started]=buildSubjectTrails(course,[q("a",1),q("b",2),q("c",3,"Algebra",true)]);
  let records=completeTrailCheckpoint([],started,{questionId:"a",answerIndex:1,retried:false,now})!;
  records=completeTrailCheckpoint(records,started,{questionId:"b",answerIndex:1,retried:false,now})!;
  records=completeTrailCheckpoint(records,started,{questionId:"c",answerIndex:1,methodIndex:0,retried:false,now})!;
  const [expanded]=buildSubjectTrails(course,full);
  const progress=trailProgress(expanded,trailRecord(records,expanded));
  assert.equal(progress.solved,3);assert.equal(progress.complete,false);
  assert.equal(expanded.checkpoints[progress.nextIndex].question.id,"d");
});

test("duplicate problem text cannot manufacture independent difficulty checkpoints",()=>{
  const [trail]=buildSubjectTrails(course,[q("a",1),{...q("b",2),prompt:"Question A Find   the value."},q("c",3)]);
  assert.equal(trail.full,false);
  assert.deepEqual(trail.checkpoints.map(c=>c.question.id),["a","c"]);
});
test("wrong answers and clues are preserved on reload and cannot turn into independent first pass",()=>{
  const [trail]=buildSubjectTrails(course,full);
  assert.equal(recordTrailSupport([],trail,"c","method-help",now),undefined);
  assert.equal(recordTrailSupport([],trail,"a","method-help",now),undefined);
  let records=recordTrailSupport([],trail,"a","answer-help",now)!;
  records=recordTrailSupport(records,trail,"a","answer-miss",now+1)!;
  records=parseTrailRecords(JSON.stringify(records));
  assert.deepEqual(trailCheckpointEvidence(trailRecord(records,trail),"a"),{methodMisses:0,answerMisses:1,methodHelp:false,answerHelp:true});
  records=completeTrailCheckpoint(records,trail,{questionId:"a",answerIndex:1,retried:false,now:now+2})!;
  assert.equal(trailProgress(trail,trailRecord(records,trail)).firstTry,0);
  assert.deepEqual(trickyTrailCheckpoints(trail,trailRecord(records,trail)).map(c=>c.question.id),["a"]);
  assert.equal(recordTrailSupport(records,trail,"a","answer-help",now+3),undefined);
});
test("replay can repair current independence without changing first pass or creating a fake achievement",()=>{
  const [trail]=buildSubjectTrails(course,full);
  let records=completeTrailCheckpoint([],trail,{questionId:"a",answerIndex:1,retried:true,now})!;
  assert.equal(recordTrailReview(records,trail,{questionId:"b",answerIndex:1,evidence:emptyTrailEvidence,now:now+1}),undefined);
  assert.equal(recordTrailReview(records,trail,{questionId:"a",answerIndex:0,evidence:emptyTrailEvidence,now:now+1}),undefined);
  assert.equal(recordTrailReview(records,trail,{questionId:"a",answerIndex:1,evidence:{...emptyTrailEvidence,methodHelp:true},now:now+1}),undefined);
  records=recordTrailReview(records,trail,{questionId:"a",answerIndex:1,evidence:emptyTrailEvidence,now:now+1})!;
  let record=trailRecord(records,trail)!;
  assert.deepEqual(record.firstTry,[]);
  assert.deepEqual(trailMastery(trail,record),{independent:1,tricky:0,reviewed:1,reviewRounds:1});
  assert.equal(trailProgress(trail,record).solved,1);
  assert.equal(recordTrailReview(records,trail,{questionId:"a",answerIndex:1,evidence:emptyTrailEvidence,now:now+1}),undefined);
  records=recordTrailReview(records,trail,{questionId:"a",answerIndex:1,evidence:{...emptyTrailEvidence,answerHelp:true},now:now+2})!;
  records=parseTrailRecords(JSON.stringify(records));record=trailRecord(records,trail)!;
  assert.deepEqual(trailMastery(trail,record),{independent:0,tricky:1,reviewed:1,reviewRounds:2});
  assert.deepEqual(record.firstTry,[]);
});
test("malformed evidence and unsolved reviews are rejected after load",()=>{
 const [trail]=buildSubjectTrails(course,full);
 const records=completeTrailCheckpoint([],trail,{questionId:"a",answerIndex:1,retried:false,now})!;
 const bad={...records[0],evidence:{a:{...emptyTrailEvidence,answerMisses:1}},reviews:{b:{rounds:1,lastAt:now,lastIndependent:true,lastEvidence:emptyTrailEvidence},a:{rounds:1,lastAt:now,lastIndependent:true,lastEvidence:{...emptyTrailEvidence,answerHelp:true}}}};
 const [parsed]=parseTrailRecords(JSON.stringify([bad]));
 assert.deepEqual(parsed.firstTry,[]);assert.equal(parsed.reviews,undefined);
});
test("reviewing a method checkpoint still requires both the authored method and final answer",()=>{
 const [trail]=buildSubjectTrails(course,[q("a",1),q("b",2),q("c",3,"Algebra",true)]);
 let records=completeTrailCheckpoint([],trail,{questionId:"a",answerIndex:1,retried:false,now})!;
 records=completeTrailCheckpoint(records,trail,{questionId:"b",answerIndex:1,retried:false,now:now+1})!;
 records=recordTrailSupport(records,trail,"c","method-miss",now+2)!;
 records=completeTrailCheckpoint(records,trail,{questionId:"c",answerIndex:1,methodIndex:0,retried:false,now:now+3})!;
 assert.deepEqual(trickyTrailCheckpoints(trail,trailRecord(records,trail)).map(c=>c.question.id),["c"]);
 assert.equal(recordTrailReview(records,trail,{questionId:"c",answerIndex:1,methodIndex:1,evidence:emptyTrailEvidence,now:now+4}),undefined);
 assert.equal(recordTrailReview(records,trail,{questionId:"c",answerIndex:0,methodIndex:0,evidence:emptyTrailEvidence,now:now+4}),undefined);
 records=recordTrailReview(records,trail,{questionId:"c",answerIndex:1,methodIndex:0,evidence:emptyTrailEvidence,now:now+4})!;
 assert.equal(trailMastery(trail,trailRecord(records,trail)).independent,3);
 assert.equal(trailProgress(trail,trailRecord(records,trail)).firstTry,2);
});
