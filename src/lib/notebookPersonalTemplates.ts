import {createNotebookNote,createNotebookSection,updateNotebookNote,type NotebookState} from "./notebook";

export function isPersonalNotebookTemplate(tags:readonly string[]){
  return tags.some(value=>value.trim().toLocaleLowerCase()==="template");
}

export function savePersonalNotebookTemplate(state:NotebookState,noteId:string,title:string,now=Date.now()){
  const note=state.notes.find(p=>p.id===noteId&&p.archivedAt===null);
  const sourceSection=state.sections.find(section=>section.id===note?.sectionId);
  if(!note||!sourceSection||!title.trim())return {state};
  let next=state;
  let sectionId=state.sections.find(section=>section.notebookId===sourceSection.notebookId&&section.title==="Reusable templates")?.id;
  if(!sectionId){
    const section=createNotebookSection(state,sourceSection.notebookId,"Reusable templates",now);
    if(!section.id)return {state};
    next=section.state;sectionId=section.id;
  }
  const page=createNotebookNote(next,sectionId,title,undefined,now);
  if(!page.id)return {state};
  return {state:updateNotebookNote(page.state,page.id,{content:note.content,tags:["template"],links:note.links},now),id:page.id,sectionId};
}
