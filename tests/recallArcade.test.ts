import test from "node:test";
import assert from "node:assert/strict";
import { initialNotebookState, createNotebookNote, updateNotebookNote } from "../src/lib/notebook";
import { addNotebookRecall, type NotebookRecallCard } from "../src/lib/notebookRecall";
import { arcadeAnswerMatches, arcadeAvailability, arcadeCards, arcadeReplayKeys, buildArcadeRound, filterArcadeCards, prioritizeArcadeCards, scheduleArcadeMiss } from "../src/lib/recallArcade";
import { arcadeRecordRound, arcadeStatsKey, emptyArcadeStats, parseArcadeStats } from "../src/lib/recallArcadeStats";

const now=Date.UTC(2026,11,23,12);
const random=()=>.33;
function notebook(pairs:([string,string]|[string,string,false])[]){
  const created=createNotebookNote(initialNotebookState(),"general-notes","Original writing",undefined,now);
  let recall:NotebookRecallCard[]=[];
  for(const [prompt,answer,personal] of pairs){
    const fresh=addNotebookRecall(recall,prompt,answer,now,`id${recall.length}`);
    if(fresh.card)recall=fresh.cards.map(c=>c.id===fresh.card?.id&&personal!==false?{...c,personal:true}:c);
  }
  return updateNotebookNote(created.state,created.id,{recall},now);
}
const notes=notebook([["A", "Amber is a colour"],["B","The nucleus contains DNA"],["C","A spring stores elastic energy"],["Private source copied", "Protected document excerpt",false]]);
test("only original explicitly personal active cards enter games, exact source refs retained",()=>{
  const cards=arcadeCards(notes);assert.equal(cards.length,3);assert.ok(cards.every(q=>q.noteId===notes.notes[0].id&&q.card.personal));
  assert.equal(arcadeCards({...notes,notes:notes.notes.map(note=>({...note,archivedAt:now}))}).length,0);
  assert.equal(filterArcadeCards(cards,"general","",true,now).length,3);
  assert.equal(filterArcadeCards(cards,"/gcse/biology/aqa","",false,now).length,0);
  assert.equal(filterArcadeCards(cards,"all","missing",false,now).length,0);
});
test("memory pairs contain unique exact prompts/answers and matching offers genuine choices",()=>{
  const cards=arcadeCards(notes);
  const memory=buildArcadeRound(cards,"memory","relaxed",8,random);assert.equal(memory.pairs?.length,3);assert.equal(memory.answers?.length,3);
  for(const q of memory.questions)assert.equal(memory.answers?.find(a=>a.key===q.key)?.display,q.source.card.answer);
  const match=buildArcadeRound(cards,"matching","stretch",6,random);assert.ok(match.questions.every(q=>q.options?.includes(q.expected)&&q.options?.every(a=>cards.some(c=>c.card.answer===a))));
  assert.equal(arcadeAvailability(cards.slice(0,1),"memory"),0);
  assert.equal(buildArcadeRound(cards,"memory","standard",1).questions.length,0);
});
test("ambiguous identical prompts with different answers are not eligible for matching",()=>{
  const cards=arcadeCards(notebook([["same prompt","one"],["same prompt","two"],["another prompt","three"]]));
  assert.equal(arcadeAvailability(cards,"matching"),0);
});
test("sorting only uses user-defined categories and explicit numbered order; never invents categories",()=>{
  const cards=arcadeCards(notebook([["sort this","Fruit"],["Sort: apple","Category: Fruit"],["Sort: carrot","Category: Vegetable"],["Order: steps","1. First\n2. Second\n3. Third"],["Order: no","2. one\n3. two\n4. three"]]));
  assert.equal(arcadeAvailability(cards,"sorting"),3);
  const result=buildArcadeRound(cards,"sorting","standard",12,random);
  assert.equal(result.questions.length,3);
  const seq=result.questions.find(q=>q.kind==="sequence")!;assert.deepEqual(seq.ordered,["First","Second","Third"]);assert.notDeepEqual(seq.options,seq.ordered);
  assert.ok(result.questions.filter(q=>q.kind==="category").every(q=>q.options?.includes("Fruit")&&q.options?.includes("Vegetable")));
});
test("missing words preserve original answers and safe label mode uses explicit clues",()=>{
  const cards=arcadeCards(notebook([["Where?","The nucleus contains DNA."],["Label: organelle for respiration","Mitochondrion"],["Diagram label: site of photosynthesis","Chloroplast"],["An unlabelled clue","Nucleus"]]));
  const word=buildArcadeRound(cards,"missing","standard",6,random).questions[0];assert.ok(word.prompt.includes("_____"));assert.equal(word.originalAnswer,word.source.card.answer);assert.ok(word.originalAnswer.includes(word.expected));assert.ok(arcadeAnswerMatches(` ${word.expected.toUpperCase()}.`,word.expected));
  const labels=buildArcadeRound(cards,"labels","stretch",12,random).questions;assert.equal(labels.length,2);assert.ok(labels.every(q=>!q.options&&["Mitochondrion","Chloroplast"].includes(q.expected)));
});
test("a missed card reschedules the original once, retaining due state and other cards",()=>{
  const cards=arcadeCards(notes), source=cards[0];const changed=scheduleArcadeMiss(notes,source,now+60_000);
  assert.equal(changed.status,"scheduled");assert.equal(changed.state.notes[0].recall?.length,4);
  const updated=changed.state.notes[0].recall?.find(c=>c.id===source.card.id);assert.ok(updated);assert.equal(updated.lastRating,"again");assert.equal(updated.attempts,source.card.attempts+1);assert.equal(updated.dueAt,source.card.dueAt);assert.equal(updated.personal,true);
  assert.equal(scheduleArcadeMiss(changed.state,source,now+120_000).status,"changed");
  const edited=updateNotebookNote(notes,source.noteId,{recall:notes.notes[0].recall?.map(c=>c.id===source.card.id?{...c,answer:"Edited elsewhere"}:c)},now+2);
  assert.equal(scheduleArcadeMiss(edited,source,now+1).state,edited);
});
test("future-due misses return sooner but correctly answered cards need no update",()=>{
  const state={...notes,notes:notes.notes.map(n=>({...n,recall:n.recall?.map(c=>({...c,dueAt:now+86400000}))}))};
  const source=arcadeCards(state)[0];const result=scheduleArcadeMiss(state,source,now);
  assert.equal(result.state.notes[0].recall?.find(c=>c.id===source.card.id)?.dueAt,now+600000);
  assert.equal(result.state.notes[0].recall?.find(c=>c.id!==source.card.id)?.dueAt,now+86400000);
});
test("round statistics are deduplicated, use first-try totals and ignore empty rounds",()=>{
  const round={id:"r1",mode:"memory" as const,at:now,answered:4,correct:3,skipped:1};const result=arcadeRecordRound(emptyArcadeStats,round);assert.equal(result.best.memory,75);assert.equal(result.rounds,1);assert.equal(arcadeRecordRound(result,round),result);assert.equal(arcadeRecordRound(result,{...round,id:"r2",answered:0,correct:0}),result);assert.deepEqual(parseArcadeStats(JSON.stringify(result)),result);assert.notEqual(arcadeStatsKey("visitor"),arcadeStatsKey("signed-in-user"));
});

