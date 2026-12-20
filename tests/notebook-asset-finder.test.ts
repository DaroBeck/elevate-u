import test from "node:test";
import assert from "node:assert/strict";
import {findNotebookAssets} from "../src/lib/notebookAssetFinder";
import type {NotebookAttachmentMetadata} from "../src/lib/notebookAttachments";

test("file finder matches names, captions and private PDF annotation snippets, returning exact pages",()=>{
  const files:NotebookAttachmentMetadata[]=[
    {id:"one",noteId:"bio",name:"Course handout.pdf",caption:"September lesson",type:"application/pdf",size:40,createdAt:5,
      pdfMarks:[{id:"mark",page:4,title:"Use the calibrated scale",text:"Measure twice",color:"amber",createdAt:4,updatedAt:4}]},
    {id:"two",noteId:"maths",name:"diagram.png",caption:"A calibrated axis",type:"image/png",size:20,createdAt:6},
  ];
  assert.deepEqual(findNotebookAssets(files,"handout calibrated").map(result=>[result.file.noteId,result.page]),[["bio",4]]);
  assert.equal(findNotebookAssets(files,"september","marked")[0].file.id,"one");
  assert.equal(findNotebookAssets(files,"calibrated","images")[0].file.id,"two");
});
