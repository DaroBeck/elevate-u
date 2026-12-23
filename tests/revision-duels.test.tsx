import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { duelView, duelRow, duelReview, duelStatus, duelTopicSummary, reviewMatches, eligibleDuelQuestions, validDuelAnswers, selectDuelQuestions, parseDuelInvite, type DuelPlayer, type DuelSnapshot } from "../src/lib/revisionDuels";
import { localDuelTransport } from "../src/lib/revisionDuelDemo";
import type { ArcadeQuestion } from "../src/lib/arcadeQuestions";
import { RevisionDuels } from "../src/components/arcade/RevisionDuels";

const course="/gcse/biology/aqa";
const questions:ArcadeQuestion[]=Array.from({length:9},(_,i)=>({
  id:"bio-"+i,topic:"Cell structure",difficulty:([1,2,3] as const)[i%3],prompt:"Prompt "+i,choices:["A","B","C","D"],correctIndex:i%4,
  explanation:"Reason "+i,method:{prompt:"Method "+i,choices:["yes","no"],correctIndex:0,explanation:"Private key"}
}));
const snapshot:DuelSnapshot={id:"00000000-0000-4000-8000-000000000001",coursePath:course,mode:"duel",difficulty:"mixed",questions:questions.slice(0,3),
  expiresAt:"2027-01-01T00:00:00.000Z",groupBound:false};

test("same exact immutable question set, difficulty constraints, duplicate-safe selections and invite parsing",()=>{
  const mixed=selectDuelQuestions([...questions,questions[0]],"mixed",()=>.4);
  assert.equal(mixed.length,5);
  assert.equal(new Set(mixed.map(q=>q.id)).size,5);
  assert.equal(selectDuelQuestions(questions,"warmup",()=>.9).length,3);
  assert.ok(selectDuelQuestions(questions,"warmup",()=>.9).every(q=>q.difficulty===1));
  assert.ok(selectDuelQuestions(questions,"stretch",()=>.9).every(q=>q.difficulty>=2));
  assert.equal(selectDuelQuestions(questions.slice(0,2),"mixed").length,0);
  assert.equal(questions[0].id,"bio-0");
  const code="1234567890abcdef12345678";
  assert.equal(parseDuelInvite(" "+code.toUpperCase()+" "),code);
  assert.equal(parseDuelInvite("https://elevate-u-one.vercel.app/hub?view=arcade#duel="+code),code);
  assert.equal(parseDuelInvite("javascript:alert(1)#duel="+code),undefined);
  assert.equal(parseDuelInvite("not an invite"),undefined);
});

test("server serialization seals correct answers and opponent score/choices until both submit",()=>{
  const first:DuelPlayer={seat:1,submitted:true,answers:[0,1,1]};
  const secondWaiting:DuelPlayer={seat:2,submitted:false,answers:null};
  const before=duelView(snapshot,[first,secondWaiting],1)!;
  assert.equal(before.review,undefined);
  assert.equal(before.submitted,true);
  assert.equal(before.partnerSubmitted,false);
  assert.equal(duelStatus(before),"Waiting for partner");
  const waiting=duelView(snapshot,[first,secondWaiting],2)!;
  assert.deepEqual(waiting.questions,before.questions);
  assert.equal(waiting.review,undefined);
  assert.equal(waiting.partnerSubmitted,true);
  const output=JSON.stringify(waiting);
  for(const field of ["correctIndex","explanation","method","answers","partnerCorrect","score","userId"])assert.ok(!output.includes('"'+field+'"'));
  const second:DuelPlayer={seat:2,submitted:true,answers:[0,3,2]};
  const result=duelView(snapshot,[first,second],1)!;
  assert.equal(result.review?.mine,2);
  assert.equal(result.review?.partner,2);
  assert.equal(result.review?.teamCovered,3);
  assert.equal(result.review?.teamBoth,1);
  assert.equal(result.review?.questions[1].partnerCorrect,false);
  assert.equal(duelReview(snapshot,first,second)?.questions[2].correctIndex,2);
  assert.equal(duelRow(snapshot,[first],2),undefined);
  assert.ok(!JSON.stringify(result.review).includes("partnerChoice"));
  assert.ok(!JSON.stringify(result.review).includes("Method "));
  assert.equal(duelStatus(result),"Complete");
});

test("only a complete bounded integer answer list can be marked",()=>{
  assert.equal(validDuelAnswers(snapshot.questions,[0,1,2]),true);
  for(const value of [null,[],Array(3),[0,1],[0,1,2,3],[0,-1,2],[0,8,2],[0,.2,2],[0,"1",2],{score:999}])assert.equal(validDuelAnswers(snapshot.questions,value),false);
  assert.equal(duelReview(snapshot,{seat:1,submitted:true,answers:[0,1,8]},{seat:2,submitted:true,answers:[0,1,2]}),undefined);
});

