import { createNotebook, createNotebookNote, createNotebookSection, isNotebookDay, updateNotebookNote, type NotebookState } from "./notebook";
import type {JSONContent} from "@tiptap/core";

export function localNotebookDay(now:Date){
  return String(now.getFullYear()).padStart(4,"0")+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
}

const heading=(text:string):JSONContent=>({type:"heading",attrs:{level:2},content:[{type:"text",text}]});
const paragraph=():JSONContent=>({type:"paragraph"});
export const dailyNotebookTemplate=():JSONContent=>({type:"doc",content:[
  heading("What I worked on"),paragraph(),
  heading("What clicked"),paragraph(),
  heading("Questions for later"),paragraph(),
  heading("One thing to do next"),paragraph(),
]});

export function getOrCreateNotebookDay(state:NotebookState,day:string,now=Date.now()){
  if(!isNotebookDay(day))return {state};
  const existing=state.notes.filter(page=>page.archivedAt===null&&page.dailyDate===day).sort((a,b)=>b.updatedAt-a.updatedAt)[0];
  if(existing)return {state,id:existing.id,sectionId:existing.sectionId,created:false};
  const last=state.notes.filter(page=>page.dailyDate).sort((a,b)=>b.updatedAt-a.updatedAt)[0];
  let next=state, sectionId=last?.sectionId??state.sections.find(section=>section.title==="Daily notes")?.id;
  if(!sectionId){
    let book=state.notebooks.find(n=>n.id==="study-notebook")?.id??state.notebooks[0]?.id;
    if(!book){const result=createNotebook(state,"Study notebook",now);next=result.state;book=result.id;}
    if(!book)return {state};
    const section=createNotebookSection(next,book,"Daily notes",now);
    if(!section.id)return {state};
    next=section.state;sectionId=section.id;
  }
  const date=new Date(day+"T12:00:00Z");
  const title=new Intl.DateTimeFormat("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(date);
  const page=createNotebookNote(next,sectionId,title,undefined,now);
  if(!page.id)return {state};
  return {state:updateNotebookNote(page.state,page.id,{content:dailyNotebookTemplate(),tags:["daily"],dailyDate:day},now),id:page.id,sectionId,created:true};
}
