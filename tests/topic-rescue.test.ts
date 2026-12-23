import assert from "node:assert/strict";
import test from "node:test";
import {actOnRescueRound,beginRescueRound,emptyRescue,parseRescueProfile,rescueChoiceOrder,rescueCourse,rescueQuestions,rescueRecommendations,rescueStats,rescueStorageKey,rescueSummary,rescueHabitatStats,missionRescueQuestions,type RescueProfile} from "../src/lib/topicRescue";
import {arcadePilotCourses,getArcadeQuestions,type ArcadeQuestion} from "../src/lib/arcadeQuestions";
const path="/gcse/biology/aqa", path2="/gcse/mathematics/edexcel";
const q:ArcadeQuestion={id:"cell-1",topic:"Cell biology",difficulty:1,prompt:"Which is correct?",choices:["A","B","C","D"],correctIndex:1,explanation:"B is correct."};
const q2:ArcadeQuestion={...q,id:"photosynthesis-1",topic:"Photosynthesis",difficulty:2};
const q3:ArcadeQuestion={...q,id:"transport-1",topic:"Osmosis and transport",difficulty:3};
const qs=[q,q2,q3];
const begin=(profile:RescueProfile,id="round-one",topic="All topics",length=3)=>beginRescueRound(profile,path,qs,{topic,length,difficulty:"mixed",roundId:id,now:1000});
const expected=(profile:RescueProfile)=>{const round=rescueCourse(profile,path).round!;return {roundId:round.id,index:round.index,questionId:round.steps[round.index].questionId,attempts:round.steps[round.index].attempts,state:round.steps[round.index].state};};
function answer(profile:RescueProfile,choice:number){const exp=expected(profile);return actOnRescueRound(profile,path,exp,{kind:"answer",question:qs.find(x=>x.id===exp.questionId)!,choice,now:2000});}

test("wrong answers save evidence, do not restore or remove garden repairs, and can be retried",()=>{
  const started=begin(emptyRescue);const stale=expected(started);const wrong=answer(started,0);
  assert.equal(rescueStats(wrong).solved,0);assert.equal(rescueStats(wrong).review,1);assert.equal(rescueSummary(rescueCourse(wrong,path).round!).restored,0);
  const duplicate=answer(wrong,0);assert.equal(duplicate,wrong);
  const retry=actOnRescueRound(wrong,path,expected(wrong),{kind:"retry"});assert.equal(actOnRescueRound(retry,path,stale,{kind:"answer",question:qs.find(x=>x.id===stale.questionId)!,choice:0,now:2000}),retry);const corrected=answer(retry,1);
  assert.equal(rescueStats(corrected).solved,1);assert.equal(rescueStats(corrected).review,0);assert.equal(rescueSummary(rescueCourse(corrected,path).round!).corrected,1);
  const second=actOnRescueRound(corrected,path,expected(corrected),{kind:"continue",now:3000});
  const miss=answer(second,0);assert.equal(rescueSummary(rescueCourse(miss,path).round!).restored,1);
});
test("first-try, correction and skipped results are distinct and early finish preserves completed answers",()=>{
  let profile=begin(emptyRescue);profile=answer(profile,1);profile=actOnRescueRound(profile,path,expected(profile),{kind:"continue",now:3000});
  profile=answer(profile,0);profile=actOnRescueRound(profile,path,expected(profile),{kind:"retry"});profile=answer(profile,1);
  const result=actOnRescueRound(profile,path,expected(profile),{kind:"end",now:4000});
  assert.deepEqual(rescueSummary(rescueCourse(result,path).round!),{restored:2,firstTry:1,corrected:1,skipped:1,total:3});
  assert.equal(rescueStats(result).rounds,1);assert.equal(rescueStats(result).solved,2);
  assert.deepEqual(parseRescueProfile(JSON.stringify(result)),result);assert.equal(parseRescueProfile(JSON.stringify(result)).lastCourse,path);
});
test("rescues persist through reload with stable choices, exact course scope, and no double credit for a replay",()=>{
  let p=begin(emptyRescue,"r-one",q.topic,1);const startRound=rescueCourse(p,path).round!;
  const order=rescueChoiceOrder(q,startRound.id);assert.deepEqual([...order].sort(),[0,1,2,3]);
  p=answer(p,1);p=parseRescueProfile(JSON.stringify(p));assert.deepEqual(rescueChoiceOrder(q,rescueCourse(p,path).round!.id),order);
  const c=actOnRescueRound(p,path2,expected(p),{kind:"continue",now:4000});assert.equal(c,p);
  p=actOnRescueRound(p,path,expected(p),{kind:"continue",now:4000});p=begin(p,"r-two",q.topic,1);p=answer(p,1);p=actOnRescueRound(p,path,expected(p),{kind:"continue",now:4000});
  assert.equal(rescueStats(p).solved,1);assert.equal(rescueStats(p).rounds,2);assert.notEqual(rescueStorageKey("visitor"),rescueStorageKey("user_abc"));
});
test("no fake weakness: only explicit Exam Runway matches or currently missed arcade questions",()=>{
  assert.deepEqual(rescueRecommendations(path,qs,rescueCourse(emptyRescue,path),{}),[]);
  const saved=rescueRecommendations(path,qs,rescueCourse(emptyRescue,path),{[path+":cell-biology"]:"needs-practice",[path+":bioenergetics"]:"confident"});
  assert.deepEqual(saved.map(x=>x.topic),["Cell biology","Osmosis and transport"]);assert.ok(saved.every(x=>x.source==="confidence"));
  let p=begin(emptyRescue,"r-one",q2.topic,1);p=answer(p,0);
  const rec=rescueRecommendations(path,qs,rescueCourse(p,path),{});assert.equal(rec[0].topic,q2.topic);assert.equal(rec[0].source,"arcade");
  assert.equal(rescueRecommendations(path2,qs,rescueCourse(emptyRescue,path2),{[path+":cell-biology"]:"needs-practice"}).length,0);
});
test("filters never widen or repeat a question, and currently missed questions are prioritized",()=>{
  assert.equal(rescueQuestions([...qs,q],"All topics","mixed").length,3);assert.deepEqual(rescueQuestions(qs,q.topic,3),[]);
  let p=begin(emptyRescue,"r-first",q2.topic,1);p=answer(p,0);p=actOnRescueRound(p,path,expected(p),{kind:"end",now:3000});
  p=begin(p,"r-next");assert.equal(rescueCourse(p,path).round!.steps[0].questionId,q2.id);
  assert.equal(begin(p,"another-active"),p);
});
test("malformed saved records are ignored and pilot catalog contains valid ready-to-play questions",()=>{
  assert.deepEqual(parseRescueProfile("nope"),emptyRescue);
  assert.deepEqual(parseRescueProfile(JSON.stringify({courses:{"https://evil.invalid":{rounds:2}}})),emptyRescue);
  for(const course of arcadePilotCourses){const questions=getArcadeQuestions(course.path); assert.ok(questions.length>=3,course.path);assert.equal(rescueQuestions(questions,"All topics","mixed").length,questions.length,course.path);}
});


