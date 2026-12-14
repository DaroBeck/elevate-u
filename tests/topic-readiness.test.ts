import assert from "node:assert/strict";
import { test } from "node:test";
import data from "../src/lib/examRunway2027.json";
import { emptyRunway, finalWeek, mergeRunway, parseRunway, type BoardExam } from "../src/lib/examRunway";
import { confidenceKey, nextTopic, topicsForPaper, type Ratings } from "../src/lib/topicReadiness";

const bio = "/gcse/biology/aqa";
const maths = "/gcse/mathematics/edexcel";
const matches = mergeRunway(emptyRunway,data.exams as BoardExam[],[bio,maths]);
const forCourse = (path:string) => matches.filter(r=>r.exam.subjectPath===path);

test("Biology splits the paper content and shares only core skills",()=>{
  const [one,two]=forCourse(bio);
  const ids=(r:typeof one)=>topicsForPaper(r.official)?.groups.map(t=>t[0]);
  assert.deepEqual(ids(one),["cell-biology","organisation","infection","bioenergetics","biology-key-ideas"]);
  assert.deepEqual(ids(two),["homeostasis","inheritance","ecology","biology-key-ideas"]);
  assert.equal(topicsForPaper({...one.official!,subjectPath:"/igcse/biology/aqa"}),undefined);
  assert.equal(topicsForPaper({...one.official!,codes:["8461/1F","8461/2F"]}),undefined);
});

test("Edexcel Maths shares ratings across three papers without claiming a topic split",()=>{
  const papers=forCourse(maths);
  assert.equal(papers.length,3);
  assert.match(topicsForPaper(papers[0].official)!.scope,/non-calculator/);
  assert.match(topicsForPaper(papers[1].official)!.scope,/a calculator paper/);
  const ratings:Ratings={[confidenceKey(maths,"probability")]:"needs-practice"};
  for(const pap of papers)assert.equal(nextTopic(pap.official,ratings)?.[1],"Probability");
});

test("Explicit needs-practice and not-started ratings guide planning; confidence isn't inferred",()=>{
  const [one,two]=forCourse(bio);
  const ratings:Ratings={[confidenceKey(bio,"infection")]:"needs-practice",[confidenceKey(bio,"bioenergetics")]:"not-started"};
  assert.equal(nextTopic(one.official,ratings)?.[0],"infection");
  assert.equal(nextTopic(two.official,ratings)?.[0],"homeostasis");
  assert.equal(finalWeek(one.exam,"2027-05-01","17:00",nextTopic(one.official,ratings)?.[1])[0].title,"Review Infection and response · Biology · Paper 1");
  const confident = Object.fromEntries(topicsForPaper(one.official)!.groups.map(([id])=>[confidenceKey(bio,id),"confident" as const]));
  assert.equal(nextTopic(one.official,confident),undefined);
});

test("Persisted ratings are scoped, validated and backwards compatible",()=>{
  const valid=confidenceKey(bio,"ecology");
  assert.deepEqual(parseRunway('{"auto":false}').confidence,{});
  assert.deepEqual(parseRunway(JSON.stringify({confidence:{[valid]:"confident","/gcse/biology/aqa:infection":"invented","/other/course/board:topic":"confident","__proto__":"confident"}})).confidence,{[valid]:"confident"});
});
