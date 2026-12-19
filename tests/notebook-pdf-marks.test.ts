import {test} from "node:test";
import assert from "node:assert/strict";
import {
  makeNotebookPdfRegion, notebookPdfNoteHref, notebookPdfPoint, readNotebookPdfMarkInput, readNotebookPdfMarks, readNotebookPdfNoteHref,
} from "../src/lib/notebookPdfMarks";
import { exportNotebookAttachmentPack, importNotebookAttachmentPack, prepareNotebookAttachment } from "../src/lib/notebookAttachments";

const region={x:30,y:50,width:650,height:760};
const mark={id:"mark-a",createdAt:1,updatedAt:2,page:2,title:"Bibliography",text:"See note.",color:"amber" as const,region};

test("PDF marks are typed, bounded, normalized, ordered, and contain no duplicate IDs",()=>{
  assert.deepEqual(readNotebookPdfMarks([{...mark,page:4},{...mark,id:"mark-b",page:1}])?.map(x=>x.page),[1,4]);
  assert.equal(readNotebookPdfMarks([mark,mark]),null);
  assert.equal(readNotebookPdfMarks([{...mark,page:0}]),null);
  assert.equal(readNotebookPdfMarks([{...mark,region:{...region,width:-1}}]),null);
  assert.equal(readNotebookPdfMarks([{...mark,region:{...region,x:10000}}]),null);
  assert.equal(readNotebookPdfMarks([{...mark,color:"javascript:evil"}]),null);
  assert.deepEqual(readNotebookPdfMarkInput({...mark,title:" \u202e ",text:"  one\ntwo  ",region:undefined}),{page:2,title:"Page 2",text:"one\ntwo",color:"amber"});
});

test("PDF regions normalize against the rendered page, preserve backwards drags, and reject tiny taps",()=>{
  assert.deepEqual(notebookPdfPoint(44,52,{left:24,top:12,width:80,height:80}),[2500,5000]);
  assert.deepEqual(notebookPdfPoint(-2,140,{left:24,top:12,width:80,height:80}),[0,10000]);
  assert.deepEqual(makeNotebookPdfRegion([4110,5610],[3110,3610]),{x:3110,y:3610,width:1000,height:2000});
  assert.equal(makeNotebookPdfRegion([1000,1000],[1030,1040]),null);
});

test("page references stay in the target notebook page and do not contain a file name",()=>{
  const text=notebookPdfNoteHref("note_A","attachment-B",20);
  assert.equal(text,"/hub?view=notebook&noteId=note_A&attachment=attachment-B&pdfPage=20");
  const query=new URL(text!,"https://local.test").searchParams;
  assert.deepEqual(readNotebookPdfNoteHref(query,"note_A"),{attachmentId:"attachment-B",page:20});
  assert.equal(readNotebookPdfNoteHref(query,"note_B"),null);
  query.set("pdfPage","1e2");
  assert.equal(readNotebookPdfNoteHref(query,"note_A"),null);
  assert.equal(notebookPdfNoteHref("note_A","https://url",2),null);
});

test("attachment packs preserve local PDF marks and keep legacy packs readable",async()=>{
  const file=await prepareNotebookAttachment(new Blob(["%PDF-1.7\n%"],{type:"application/pdf"}),"study.pdf");
  const row={...file,id:"asset",createdAt:1,updatedAt:2};
  const [legacy]=await importNotebookAttachmentPack(await exportNotebookAttachmentPack([row]));
  assert.equal(legacy.pdfMarks,undefined);
  const bundle=await exportNotebookAttachmentPack([{...row,pdfMarks:[mark]}]);
  const [annotated]=await importNotebookAttachmentPack(bundle);
  assert.deepEqual(annotated.pdfMarks,[mark]);
  const malformed=JSON.parse(await bundle.text());
  malformed.items[0].pdfMarks[0].region.width=12001;
  await assert.rejects(()=>importNotebookAttachmentPack(new Blob([JSON.stringify(malformed)])),/invalid PDF page marks/);
});
