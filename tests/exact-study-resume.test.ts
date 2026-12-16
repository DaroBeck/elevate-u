import assert from "node:assert/strict";
import test from "node:test";
import {livePaperResume, parseExactResume} from "../src/lib/exactStudyResume";
test("only exact local course detail routes can appear in Resume",()=>{
 const base="/gcse/biology/aqa";
 const raw=(kind:string,href:string)=>JSON.stringify({kind,href,label:"Cell biology"});
 assert.equal(parseExactResume(raw("question",base+"/question-bank?item=abc"))?.kind,"question");
 assert.equal(parseExactResume(raw("checklist",base+"/learning-checklist?topic=%5B%22abc%22%5D"))?.kind,"checklist");
 assert.equal(parseExactResume(raw("paper",base+"/past-papers?attempt=abc"))?.kind,"paper");
 for(const href of ["//other.test/","https://other.test/","/account","/gcse/biology/aqa/question-bank?item=abc&timed=1",base+"/question-bank?item=abc#unsafe"]) assert.equal(parseExactResume(raw("question",href)),undefined);
});
test("paper resume requires an unexpired or truly paused local attempt",()=>{
 const state = (x:unknown)=>JSON.stringify(x);
 assert.equal(livePaperResume(null,2000),false);
 assert.equal(livePaperResume(state({endsAt:1000,finishedAt:null}),2000),false);
 assert.equal(livePaperResume(state({endsAt:1000,pausedMs:500,finishedAt:null}),2000),true);
 assert.equal(livePaperResume(state({endsAt:3000,finishedAt:100}),2000),false);
 assert.equal(livePaperResume(state({mode:"open-book",startedAt:1000,finishedAt:null}),2000),true);
});
