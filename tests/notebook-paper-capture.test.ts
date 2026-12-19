import assert from "node:assert/strict";
import test from "node:test";
import {clearNotebookPaperCapture,notebookPaperSource,readNotebookPaperCapture,writeNotebookPaperCapture} from "../src/lib/notebookPaperCapture";
import type {NotebookPaperResponse} from "../src/lib/notebookPaperCapture";

test("only authored answers and working cross into the scoped notebook",()=>{
  const map=new Map<string,string>();
  const store={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};
  const source=notebookPaperSource("igcse/biology/cambridge","2024|June|0610/42","Official paper");
  const responses:NotebookPaperResponse[]=[{label:"Question 3",page:6,answer:"My answer",marks:[
    {id:"1",kind:"ink",color:"#000000",width:5,opacity:1,points:[{x:23,y:30,p:0.5}]},
    {id:"2",kind:"math",color:"#000000",x:300,y:20,text:"8×2=16"},
  ]}];
  const saved=writeNotebookPaperCapture({title:"My finished attempt",source,responses,...{markScheme:"example",pdfBytes:[1,2]}}, "user_a",store);
  assert.ok(saved.ok);
  assert.equal(readNotebookPaperCapture("user_b",store),undefined);
  assert.equal(readNotebookPaperCapture("visitor",store),undefined);
  const item=readNotebookPaperCapture("user_a",store);
  assert.deepEqual(item?.responses,responses);
  assert.equal(item?.source.href,source.href);
  assert.equal(JSON.stringify(item).includes("markScheme"),false);
  assert.equal(JSON.stringify(item).includes("pdfBytes"),false);
  assert.deepEqual(writeNotebookPaperCapture({title:"Second",source,responses},"user_a",store),{ok:false,reason:"pending"});
  assert.equal(clearNotebookPaperCapture("not-the-saved-id","user_a",store),false);
  assert.equal(clearNotebookPaperCapture(saved.id,"user_a",store),true);
  assert.equal(readNotebookPaperCapture("user_a",store),undefined);
});
