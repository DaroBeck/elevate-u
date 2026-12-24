import {
  createNotebookNote, notebookCoursePath, sanitizeNotebookContent, updateNotebookNote,
  type NotebookNote, type NotebookState,
} from "./notebook";
import { addNotebookRecall, rateNotebookRecall, type NotebookRecallCard, type NotebookRecallRating } from "./notebookRecall";
import { ensureNotebookSubjectShelf, notebookNoteCourses, notebookSubjectShelfTitle, type NotebookShelfSubject } from "./notebookSubjectShelves";
import { loadNotebook, saveNotebook } from "./notebookStorage";

export const methodIds = ["cornell", "recall", "spaced", "blurt", "exam", "interleave"] as const;
export type MethodId = typeof methodIds[number];
export type SelfCheck = "again" | "hard" | "remembered";
export const methodTitles: Record<MethodId, string> = {
  cornell: "Cornell notes", recall: "Active recall", spaced: "Spaced repetition",
  blurt: "Blurting", exam: "Exam practice", interleave: "Interleaved practice",
};
export const methodRatings: {value: SelfCheck; label:string; description:string}[] = [
  {value:"again",label:"Revisit",description:"I couldn't retrieve the key idea."},
  {value:"hard",label:"Partly there",description:"I got some of it but need another attempt."},
  {value:"remembered",label:"Got it",description:"I recalled the key idea without help."},
];

