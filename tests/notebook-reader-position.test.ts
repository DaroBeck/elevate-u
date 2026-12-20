import assert from "node:assert/strict";
import test from "node:test";
import { notebookPaperPage, readNotebookReaderPage, saveNotebookReaderPage } from "../src/lib/notebookReaderPosition";
import { notebookSourceReference } from "../src/lib/notebookSources";
import { revisionNotesReferenceHref } from "../src/lib/notebookRevisionReference";
import { pdfViewport } from "../src/lib/pdfViewport";

function storage() {
  const records=new Map<string,string>();
  return {records,getItem:(key:string)=>records.get(key)??null,setItem:(key:string,value:string)=>{records.set(key,value);}};
}
test("reading positions stay scoped, capped and keyed by exact documents",()=>{
  const local=storage();
  const a="notes:/gcse/biology/aqa:linear:taster/cells";
  const b="notes:/gcse/biology/aqa:modular:taster/cells";
  saveNotebookReaderPage(local,"student-a",a,7);
  saveNotebookReaderPage(local,"student-a",b,3);
  assert.equal(readNotebookReaderPage(local,"student-a",a),7);
  assert.equal(readNotebookReaderPage(local,"student-a",b),3);
  assert.equal(readNotebookReaderPage(local,"student-b",a),undefined);
  saveNotebookReaderPage(local,"student-a",a,10000);
  assert.equal(readNotebookReaderPage(local,"student-a",a),7);
  for(let i=0;i<80;i++)saveNotebookReaderPage(local,"student-a","paper:"+i,2);
  assert.equal(readNotebookReaderPage(local,"student-a",a),undefined);
  assert.equal(readNotebookReaderPage(local,"student-a","paper:79"),2);
});
test("bad browser storage never blocks reading or remembering a page",()=>{
  const local=storage();
  local.records.set("elevateu:notebook-reader-positions:v1:student","bad JSON");
  assert.equal(readNotebookReaderPage(local,"student","doc"),undefined);
  saveNotebookReaderPage(local,"student","doc",4);
  assert.equal(readNotebookReaderPage(local,"student","doc"),4);
});
test("saved PDF citations are bounded public reader references, including explicit page 1",()=>{
  const path="/gcse/biology/aqa/past-papers";
  const source=notebookSourceReference(path+"?focusPaper=2025%7CJune&paperPage=6&asset=https%3A%2F%2Fprivate.test%2Fx.pdf#download","June, page 6");
  assert.equal(source?.href,path+"?focusPaper=2025%7CJune&paperPage=6");
  assert.equal(notebookSourceReference(path+"?paperPage=3")?.href,path);
  for(const invalid of ["0","-2","2e2","02","10000","1\n","2.5",true])assert.equal(notebookPaperPage(invalid),undefined);
  assert.equal(notebookSourceReference(path+"?focusPaper=2025&paperPage=1&paperPage=2")?.href,path+"?focusPaper=2025");
  assert.equal(revisionNotesReferenceHref({coursePath:"/gcse/biology/aqa",itemId:"cells/revision",page:1}),"/gcse/biology/aqa/revision-notes?item=cells%2Frevision&notePage=1");
  assert.equal(pdfViewport("https://examboard.test/example.pdf#page=4",6),"https://examboard.test/example.pdf#page=6");
});