test("contradictory label, category and order clues are excluded rather than marked unfairly",()=>{
  const cards=arcadeCards(notebook([["Label: same","A"],["Label: same","B"],["Label: distinct","C"],["Sort: confusing","Category: x"],["Sort: confusing","Category: y"],["Sort: another","Category: z"],["Order: ambiguous","1. first\n2. next\n3. last"],["Order: ambiguous","1. last\n2. first\n3. next"]]));
  assert.equal(arcadeAvailability(cards,"labels"),1);
  assert.equal(buildArcadeRound(cards,"labels","standard",8,random).questions[0].expected,"C");
  assert.equal(arcadeAvailability(cards,"sorting"),0);
});

test("adaptive card priority favours due or unfamiliar cards without changing source state",()=>{
  const cards=arcadeCards(notes).map((item,index)=>({...item,card:{...item.card,attempts:index===2?0:3,dueAt:index===0?now+86400000:index===1?now-86400000:now+3600000,...(index===0?{lastRating:"again" as const}:index===1?{lastRating:"remembered" as const}:{})}}));
  const snapshot=JSON.stringify(cards);
  assert.equal(prioritizeArcadeCards(cards,"due",now)[0].key,cards[1].key);
  assert.deepEqual(prioritizeArcadeCards(cards,"needs-recall",now).map(q=>q.key),[cards[0].key,cards[2].key,cards[1].key]);
  const round=buildArcadeRound(cards,"matching","standard",1,random,{priority:"due",now});
  assert.equal(round.questions[0].key,cards[1].key);
  assert.equal(JSON.stringify(cards),snapshot);
});

test("reverse challenge starts from actual answers and omits ambiguous matching clues",()=>{
  const cards=arcadeCards(notebook([["What colour?","Blue"],["What pigment?","Blue"],["What organelle?","Nucleus"],["What process?","Diffusion"]]));
  assert.equal(arcadeAvailability(cards,"reverse"),2);
  const round=buildArcadeRound(cards,"reverse","standard",6,random);
  assert.deepEqual(new Set(round.questions.map(q=>q.prompt)),new Set(["Nucleus","Diffusion"]));
  assert.ok(round.questions.every(q=>q.expected===q.source.card.prompt && q.options?.includes(q.expected)));
});

test("recall journal uses original personal wording and leaves judgement to the student",()=>{
  const cards=arcadeCards(notes);
  const round=buildArcadeRound(cards,"self","standard",6,random);
  assert.equal(round.questions.length,3);
  assert.ok(round.questions.every(q=>q.kind==="self"&&!q.options&&q.prompt===q.source.card.prompt&&q.expected===q.source.card.answer));
  assert.equal(arcadeAvailability(cards.slice(0,1),"self"),1);
});

test("focused replay only serves unchanged missed cards, using other real cards as distractors",()=>{
  const cards=arcadeCards(notes), first=buildArcadeRound(cards,"matching","standard",6,random);
  const missed=first.questions[0],correct=first.questions[1],skipped=first.questions[2];
  const results={[missed.key]:"missed",[correct.key]:"correct",[skipped.key]:"skipped"};
  const changed=cards.map(item=>item.key===missed.key?{...item,card:{...item.card,dueAt:now+1000,attempts:1}}:item);
  const keys=arcadeReplayKeys(first.questions,results,changed);
  assert.deepEqual([...keys],[missed.key]);
  const replay=buildArcadeRound(changed,"matching","stretch",1,random,{focusKeys:keys});
  assert.equal(replay.questions.length,1);
  assert.equal(replay.questions[0].key,missed.key);
  assert.ok(replay.questions[0].options?.length===3);
  assert.equal(arcadeReplayKeys(first.questions,results,changed.filter(item=>item.key!==missed.key)).size,0);
  assert.equal(arcadeReplayKeys(first.questions,results,changed.map(item=>item.key===missed.key?{...item,card:{...item.card,answer:"Changed"}}:item)).size,0);
});
