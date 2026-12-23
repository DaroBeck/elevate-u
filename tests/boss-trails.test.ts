import {strict as assert} from "node:assert";
import {test} from "node:test";
import {buildSubjectTrails, completeTrailCheckpoint,parseTrailRecords,trailRecord,trailProgress} from "../src/lib/bossTrails";
import type {ArcadeQuestion} from "../src/lib/arcadeQuestions";
const course="/gcse/mathematics/aqa";
const now=Date.UTC(2026,11,23,13);
function q(id:string,difficulty:1|2|3,topic="Algebra",withMethod=false):ArcadeQuestion{
  return {id,topic,difficulty,prompt:"Question\nFind the value.",choices:["2","3","4"],correctIndex:1,explanation:"The answer is 3.",...(withMethod?{method:{prompt:"What method?",choices:["Add","Subtract"],correctIndex:0,explanation:"Use addition here."}}:{})};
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