type StorageHandle = Pick<Storage,"getItem"|"setItem"|"removeItem">;
type Cue = {id:string; cue:string; notes:string; answer:string; revealed:boolean; rating?:SelfCheck};
export type InterleaveBlock = {id:string;subject:string;topic:string;minutes:number};
export type StudyMethodDraft = {
  id:string;subject:string;topic:string;cueRows:Cue[];summary:string;started:boolean;ownCards:boolean;
  prompt:string;reference:string;response:string;revealed:boolean;rating?:SelfCheck;
  blurtMinutes:number;blurtEndsAt:number;blurtDone:boolean;keyPoints:string;checked:number[];
  examMode:"timed"|"untimed"|"open";examGoal:string;examChecks:string[];reflection:string;
  blocks:InterleaveBlock[];rounds:number;
};
export type StudyMethodDrafts = Partial<Record<MethodId, StudyMethodDraft>>;
const idPattern=/^[a-zA-Z0-9_-]{1,100}$/;
const int=(n:unknown,min:number,max:number,fallback:number)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=min&&n<=max?n:fallback;
const str=(value:unknown,max:number)=>typeof value==="string"?value.replace(/\u0000/g,"").slice(0,max):"";
const safeId=(value:unknown)=>typeof value==="string"&&idPattern.test(value)?value:"";
const asRecord=(value:unknown):Record<string,unknown>=>value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{};
const subject=(value:unknown)=>notebookCoursePath(value)??"";
const selfCheck=(value:unknown):SelfCheck|undefined=>methodRatings.find(item=>item.value===value)?.value;
export const blankCue=(id="cue-1"):Cue=>({id,cue:"",notes:"",answer:"",revealed:false});
export const blankBlock=(id="block-1"):InterleaveBlock=>({id,subject:"",topic:"",minutes:15});
export const emptyMethodDraft=():StudyMethodDraft=>({
  id:"",subject:"",topic:"",cueRows:[blankCue()],summary:"",started:false,ownCards:false,prompt:"",reference:"",response:"",revealed:false,
  blurtMinutes:5,blurtEndsAt:0,blurtDone:false,keyPoints:"",checked:[],examMode:"timed",examGoal:"",examChecks:[],reflection:"",
  blocks:[blankBlock(),blankBlock("block-2")],rounds:1,
});
const draftKey=(owner:string)=>"elevateu:study-methods:v1:"+encodeURIComponent(owner);
export const STUDY_METHODS_EVENT="elevateu:study-methods";
export function parseMethodDraft(value:unknown):StudyMethodDraft {
  const v=asRecord(value),defaults=emptyMethodDraft();
  const seenCues=new Set<string>();
  const cueRows=(Array.isArray(v.cueRows)?v.cueRows:[]).slice(0,16).flatMap(value=>{
    const item=asRecord(value),id=safeId(item.id);if(!id||seenCues.has(id))return [];
    seenCues.add(id);
    const revealed=item.revealed===true;
    return [{id,cue:str(item.cue,400),notes:str(item.notes,2800),answer:str(item.answer,3600),revealed,
      ...(selfCheck(item.rating)?{rating:selfCheck(item.rating)}:{})} satisfies Cue];
  });
  const seenBlocks=new Set<string>();
  const blocks=(Array.isArray(v.blocks)?v.blocks:[]).slice(0,6).flatMap(value=>{
    const item=asRecord(value),id=safeId(item.id);if(!id||seenBlocks.has(id))return [];
    seenBlocks.add(id);
    return [{id,subject:subject(item.subject),topic:str(item.topic,80),minutes:int(item.minutes,5,60,15)}];
  });
  const examChecks=(Array.isArray(v.examChecks)?v.examChecks:[]).filter((x):x is string=>typeof x==="string"&&["prepare","attempt","mark","fix"].includes(x));
  const points=str(v.keyPoints,6000).split(/\r?\n/u).map(x=>x.trim()).filter(Boolean).slice(0,50);
  const checked=(Array.isArray(v.checked)?v.checked:[]).filter((x):x is number=>typeof x==="number"&&Number.isInteger(x)&&x>=0&&x<points.length);
  const revealed=v.revealed===true;
  return {id:safeId(v.id),subject:subject(v.subject),topic:str(v.topic,120),cueRows:cueRows.length?cueRows:defaults.cueRows,
    summary:str(v.summary,6000),started:v.started===true,ownCards:v.ownCards===true,
    prompt:str(v.prompt,400),reference:str(v.reference,2800),response:str(v.response,12000),revealed,...(selfCheck(v.rating)?{rating:selfCheck(v.rating)}:{}),
    blurtMinutes:[3,5,10].includes(Number(v.blurtMinutes))?Number(v.blurtMinutes):5,
    blurtEndsAt:int(v.blurtEndsAt,0,8.64e15,0),blurtDone:v.blurtDone===true,keyPoints:str(v.keyPoints,6000),checked:[...new Set(checked)],examMode:v.examMode==="untimed"?"untimed":v.examMode==="open"?"open":"timed",
    examGoal:str(v.examGoal,120),examChecks:[...new Set(examChecks)],reflection:str(v.reflection,6000),blocks:blocks.length>=2?blocks:defaults.blocks,rounds:int(v.rounds,1,3,1)};
}
export function parseMethodDrafts(raw:string):StudyMethodDrafts|undefined {
  if(raw==="")return {};
  if(raw.length>600_000)return;
  try{
    const value:unknown=JSON.parse(raw);
    if(!value||typeof value!=="object"||Array.isArray(value))return;
    return Object.fromEntries(methodIds.filter(id=>Object.hasOwn(value,id)).map(id=>[id,parseMethodDraft((value as Record<string,unknown>)[id])]));
  }catch{return;}
}
export function readMethodDrafts(owner:string,store?:StorageHandle){
  if(!owner)return "";
  try{return (store??localStorage).getItem(draftKey(owner))??"";}catch{return "";}
}
export function keepMethodDraft(owner:string,method:MethodId,patch:Partial<StudyMethodDraft>,store?:StorageHandle) {
  if(!owner||!methodIds.includes(method))return false;
  try {
    const storage=store??localStorage, raw=storage.getItem(draftKey(owner))??"", drafts=parseMethodDrafts(raw);
    if(!drafts)return false;
    const next=parseMethodDraft({...emptyMethodDraft(),...drafts[method],...patch});
    const serialized=JSON.stringify({...drafts,[method]:next});
    if(serialized.length>600_000)return false;
    storage.setItem(draftKey(owner),serialized);
    if(!store&&typeof window!=="undefined")window.dispatchEvent(new Event(STUDY_METHODS_EVENT));
    return true;
  }catch{return false;}
}
export function resetMethodDraft(owner:string,method:MethodId,store?:StorageHandle) {
  if(!owner||!methodIds.includes(method))return false;
  try {
    const storage=store??localStorage, drafts=parseMethodDrafts(storage.getItem(draftKey(owner))??"");
    if(!drafts)return false;
    delete drafts[method];storage.setItem(draftKey(owner),JSON.stringify(drafts));
    if(!store&&typeof window!=="undefined")window.dispatchEvent(new Event(STUDY_METHODS_EVENT));
    return true;
  }catch{return false;}
}

