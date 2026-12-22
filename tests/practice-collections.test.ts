import test from "node:test";
import assert from "node:assert/strict";
import { collectionStudyMode, parsePracticeCollection, readPracticeCollections, writePracticeCollection, deletePracticeCollection, privateCollectionHref, sharedCollectionHref, resolveCollectionIds } from "../src/lib/practiceCollections";
import { parsePlanResource } from "../src/lib/planResourceLinks";
import { parsePlanner } from "../src/lib/studyPlanner";
import { parseStudyInbox } from "../src/lib/studyInboxStorage";
import type { BankStorage } from "../src/lib/questionBankStorage";

const course = "/gcse/biology/aqa";
const id = "a1234567-1234-1234-1234-123456789012";
const item={id,name:"Cell biology",course,ids:["gcse-biology-aqa-2023-q1","gcse-biology-aqa-2023-q2"],createdAt:123};
function store():BankStorage {
  const values = new Map<string,string>();
  return {get length(){return values.size;}, key:i=>[...values.keys()][i]??null, getItem:k=>values.get(k)??null,setItem:(k,v)=>{values.set(k,v);}, removeItem:k=>{values.delete(k);}};
}
test("collections are stored independently per account and course",()=>{
  const storage=store();
  assert.equal(writePracticeCollection(storage,"alice",item),true);
  assert.deepEqual(readPracticeCollections(storage,"alice",course),[item]);
  assert.deepEqual(readPracticeCollections(storage,"bob",course),[]);
  assert.deepEqual(readPracticeCollections(storage,"alice","/gcse/biology/edexcel"),[]);
  assert.equal(writePracticeCollection(storage,"alice",{...item,name:"Cells"}),true);
  assert.equal(readPracticeCollections(storage,"alice",course)[0].name,"Cells");
  assert.equal(deletePracticeCollection(storage,"bob",id),true);
  assert.equal(readPracticeCollections(storage,"alice",course).length,1);
  assert.equal(deletePracticeCollection(storage,"alice",id),true);
  assert.equal(readPracticeCollections(storage,"alice",course).length,0);
});
test("invalid routes, names and IDs rejected; exact eligibility never substitutes questions",()=>{
  assert.equal(parsePracticeCollection(JSON.stringify({...item, course:"https://example.com"})),undefined);
  assert.equal(parsePracticeCollection(JSON.stringify({...item, name:"Bad\nname"})),undefined);
  assert.equal(parsePracticeCollection(JSON.stringify({...item, ids:["__proto__"]})),undefined);
  assert.deepEqual(resolveCollectionIds(item.ids,new Set([item.ids[0],"third"])),{ids:[item.ids[0]],unavailable:1});
});
test("shared links include only ordered question references, no account data or name",()=>{
  const href=sharedCollectionHref(course,[...item.ids,item.ids[0]])!;
  const params = new URL(href,"https://elevateu.invalid").searchParams;
  assert.deepEqual(params.getAll("collectionQuestion"),item.ids);
  assert.equal(params.size,2);
  assert.equal(sharedCollectionHref(course,Array.from({length:90},(_,i)=>"test-"+i+"a".repeat(100))),undefined);
});
test("inbox and calendar preserve private collection links and reject foreign destinations",()=>{
  const href=privateCollectionHref(course,id);
  assert.deepEqual(parsePlanResource({kind:"collection",label:item.name,href},course),{kind:"collection",label:item.name,href});
  assert.equal(parsePlanResource({kind:"collection",label:item.name,href:href+"&other=1"},course),undefined);
  assert.equal(parsePlanResource({kind:"collection",label:item.name,href},"/gcse/biology/edexcel"),undefined);
  const common={id,title:item.name,subjectKey:course,duration:15,sourceHref:href,resourceKind:"collection"};
  const inbox=parseStudyInbox(JSON.stringify([{...common,kind:"task",createdAt:1}]));
  assert.equal(inbox[0].kind==="task"&&inbox[0].sourceHref,href);
  const plan=parsePlanner(JSON.stringify([{...common,date:"2026-12-22",time:"14:00"}]));
  assert.equal(plan[0].sourceHref,href);
  assert.equal(plan[0].resourceKind,"collection");
});

test("an exact saved set stays intact when a paper is reserved and becomes available again after release", async () => {
  const { isProtectedQuestion } = await import("../src/lib/protectedPapers");
  const { getIndexedQuestionRefs } = await import("../src/lib/questionBankIndexed");
  const rows = getIndexedQuestionRefs("gcse","biology","aqa");
  const first = rows.find(q => q.paperCode === "8461/1H" && q.year === 2025)!;
  const other = rows.find(q => q.year === 2024 && q.paperCode !== first.paperCode)!;
  assert.ok(first && other);
  const saved = [first.id,other.id];
  const mock = {course,key:"mock",title:"Mock",url:first.questionPdf,code:first.paperCode,sitting:first.sitting};
  const eligible = new Set(rows.filter(q=>!isProtectedQuestion([mock],q,course)).map(q=>q.id));
  assert.deepEqual(resolveCollectionIds(saved,eligible),{ids:[other.id],unavailable:1});
  assert.deepEqual(resolveCollectionIds(saved,new Set(rows.map(q=>q.id))),{ids:saved,unavailable:0});
});


test("planned sets retain exactly one declared practice mode through calendar and inbox storage",()=>{
  for(const mode of ["practice","exam"] as const) {
    const href=privateCollectionHref(course,id,mode)!;
    const params=new URL(href,"https://elevateu.invalid").searchParams;
    assert.equal(collectionStudyMode(params),mode);
    assert.deepEqual(parsePlanResource({kind:"collection",label:item.name,href},course),{kind:"collection",label:item.name,href});
    assert.equal(parsePlanResource({kind:"collection",label:item.name,href:href+"&collectionMode=practice"},course),undefined);
    assert.equal(parsePlanResource({kind:"collection",label:item.name,href:href+"&collection="+id},course),undefined);
    assert.equal(parsePlanResource({kind:"collection",label:item.name,href:href+"&unknown=1"},course),undefined);
    const entry={id,title:item.name,subjectKey:course,duration:15,sourceHref:href,resourceKind:"collection"};
    const inbox=parseStudyInbox(JSON.stringify([{...entry,kind:"task",createdAt:1}]));
    assert.equal(inbox[0].kind==="task"&&inbox[0].sourceHref,href);
    const plan=parsePlanner(JSON.stringify([{...entry,date:"2026-12-22",time:"14:00"}]));
    assert.equal(plan[0].sourceHref,href);
  }
  assert.equal(collectionStudyMode(new URLSearchParams("collectionMode=invalid")),undefined);
  assert.equal(parsePlanResource({kind:"collection",label:item.name,href:privateCollectionHref(course,id)+"&collectionMode=invalid"},course),undefined);
});
