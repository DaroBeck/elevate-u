import {test} from "node:test";
import assert from "node:assert/strict";
import {findNotebookPdfText,notebookPdfQuery,notebookPdfTextLimits,readNotebookPdfPageText,searchNotebookPdfText,type NotebookPdfTextSource} from "../src/lib/notebookPdfText";

function textDocument(pages:string[][]) {
  return {numPages:pages.length, getPage:async (page:number)=>({
    streamTextContent:()=>new ReadableStream({
      start(controller){controller.enqueue({items:pages[page-1].map(str=>({str,hasEOL:true}))});controller.close();}
    })
  })} as unknown as NotebookPdfTextSource;
}

test("find is a bounded exact phrase match, not an interpreted regex",()=>{
  assert.deepEqual(findNotebookPdfText("A[1] comes before a[1].","a[1]"),{before:"",matched:"A[1]",after:" comes before a[1].",count:2});
  assert.equal(findNotebookPdfText("this is plain text",".*"),null);
  assert.equal(findNotebookPdfText("Line one\n  line TWO","one line two")?.matched,"one line TWO");
  assert.equal(notebookPdfQuery("x".repeat(200)).length,notebookPdfTextLimits.queryChars);
});

test("reads real page separators, and returns matching page numbers and snippets",async()=>{
  const doc=textDocument([["first page","Read this"],["Second definition","read this again"],[]]);
  const signal=new AbortController().signal;
  assert.deepEqual(await readNotebookPdfPageText(doc,1,signal),{text:"first page\nRead this",limited:false});
  const result=await searchNotebookPdfText(doc,"read this",signal);
  assert.equal(result.checked,3);assert.equal(result.textPages,2);assert.equal(result.failed,0);
  assert.deepEqual(result.matches.map(x=>[x.page,x.matched]),[[1,"Read this"],[2,"read this"]]);
});

test("never reports unchecked pages as no matches, and caps dense text and result pages",async()=>{
  const page="x".repeat(3*notebookPdfTextLimits.pageChars)+" suffix";
  const read=await readNotebookPdfPageText(textDocument([[page]]),1,new AbortController().signal);
  assert.equal(read.text.length,notebookPdfTextLimits.pageChars);assert.equal(read.limited,true);
  const tooMany=textDocument(Array.from({length:80},()=>["match"]));
  const stopped=await searchNotebookPdfText(tooMany,"match",new AbortController().signal);
  assert.equal(stopped.matches.length,notebookPdfTextLimits.resultPages);assert.equal(stopped.stopped,"results");
  const firstPages=await searchNotebookPdfText(tooMany,"not found",new AbortController().signal);
  assert.equal(firstPages.checked,notebookPdfTextLimits.pages);assert.equal(firstPages.available,80);
});

test("signal cancels an unresolved PDF page without publishing progress for it",async()=>{
  const stalled={numPages:2,getPage:()=>new Promise(()=>undefined)} as unknown as NotebookPdfTextSource;
  const aborter=new AbortController();
  let checked=0;
  const scanning=searchNotebookPdfText(stalled,"anything",aborter.signal,()=>{checked++;});
  aborter.abort(new Error("fixture cancellation"));
  await assert.rejects(scanning,/fixture cancellation/);
  assert.equal(checked,0);
});