export type MethodAuthoredInput = {id:string;method:MethodId;title:string;subject:string;sections:{heading:string;text:string}[];originalCards?:{prompt:string;answer:string}[]};
const paragraph=(text:string)=>({type:"paragraph",...(text?{content:[{type:"text",text}]}:{})});
function nativeContent(sections:MethodAuthoredInput["sections"]){
  return sanitizeNotebookContent({type:"doc",content:sections.flatMap(section=>{
    const heading=section.heading.trim().slice(0,200);
    return [...(heading?[{type:"heading",attrs:{level:2},content:[{type:"text",text:heading}]}]:[]),
      ...section.text.replace(/\r\n?/g,"\n").split("\n").map(paragraph)];
  })});
}
type MethodNotebookResult={ok:true;noteId:string;cards:number;captureId:string}|{ok:false;error:string};
export function saveMethodNotebook(scope:string, input:MethodAuthoredInput, subjects:readonly NotebookShelfSubject[], storage?:StorageHandle, now=Date.now()):MethodNotebookResult {
  if(!scope||!safeId(input.id)||!methodIds.includes(input.method)||input.sections.length>80||
    !input.sections.some(s=>s.text.trim())||input.sections.some(s=>s.text.length>24000))return {ok:false,error:"Enter some of your own study work first."};
  const selected=input.subject?subjects.find(item=>item.path===input.subject&&notebookCoursePath(item.path)):undefined;
  if(input.subject&&!selected)return {ok:false,error:"This course is no longer on your desk. Pick General or another saved course."};
  const content=nativeContent(input.sections);
  if(!content)return {ok:false,error:"These notes are too long or invalid. Your draft has not changed."};
  const loaded=loadNotebook(scope,storage);
  if(!loaded.ok)return loaded;
  const title=(methodTitles[input.method]+" · "+(input.title.trim().replace(/\s+/gu," ")||"Study session")).slice(0,160);
  let cards:NotebookRecallCard[]=[];
  for(const row of input.originalCards??[]){
    if(!row.prompt.trim()||!row.answer.trim())continue;
    const result=addNotebookRecall(cards,row.prompt,row.answer,now);
    if(result.card)cards=result.cards.map(card=>({...card,personal:true as const}));
  }
  const resource=selected?{href:selected.path,title:notebookSubjectShelfTitle(selected)}:undefined;
  const previous=loaded.state.notes.find(note=>note.archivedAt===null&&note.captureId===input.id&&note.title===title&&note.resource?.href===resource?.href&&
    JSON.stringify(note.content)===JSON.stringify(content) );
  if(previous){
    let updated=previous.recall??[],made=0;
    for(const row of cards){
      if(updated.some(card=>card.personal===true&&card.prompt===row.prompt&&card.answer===row.answer))continue;
      const result=addNotebookRecall(updated,row.prompt,row.answer,now,row.id);
      if(result.card){updated=result.cards.map(card=>card.id===result.card?.id?{...card,personal:true as const}:card);made++;}
    }
    const available=cards.filter(row=>updated.some(card=>card.personal===true&&card.prompt===row.prompt&&card.answer===row.answer)).length;
    if(available!==cards.length)return {ok:false,error:"The existing page has matching non-personal cards or is full. Open its Study Cards to manage them; your saved note has not changed."};
    if(made){
      const state=updateNotebookNote(loaded.state,previous.id,{recall:updated},now);
      const saved=saveNotebook(state,scope,loaded.revision,storage);
      if(!saved.ok)return saved;
    }
    return {ok:true,noteId:previous.id,cards:available,captureId:input.id};
  }
  const shelf=ensureNotebookSubjectShelf(loaded.state,selected,now);
  if(!shelf.sectionId)return {ok:false,error:"My Notebook has no room for this shelf. Your draft has not changed."};
  const created=createNotebookNote(shelf.state,shelf.sectionId,title,resource,now);
  if(!created.id)return {ok:false,error:"My Notebook has reached its page limit. Your draft has not changed."};
  const captureId=loaded.state.notes.some(note=>note.captureId===input.id)?crypto.randomUUID():input.id;
  const next=updateNotebookNote(created.state,created.id,{content,captureId,tags:["study-method",input.method],recall:cards},now);
  const saved=saveNotebook(next,scope,loaded.revision,storage);
  return saved.ok?{ok:true,noteId:created.id,cards:cards.length,captureId}:saved;
}
export type MethodReviewRef={noteId:string;noteTitle:string;card:NotebookRecallCard};
export function methodReviewCards(state:NotebookState,course:string,now:number) {
  const rows:MethodReviewRef[]=[];
  for(const note of state.notes){
    if(note.archivedAt!==null)continue;
    const exact=state.sections.find(s=>s.id===note.sectionId)?.coursePath;
    if(course&&course!==exact&&!notebookNoteCourses(note).includes(course))continue;
    for(const card of note.recall??[]){
      if(card.personal!==true||card.suspended)continue;
      rows.push({noteId:note.id,noteTitle:note.title,card});
    }
  }
  rows.sort((a,b)=>a.card.dueAt-b.card.dueAt||a.card.createdAt-b.card.createdAt||a.card.id.localeCompare(b.card.id));
  return {all:rows,due:rows.filter(row=>row.card.dueAt<=now),next:rows.find(row=>row.card.dueAt>now)?.card.dueAt};
}
export function methodRateCard(scope:string,ref:MethodReviewRef,rating:NotebookRecallRating,storage?:StorageHandle,now=Date.now()) {
  if(!scope||!methodRatings.some(r=>r.value===rating))return {ok:false,error:"Invalid review rating."} as const;
  const loaded=loadNotebook(scope,storage);
  if(!loaded.ok)return loaded;
  const note:NotebookNote|undefined=loaded.state.notes.find(note=>note.id===ref.noteId&&note.archivedAt===null);
  const card=note?.recall?.find(card=>card.id===ref.card.id&&card.personal===true&&!card.suspended);
  if(!note||!card||card.prompt!==ref.card.prompt||card.answer!==ref.card.answer||card.attempts!==ref.card.attempts||card.dueAt!==ref.card.dueAt)return {ok:false,error:"That card changed in another tab. Reload the review before rating again."} as const;
  const nextCard=rateNotebookRecall(card,rating,now);
  const next=updateNotebookNote(loaded.state,note.id,{recall:note.recall!.map(c=>c.id===nextCard.id?nextCard:c)},now);
  const saved=saveNotebook(next,scope,loaded.revision,storage);
  return saved.ok?{ok:true,nextDue:nextCard.dueAt} as const:saved;
}

