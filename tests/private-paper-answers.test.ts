import assert from "node:assert/strict";
import test from "node:test";
import {legacyPaperAnswers,readPrivatePaperAnswers,writePrivatePaperAnswers} from "../src/lib/privatePaperAnswers";

test("separate private answers by account and do not claim or delete legacy text",()=>{
  const attempt="elevateu:paper-attempt:gcse/maths/edexcel:paper1";
  const map=new Map([[attempt,JSON.stringify({endsAt:42,finishedAt:null,answers:"unclaimed earlier text"})]]);
  const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};
  writePrivatePaperAnswers(storage,"user_a",attempt,"first");
  writePrivatePaperAnswers(storage,"user_b",attempt,"second");
  assert.equal(readPrivatePaperAnswers(storage,"visitor",attempt),undefined);
  assert.equal(readPrivatePaperAnswers(storage,"user_a",attempt),"first");
  assert.equal(readPrivatePaperAnswers(storage,"user_b",attempt),"second");
  writePrivatePaperAnswers(storage,"user_b",attempt,undefined);
  assert.equal(readPrivatePaperAnswers(storage,"user_a",attempt),"first");
  assert.equal(legacyPaperAnswers(storage,attempt),"unclaimed earlier text");
  assert.equal(JSON.parse(storage.getItem(attempt)!).endsAt,42);
});
