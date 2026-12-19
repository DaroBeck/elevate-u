import { test } from "node:test";
import assert from "node:assert/strict";
import {
  attachmentLimits, exportNotebookAttachmentPack, importNotebookAttachmentPack, inspectNotebookAttachment,
  prepareNotebookAttachment, safeAttachmentCaption, safeAttachmentName,
} from "../src/lib/notebookAttachments";

const png=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg=="),x=>x.charCodeAt(0));

test("attachment paths are canonical raster/PDF filenames, not inherited external or markup types",()=>{
  assert.equal(safeAttachmentName("../report.html.pdf","application/pdf"),"report.html.pdf");
  assert.equal(safeAttachmentName("᠎ \\ <work>?\u202e.PNG","image/png"),"᠎ work.png");
  assert.equal(safeAttachmentName(".","image/png"),"Attachment.png");
  assert.equal(safeAttachmentCaption("  section A\r\nwith \u202e notes  "),"section A with notes");
});

test("recognises only allowlisted formats from bytes and rejects oversized raster dimensions",()=>{
  assert.deepEqual(inspectNotebookAttachment(png),{type:"image/png",dimensions:[1,1]});
  assert.deepEqual(inspectNotebookAttachment(new TextEncoder().encode("%PDF-1.7\n")), {type:"application/pdf"});
  assert.equal(inspectNotebookAttachment(new TextEncoder().encode("<svg onload=alert(1)>")),null);
  const attack=png.slice(); const dimensions=new DataView(attack.buffer);
  dimensions.setUint32(16,5000);dimensions.setUint32(20,5000);
  assert.throws(()=>inspectNotebookAttachment(attack),/too large/);
});

test("browser MIME and extension never authorize mismatched, invalid or unbounded bytes",async()=>{
  const file=await prepareNotebookAttachment(new Blob([png]),"preview.html");
  assert.equal(file.name,"preview.html.png");assert.equal(file.type,"image/png");assert.equal(file.blob.type,"image/png");
  await assert.rejects(()=>prepareNotebookAttachment(new Blob([png],{type:"text/html"}),"photo.png"),/doesn’t match/);
  await assert.rejects(()=>prepareNotebookAttachment(new Blob(["<html>surprise</html>"],{type:"application/pdf"}),"paper.pdf"),/recognisable/);
  await assert.rejects(()=>prepareNotebookAttachment(new Blob([new Uint8Array(attachmentLimits.bytesPerFile+1)]),"paper.pdf"),/8 MB/);
});

test("attachment pack round trip preserves private bytes and caption without source account or page IDs",async()=>{
  const clean=await prepareNotebookAttachment(new Blob([png]),"diagram.png","Labelled diagram");
  const row={...clean,id:"portable-id",scope:"private-account",noteId:"private-note",createdAt:1,updatedAt:1};
  const pack=await exportNotebookAttachmentPack([row]);
  const packed=JSON.parse(await pack.text());
  assert.equal(packed.items[0].portableId,"portable-id");
  assert.equal((await pack.text()).includes("private-account"),false);
  assert.equal((await pack.text()).includes("private-note"),false);
  const [imported]=await importNotebookAttachmentPack(pack);
  assert.equal(imported.name,"diagram.png");assert.equal(imported.caption,"Labelled diagram");assert.equal(imported.portableId,"portable-id");
  assert.deepEqual(new Uint8Array(await imported.blob.arrayBuffer()),png);
  const forged=JSON.parse(await pack.text());forged.items[0].type="application/pdf";
  await assert.rejects(()=>importNotebookAttachmentPack(new Blob([JSON.stringify(forged)])),/doesn’t match/);
  forged.items[0].data="a===-";await assert.rejects(()=>importNotebookAttachmentPack(new Blob([JSON.stringify(forged)])),/invalid file/);
});

test("portable IDs reject unsafe and duplicate values; old attachment bundles still import",async()=>{
  const file=await prepareNotebookAttachment(new Blob([png]),"diagram.png");
  const row={...file,id:"stable-id",createdAt:1,updatedAt:1};
  await assert.rejects(()=>exportNotebookAttachmentPack([row,row]),/duplicate portable ID/);
  const raw=JSON.parse(await (await exportNotebookAttachmentPack([row])).text());
  const item=raw.items[0];
  const legacy={...raw,items:[{...item,portableId:undefined}]};
  const [old]=await importNotebookAttachmentPack(new Blob([JSON.stringify(legacy)]));
  assert.equal(old.portableId,undefined);
  await assert.rejects(()=>importNotebookAttachmentPack(new Blob([JSON.stringify({...raw,items:[item,item]})])),/duplicate portable ID/);
  for(const invalid of ["","https://unsafe.example","a".repeat(129),null,9])
    await assert.rejects(()=>importNotebookAttachmentPack(new Blob([JSON.stringify({...raw,items:[{...item,portableId:invalid}]})])),/invalid or duplicate portable ID/);
});