test("exact topic and length selection never widens the scope or repeats excluded questions",()=>{
  const extra=questions.map((question,i)=>({...question,id:"other-"+i,topic:"Cell division"}));
  const pool=[...questions,...extra,questions[0]];
  assert.equal(eligibleDuelQuestions(pool,"mixed",{topic:"Cell structure"}).length,9);
  assert.equal(selectDuelQuestions(pool,"mixed",()=>.3,{topic:"Cell structure",length:8}).length,8);
  assert.deepEqual(selectDuelQuestions(pool,"warmup",()=>.3,{topic:"Cell structure",length:5}),[]);
  assert.deepEqual(selectDuelQuestions(pool,"mixed",()=>.3,{topic:"Not a real topic",length:3}),[]);
  const fresh=selectDuelQuestions(pool,"mixed",()=>.3,{topic:"Cell division",length:3,excludeIds:extra.slice(0,6).map(q=>q.id)});
  assert.deepEqual(new Set(fresh.map(q=>q.id)),new Set(extra.slice(6).map(q=>q.id)));
  assert.ok(fresh.every(q=>q.topic==="Cell division"));
});

test("cooperative topic totals and review filters correctly distinguish both, one and neither",()=>{
  const mixed={...snapshot,questions:snapshot.questions.map((q,i)=>({...q,topic:i===2?"Tissues":"Cells"}))};
  const first:DuelPlayer={seat:1,submitted:true,answers:[0,1,0]};
  const second:DuelPlayer={seat:2,submitted:true,answers:[0,0,0]};
  const review=duelReview(mixed,first,second)!;
  assert.deepEqual(duelTopicSummary(review),[
    {topic:"Tissues",total:1,bothCorrect:0,oneCorrect:0,bothMissed:1},
    {topic:"Cells",total:2,bothCorrect:1,oneCorrect:1,bothMissed:0},
  ]);
  assert.equal(review.questions.filter(q=>reviewMatches(q,"either")).length,2);
  assert.equal(review.questions.filter(q=>reviewMatches(q,"bothMissed")).length,1);
  assert.equal(review.questions.filter(q=>reviewMatches(q,"bothCorrect")).length,1);
});

test("explicit browser pass-and-play supports cooperative and duel results without inventing remote players",async()=>{
  const storage=new Map<string,string>();
  Object.defineProperty(globalThis,"window",{value:{localStorage:{getItem:(key:string)=>storage.get(key)??null,setItem:(key:string,value:string)=>storage.set(key,value)}},configurable:true});
  const fetchBefore=globalThis.fetch;globalThis.fetch=async()=>{throw new Error("Local pass-and-play must not make network calls");};
  const playerOne=localDuelTransport("owner-one",path=>path===course?questions:[]);
  const otherAccount=localDuelTransport("owner-two",path=>path===course?questions:[]);
  const req=async(request=playerOne,query="",body?:Record<string,unknown>)=>{
    const response=await request(query,body?{method:"POST",body:JSON.stringify(body)}:undefined);
    return {status:response.status,data:await response.json()};
  };
  try {
    assert.equal((await req(playerOne,"",{action:"create",coursePath:"/gcse/biology/other",mode:"duel",difficulty:"mixed"})).status,400);
    const created=await req(playerOne,"",{action:"create",coursePath:course,mode:"cooperative",difficulty:"mixed"});
    assert.equal(created.status,201);
    const match=created.data.match;
    assert.equal(match.partnerJoined,false);
    assert.equal(match.review,undefined);
    assert.equal(created.data.code,undefined);
    assert.equal((await req(otherAccount,"?match="+match.id)).status,404);
    assert.equal((await req(playerOne,"",{action:"join",code:"1234567890abcdef12345678"})).status,403);
    assert.equal((await req(playerOne,"",{action:"switch-seat",match:match.id})).status,409);
    const selected=match.questions.map((q:{id:string})=>questions.find(x=>x.id===q.id)!.correctIndex);
    assert.equal((await req(playerOne,"",{action:"submit",match:match.id,answers:[1]})).status,400);
    const locked=await req(playerOne,"",{action:"submit",match:match.id,answers:selected,score:100000});
    assert.equal(locked.data.match.review,undefined);
    assert.equal((await req(playerOne,"",{action:"submit",match:match.id,answers:selected})).status,409);
    const handover=await req(playerOne,"",{action:"switch-seat",match:match.id});
    assert.equal(handover.data.match.seat,2);
    assert.deepEqual(handover.data.match.questions,match.questions);
    assert.equal(handover.data.match.review,undefined);
    assert.equal((await req(playerOne,"",{action:"switch-seat",match:match.id})).status,409);
    const second=selected.map((a:number,i:number)=>i===0?(a+1)%4:a);
    const done=await req(playerOne,"",{action:"submit",match:match.id,answers:second});
    assert.equal(done.data.match.review.teamCovered,selected.length);
    assert.equal(done.data.match.review.teamBoth,selected.length-1);
    assert.equal(done.data.match.review.mine,selected.length-1);
    assert.equal(done.data.match.review.partner,selected.length);
    const reviewOne=await req(playerOne,"",{action:"switch-seat",match:match.id});
    assert.equal(reviewOne.data.match.seat,1);
    assert.equal(reviewOne.data.match.review.mine,selected.length);
    assert.equal((await req(playerOne,"",{action:"leave",match:match.id})).data.closed,true);
    assert.equal((await req(playerOne,"?match="+match.id)).status,404);
  }finally{globalThis.fetch=fetchBefore;}
});