export function blurtKeyPoints(text:string){return text.split(/\r?\n/u).map(x=>x.trim()).filter(Boolean).slice(0,50);}
export const interleaveMinutes=(blocks:readonly InterleaveBlock[],rounds:number)=>blocks.reduce((sum,block)=>sum+block.minutes,0)*rounds;
export function interleavePlan(blocks:readonly InterleaveBlock[],rounds:number,subjects:readonly NotebookShelfSubject[]){
  if(blocks.length<2||blocks.length>6||!Number.isInteger(rounds)||rounds<1||rounds>3)return {ok:false,error:"Pick 2–6 topics and 1–3 cycles."} as const;
  const normalized=blocks.map(block=>({...block,topic:block.topic.trim().replace(/\s+/gu," ")}));
  if(normalized.some(block=>!block.topic||block.topic.length>80||block.subject&&!subjects.some(s=>s.path===block.subject)||!Number.isInteger(block.minutes)||block.minutes<5||block.minutes>60))
    return {ok:false,error:"Name every topic, select a saved course or General, and choose 5–60 minutes."} as const;
  if(new Set(normalized.map(b=>b.subject+"|"+b.topic.toLocaleLowerCase())).size!==normalized.length)
    return {ok:false,error:"Interleaving works best with distinct topics. Rename or remove a duplicate."} as const;
  return {ok:true,blocks:Array.from({length:rounds},(_,cycle)=>normalized.map((block,index)=>({...block,cycle:cycle+1,index:index+1,title:("Interleave "+(cycle+1)+"."+String(index+1)+" · "+block.topic).slice(0,100)}))).flat(),minutes:interleaveMinutes(normalized,rounds)} as const;
}
