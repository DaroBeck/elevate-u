import test from "node:test";
import assert from "node:assert/strict";
import {createNotebookNote,initialNotebookState,updateNotebookNote} from "../src/lib/notebook";
import {mergeNotebookBackup} from "../src/lib/notebookBackup";
import {notebookPdfNoteHref,readNotebookPdfNoteHref} from "../src/lib/notebookPdfMarks";
import {notebookHref} from "../src/components/notebook/notebookEditing";
test("portable PDF references keep their attachment and page, but target the imported note copy",()=>{
  const initial=initialNotebookState(),section=initial.sections[0].id;
  const first=createNotebookNote(initial,section,"Attachment page");
  const second=createNotebookNote(first.state,section,"Reference note");
  const attachmentId="sample-file-123",href=notebookPdfNoteHref(first.id,attachmentId,12);
  assert.ok(href);
  const described=updateNotebookNote(second.state,second.id,{content:{type:"doc",content:[{type:"paragraph",content:[{type:"text",text:"See page 12",marks:[{type:"link",attrs:{href}}]}]}]}});
  const restored=mergeNotebookBackup(initial,described);
  const mapped=restored.noteIds.get(first.id)!;
  assert.notEqual(mapped,first.id);
  const reference=restored.state.notes.find(n=>n.id===restored.noteIds.get(second.id))!;
  const path=reference.content.content?.[0].content?.[0].marks?.[0].attrs?.href;
  assert.equal(path,notebookPdfNoteHref(mapped,attachmentId,12));
  const marker=readNotebookPdfNoteHref(new URL(path!,"https://preview.invalid").searchParams,mapped);
  assert.deepEqual(marker,{attachmentId,page:12});
  assert.equal(notebookHref("https://preview.invalid"+href,"https://preview.invalid"),href);
  assert.equal(notebookHref("https://other.invalid"+href,"https://preview.invalid"),"https://other.invalid"+href);
});

import {appendNotebookPdfQuote,retargetCopiedPdfLinks} from "../src/lib/notebookCitations";
test("quoted local PDF text is a plain block and keeps a durable source link on a duplicate page",()=>{
  const from="old-note",to="new-note",attachmentId="stable-file";
  const copied=appendNotebookPdfQuote({type:"doc",content:[]},from,{filename:"Revision.pdf",text:"Study definitions.\nCheck your units.",page:2,attachmentId});
  assert.ok(copied);
  assert.equal(copied.content?.[0].type,"blockquote");
  assert.equal(copied.content?.[0].content?.[1].content?.[0].text,"Check your units.");
  const duplicated=retargetCopiedPdfLinks(copied,from,to);
  assert.equal(duplicated.content?.[1].content?.[0].marks?.[0].attrs?.href,notebookPdfNoteHref(to,attachmentId,2));
  assert.equal(copied.content?.[1].content?.[0].marks?.[0].attrs?.href,notebookPdfNoteHref(from,attachmentId,2));
});
