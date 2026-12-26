import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFArray, PDFDocument, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { buildCompletedPracticePdf, buildPaperPdf, type PaperDocumentKind, type PaperPdfOptions } from "../src/lib/paperPdf";
import type { BankQuestionRef } from "../src/lib/questionBankIndex";

const question=(id:string,ref:string):BankQuestionRef=>({
  id,ref,paperId:"paper1",paperCode:"8461/1H",year:2024,sitting:"June 2024",boardName:"AQA",
  marks:2, title:"sample",preview:"sample",format:"structured",skills:[],codes:[],
  questionPage:2,contextPage:2,schemePage:3,questionPdf:"https://example.org/qp.pdf",schemePdf:"https://example.org/ms.pdf",
  images:{base:"https://example.org/bank",stem:[],question:[[id+"-qp",200,80]],scheme:[[id+"-ms",200,80]]},
});
const options:PaperPdfOptions={title:"Custom test",subject:"Biology",style:"standard",scheme:true,minutes:20};
const png=Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRJUAAAAASUVORK5CYII=","base64"));

async function readPdf(bytes:Uint8Array) {
  const doc=await PDFDocument.load(bytes);
  const text=doc.getPages().flatMap(page=>{
    const contents=page.node.Contents();
    if(!contents) return [];
    const streams=contents instanceof PDFArray ? contents.asArray().map(item=>doc.context.lookup(item)) : [contents];
    return streams.flatMap(stream=>{
      if(!(stream instanceof PDFRawStream)) return [];
      const raw=Buffer.from(decodePDFRawStream(stream).decode()).toString("ascii");
      return [...raw.matchAll(/<([A-Fa-f0-9]+)>\s*Tj/g)].map(match=>Buffer.from(match[1],"hex").toString("latin1"));
    });
  }).join("\n");
  return {doc,text};
}

test("standalone and combined PDFs preserve labels and fetch only required crops",async(t)=>{
  const calls:string[]=[];
  // Use valid image bytes and the smallest possible image bitmap / canvas shim.
  // A browser test also exercises the actual canvas implementation.
  t.mock.method(globalThis,"fetch",async(url:string)=>{
    calls.push(url);return new Response(png.slice().buffer,{headers:{"content-type":"image/png"}});
  });
  const originalBitmap=globalThis.createImageBitmap, originalDocument=globalThis.document;
  globalThis.createImageBitmap=(async()=>({width:1,height:1})) as unknown as typeof createImageBitmap;
  globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>({drawImage(){}}),toBlob:(cb:(b:Blob)=>void)=>cb(new Blob([png.slice().buffer]))})} as unknown as Document;
  try {
    const q1=question("unique-q1","2(a)"),q2=question("unique-q2","2(b)");
    // Separate sets use distinct image ids to avoid the normal browser cache
    // masking accidental scheme loads.
    for(const kind of ["booklet","questions","scheme","combined","all"] as PaperDocumentKind[]) {
      calls.length=0;
      const qs=[q1,q2].map(q=>({...q,id:q.id+"-"+kind,images:{...q.images!,question:[[q.id+kind+"-qp",200,80] as [string,number,number]],scheme:[[q.id+kind+"-ms",200,80] as [string,number,number]]}}));
      const {bytes}=await buildPaperPdf([qs],{...options,documentKind:kind});
      const {doc,text}=await readPdf(bytes);
      assert.ok(doc.getPageCount()>0);
      assert.match(text,/Question 1/);
      assert.match(text,/Source Q2/);
      const questionExpected=kind==="questions"||kind==="combined"||kind==="all";
      const schemeExpected=kind==="scheme"||kind==="combined"||kind==="all";
      assert.equal(calls.some(url=>url.includes("-qp.webp")),questionExpected,kind);
      assert.equal(calls.some(url=>url.includes("-ms.webp")),schemeExpected,kind);
      if (kind==="booklet"||kind==="all") assert.match(text,/Blank answer booklet/);
      if (kind==="scheme"||kind==="combined"||kind==="all") assert.match(text,/Mark scheme/);
    }
  } finally {globalThis.document=originalDocument;globalThis.createImageBitmap=originalBitmap;}
});

test("submitted export retains saved responses when source unavailable and never loads a mark scheme or locked crop", async(t)=>{
  const calls:string[]=[];
  t.mock.method(globalThis,"fetch",async(url:string)=>{calls.push(url);return new Response(null,{status:404});});
  const q=question("new-completed","5");
  const submittedAt=Date.UTC(2026,11,22);
  const {bytes}=await buildCompletedPracticePdf([
    {id:q.id,question:q,max:2,response:{text:"My answer: 42",workingText:"Method: 40 + 2"},score:{awarded:1,max:2,method:"self"},answered:true,includeQuestion:true},
    {id:"missing-source",max:3,response:{text:"My missing-source answer"},answered:true,includeQuestion:false},
    {id:"locked",question:question("locked-crop","6"),max:2,response:{text:"My locked-source answer"},answered:true,includeQuestion:false},
  ],options,{submittedAt,mode:"Timed exam",elapsedMs:1000,allowedMinutes:20});
  const {text}=await readPdf(bytes);
  assert.match(text,/Recorded score: 1\/2 \(self-marked\)/);
  assert.match(text,/My answer: 42/);
  assert.match(text,/Method: 40 \+ 2/);
  assert.match(text,/My missing-source answer/);
  assert.match(text,/My locked-source answer/);
  assert.match(text,/question images unavailable/i);
  assert.ok(calls.some(url=>url.includes("new-completed-qp")));
  assert.ok(!calls.some(url=>url.includes("-ms.webp")||url.includes("locked-crop")));
});
