import test from "node:test";
import assert from "node:assert/strict";
import {readLessonLogs,saveLessonLog,parseLessonLogs} from "../src/lib/schoolLessonLog";
test("preparation is scoped to the exact class occurrence and owner",()=>{
 const m=new Map<string,string>(),store={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);}};
 assert.equal(saveLessonLog("a","usual-lesson-2027-01-04",{checked:["materials"]},undefined,store,1000),true);
 assert.equal(readLessonLogs("b",store).length,0);assert.equal(readLessonLogs("a",store)[0].checked[0],"materials");
 assert.equal(saveLessonLog("a","usual-lesson-2027-01-11",{checked:["reading"]},undefined,store,1000),true);
 assert.equal(readLessonLogs("a",store).length,2);
 assert.equal(saveLessonLog("a","usual-lesson-2027-01-04",{reflection:"stale"},undefined,store,1001),false);
 assert.equal(saveLessonLog("a","usual-lesson-2027-01-04",{reflection:"review this"},1000,store,1001),true);
 assert.equal(parseLessonLogs("[null]"),null);
});
import {deleteLessonLog} from "../src/lib/schoolLessonLog";
test("personal lesson log removal does not touch another owner or class",()=>{
 const m=new Map<string,string>(),store={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);}};
 assert.equal(saveLessonLog("a","one",{attendance:"missed"},undefined,store,1000),true);
 assert.equal(saveLessonLog("a","two",{attendance:"attended"},undefined,store,1000),true);
 assert.equal(deleteLessonLog("a","one",999,store),false);
 assert.equal(deleteLessonLog("a","one",1000,store),true);
 assert.deepEqual(readLessonLogs("a",store).map(r=>r.id),["two"]);
});
