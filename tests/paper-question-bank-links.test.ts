import test from "node:test";
import assert from "node:assert/strict";
import {paperQuestionBankLinks} from "../src/lib/paperQuestionBankLinks";
import type {BankQuestionRef} from "../src/lib/questionBankIndex";
const url="https://example.com/2023-1H.pdf";
const course="/gcse/biology/aqa";
const row=(id:string,ref:string,questionPdf=url)=>({id,ref,questionPdf} as BankQuestionRef);
test("only exact official source document links produce fresh question retries",()=>{
  const links=paperQuestionBankLinks([row("higher-1","1"),row("foundation-1","1","https://example.com/2023-1F.pdf"),row("higher-2","2")],url+"#page=5",course);
  assert.deepEqual(links.map(v=>v.id),["higher-1","higher-2"]);
  assert.equal(links[0].href,course+"/question-bank?item=higher-1&retry=1");
  assert.deepEqual(paperQuestionBankLinks([row("higher-1","1")],"https://example.com/2023-1H.pdf?version=2",course),[]);
});
test("ambiguous indexed labels never choose an arbitrary question",()=>{
  assert.deepEqual(paperQuestionBankLinks([row("first","1"),row("second","1"),row("third","1")],url,course),[]);
  assert.deepEqual(paperQuestionBankLinks([row("first","1")],url,"//external.com/x/y"),[]);
});