test("unconfigured remote landing clearly offers only local play",()=>{
  const html=renderToStaticMarkup(<RevisionDuels owner="visitor" subjects={[]} courses={[]} demo={false} available={false}/>);
  assert.match(html,/same course|same original questions/);
  assert.match(html,/Remote matches need separately configured sign-in and match storage/);
  assert.match(html,/Play on this device/);
  assert.match(html,/No fictional opponent/);
  assert.doesNotMatch(html,/Open private matches/);
});

test("same-device rematches require two submissions and preserve the exact old and new sets",async()=>{
  const storage=new Map<string,string>();
  Object.defineProperty(globalThis,"window",{value:{localStorage:{getItem:(key:string)=>storage.get(key)??null,setItem:(key:string,value:string)=>storage.set(key,value)}},configurable:true});
  const transport=localDuelTransport("rematch-owner",path=>path===course?questions:[]);
  const stranger=localDuelTransport("stranger",path=>path===course?questions:[]);
  const post=async(body:Record<string,unknown>,request=transport)=>{const response=await request("",{method:"POST",body:JSON.stringify(body)});return {status:response.status,data:await response.json()};};
  assert.equal((await post({action:"create",coursePath:course,mode:"cooperative",difficulty:"mixed",topic:"Wrong topic",length:3})).status,400);
  assert.equal((await post({action:"create",coursePath:course,mode:"cooperative",difficulty:"mixed",topic:"Cell structure",length:9})).status,400);
  const initial=await post({action:"create",coursePath:course,mode:"cooperative",difficulty:"mixed",topic:"Cell structure",length:3});
  const match=initial.data.match;
  assert.equal(match.questions.length,3);
  assert.equal(match.topic,"Cell structure");
  assert.equal((await post({action:"rematch",match:match.id,kind:"retry"})).status,409);
  assert.equal((await post({action:"rematch",match:match.id,kind:"fresh"},stranger)).status,404);
  const answers=match.questions.map((q:{id:string})=>questions.find(x=>x.id===q.id)!.correctIndex);
  await post({action:"submit",match:match.id,answers});
  await post({action:"switch-seat",match:match.id});
  await post({action:"submit",match:match.id,answers:answers.map((a:number,i:number)=>i===0?(a+1)%4:a)});
  const retry=await post({action:"rematch",match:match.id,kind:"retry"});
  assert.equal(retry.status,201);
  assert.equal(retry.data.match.roundKind,"retry");
  assert.deepEqual(retry.data.match.questions,[match.questions[0]]);
  assert.equal(retry.data.match.review,undefined);
  assert.equal(retry.data.match.seat,1);
  // Even a one-question retry survives storage round-tripping.
  assert.equal((await transport("?match="+retry.data.match.id)).status,200);
  const replay=await post({action:"rematch",match:match.id,kind:"replay"});
  assert.deepEqual(replay.data.match.questions,match.questions);
  const fresh=await post({action:"rematch",match:match.id,kind:"fresh"});
  assert.equal(fresh.status,201);
  assert.equal(fresh.data.match.questions.length,match.questions.length);
  assert.ok(fresh.data.match.questions.every((q:{id:string})=>!match.questions.some((old:{id:string})=>old.id===q.id)));
  const old=await (await transport("?match="+match.id)).json();
  assert.equal(old.match.review.teamBoth,2);
  assert.equal(old.match.review.total,3);
});
