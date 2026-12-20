import type { JSONContent } from "@tiptap/core";
import { createNotebook, createNotebookNote, createNotebookSection, createNotebookSubpage, notebookWikiHref, updateNotebookNote, type NotebookState } from "./notebook";
import { addNotebookRecall } from "./notebookRecall";
import { withNotebookSource } from "./notebookSources";

const paragraph=(...content:JSONContent[]):JSONContent=>({type:"paragraph",content});
const text=(value:string):JSONContent=>({type:"text",text:value});
const title=(value:string):JSONContent=>({type:"heading",attrs:{level:2},content:[text(value)]});
const noteLink=(id:string,label:string):JSONContent=>({type:"text",text:label,marks:[{type:"link",attrs:{href:notebookWikiHref(id)}}]});
const doc=(...content:JSONContent[]):JSONContent=>({type:"doc",content});

export function addNotebookExample(state:NotebookState,now=Date.now()){
  const existing=state.notebooks.find(book=>book.title==="Example study notebook");
  const previous=existing&&state.notes.find(page=>!page.archivedAt&&state.sections.some(section=>section.notebookId===existing.id&&section.id===page.sectionId));
  if(previous&&existing)return {state,id:previous.id,bookId:existing.id,sectionId:previous.sectionId};
  const book=createNotebook(state,"Example study notebook",now);
  if(!book.id)return {state};
  const section=createNotebookSection(book.state,book.id,"Biology revision",now);
  if(!section.id)return {state};
  const start=createNotebookNote(section.state,section.id,"Cell biology",{href:"/gcse/biology/aqa/learning-checklist",title:"AQA GCSE Biology checklist"},now);
  if(!start.id)return {state};
  const microscopes=createNotebookSubpage(start.state,start.id,"Microscopy",undefined,now);
  if(!microscopes.id)return {state};
  const diffusion=createNotebookSubpage(microscopes.state,start.id,"Diffusion",undefined,now);
  if(!diffusion.id)return {state};
  const review=createNotebookNote(diffusion.state,section.id,"Review before the test",undefined,now);
  if(!review.id)return {state};
  const recall=addNotebookRecall([],"How do you work out magnification?","Divide image size by actual size, using the same units.",now).cards;
  const sources=withNotebookSource(
    withNotebookSource([],"/gcse/biology/aqa/question-bank","AQA Biology Question Bank"),
    "/gcse/biology/aqa/past-papers","AQA Biology Past Papers",
  );
  let next=updateNotebookNote(review.state,start.id,{tags:["cells","example"],favorite:true,sources,content:doc(
    paragraph(text("This is an example you can edit. The links open real pages in this notebook.")),
    title("What I want to remember"),
    paragraph(text("Use "),noteLink(microscopes.id,"Microscopy"),text(" to practise magnification and "),noteLink(diffusion.id,"Diffusion"),text(" to explain movement down a concentration gradient.")),
    title("Before the test"),
    paragraph(noteLink(review.id,"Review before the test"),text(" collects the things I want to try without notes.")),
  )},now);
  next=updateNotebookNote(next,microscopes.id,{tags:["practical","example"],recall,content:doc(
    title("Magnification"),
    paragraph(text("Convert the image size and actual size to the same units before dividing.")),
    paragraph(text("Compare this with "),noteLink(diffusion.id,"Diffusion"),text(" to practise explaining what you are measuring.")),
  )},now);
  next=updateNotebookNote(next,diffusion.id,{tags:["cells","example"],content:doc(
    title("A definition in my own words"),
    paragraph(text("Particles spread out from where the concentration is greater to where it is lower.")),
    paragraph(text("Back to the "),noteLink(start.id,"Cell biology"),text(" overview.")),
  )},now);
  next=updateNotebookNote(next,review.id,{tags:["example","review"],content:doc(
    title("Say it without looking"),
    paragraph(text("Write the magnification equation and check your units in "),noteLink(microscopes.id,"Microscopy"),text(".")),
    paragraph(text("Explain why the overall rate decreases as the concentration difference gets smaller in "),noteLink(diffusion.id,"Diffusion"),text(".")),
  )},now);
  return {state:next,id:start.id,bookId:book.id,sectionId:section.id};
}
