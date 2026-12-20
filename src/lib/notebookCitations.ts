import type { JSONContent } from "@tiptap/core";
import { notebookPdfNoteHref, readNotebookPdfNoteHref } from "./notebookPdfMarks";

export type NotebookPdfQuote={text:string;attachmentId:string;page:number;filename:string};
export function appendNotebookPdfQuote(content:JSONContent,noteId:string,quote:NotebookPdfQuote):JSONContent|undefined {
  const href=notebookPdfNoteHref(noteId,quote.attachmentId,quote.page);
  const selected=quote.text.replace(/\u0000/g,"").trim().slice(0,1800);
  const filename=quote.filename.replace(/\s+/g," ").trim().slice(0,100)||"PDF";
  if(!href||!selected||content.type!=="doc")return;
  const quoted=selected.split(/\r?\n/).slice(0,50).map(line=>line.trim()).filter(Boolean);
  return {type:"doc",content:[...content.content??[],
    {type:"blockquote",content:quoted.map(line=>({type:"paragraph",content:[{type:"text",text:line}]}))},
    {type:"paragraph",content:[{type:"text",text:filename+" · page "+quote.page,marks:[{type:"link",attrs:{href}}]}]},
  ]};
}

export function retargetCopiedPdfLinks(content:JSONContent,fromNoteId:string,toNoteId:string):JSONContent{
  const copied={...content};
  if(content.content)copied.content=content.content.map(child=>retargetCopiedPdfLinks(child,fromNoteId,toNoteId));
  if(content.marks)copied.marks=content.marks.map(mark=>{
    const href=mark.attrs?.href;
    if(mark.type!=="link"||typeof href!=="string"||!href.startsWith("/hub?"))return mark;
    const target=readNotebookPdfNoteHref(new URLSearchParams(href.slice(5)),fromNoteId);
    if(!target)return mark;
    const next=notebookPdfNoteHref(toNoteId,target.attachmentId,target.page);
    return next?{...mark,attrs:{...mark.attrs,href:next}}:mark;
  });
  return copied;
}