test("supported answers count as restored but stay in a separate corrections mission until independently recalled",()=>{
  const opts={topic:q.topic,length:1,difficulty:"mixed" as const,roundId:"woodland-hint",now:1000,habitat:"woodland" as const,mission:"discovery" as const};
  let p=beginRescueRound(emptyRescue,path,qs,opts);
  p=actOnRescueRound(p,path,expected(p),{kind:"hint"});
  assert.equal(rescueCourse(p,path).round?.steps[0].usedHint,true);
  assert.equal(actOnRescueRound(p,path,expected(p),{kind:"hint"}),p);
  p=parseRescueProfile(JSON.stringify(p));
  p=answer(p,1);assert.equal(rescueStats(p).followUp,1);assert.equal(rescueStats(p).review,0);
  assert.equal(rescueSummary(rescueCourse(p,path).round!).firstTry,0);
  assert.equal(rescueSummary(rescueCourse(p,path).round!).corrected,1);
  assert.deepEqual(missionRescueQuestions(qs,rescueCourse(p,path),"All topics","mixed","corrections").map(q=>q.id),[q.id]);
  assert.deepEqual(missionRescueQuestions(qs,rescueCourse(p,path),"All topics","mixed","discovery").map(q=>q.id),[q2.id,q3.id]);
  assert.match(rescueRecommendations(path,qs,rescueCourse(p,path),{})[0].reason,/support/);
  p=actOnRescueRound(p,path,expected(p),{kind:"continue",now:3000});
  p=beginRescueRound(p,path,qs,{...opts,roundId:"review-round",now:4000,mission:"corrections"});
  p=answer(p,1);assert.equal(rescueStats(p).followUp,0);assert.equal(rescueStats(p).solved,1);
  p=actOnRescueRound(p,path,expected(p),{kind:"continue",now:5000});
  assert.deepEqual(rescueHabitatStats(p,"woodland"),{restored:1,completed:2});
  assert.deepEqual(rescueHabitatStats(p,"meadow"),{restored:0,completed:0});
  assert.deepEqual(parseRescueProfile(JSON.stringify(p)),p);
});

test("habitats accumulate unique credited questions and a full rescue only when every question is restored",()=>{
  const opts={topic:"All topics",length:3,difficulty:"mixed" as const,roundId:"moon-round",now:1000,habitat:"twilight" as const};
  let p=beginRescueRound(emptyRescue,path,qs,opts);
  p=answer(p,1);p=actOnRescueRound(p,path,expected(p),{kind:"end",now:5000});
  assert.deepEqual(rescueHabitatStats(p,"twilight"),{restored:1,completed:0});
  assert.equal(beginRescueRound(p,path,qs,{...opts,mission:"corrections"}),p);
  const prior=rescueCourse(p,path).round!.steps[0].questionId;
  p=beginRescueRound(p,path,qs,{...opts,roundId:"moon-discovery",mission:"discovery"});
  assert.equal(rescueCourse(p,path).round!.steps.some(s=>s.questionId===prior),false);
  assert.equal(rescueCourse(p,path).round!.steps.length,2);
  for(let i=0;i<2;i++){p=answer(p,1);p=actOnRescueRound(p,path,expected(p),{kind:"continue",now:5000});}
  assert.deepEqual(rescueHabitatStats(p,"twilight"),{restored:3,completed:1});
  assert.deepEqual(parseRescueProfile(JSON.stringify(p)),p);
});

test("legacy rescues remain readable and invalid habitat records cannot fabricate restored questions",()=>{
  const legacy={courses:{[path]:{questions:{[q.id]:{attempts:1,misses:0,lastOutcome:"correct",lastAt:2000,firstSolvedAt:2000}},rounds:1,habitats:{woodland:{questionIds:[q.id,q.id,"fake"],completed:1},bad:{questionIds:[q.id],completed:10}}}},lastCourse:path};
  const parsed=parseRescueProfile(JSON.stringify(legacy));
  assert.deepEqual(rescueHabitatStats(parsed,"woodland"),{restored:1,completed:1});
  assert.equal(rescueStats(parsed).solved,1);
  const old={...legacy,courses:{[path]:{questions:legacy.courses[path].questions,rounds:1}}};
  assert.deepEqual(parseRescueProfile(JSON.stringify(old)),old);
});
