import {sanitizeFlashcardSchedule,scheduleFlashcardReview,validFlashcardRating,type FlashcardRating,type FlashcardSchedule} from "./flashcardScheduler";
export const notebookRecallLimit=150;
export const notebookPromptLimit=400;
export const notebookAnswerLimit=2800;
const day=86_400_000, lastDate=253_402_300_799_999;
const intervals=[1,3,7,14,30,60,120];
export type NotebookRecallRating=FlashcardRating;
export type NotebookRecallCard={id:string; prompt:string;answer:string;createdAt:number;dueAt:number;step:number;attempts:number;lastReviewedAt?:number;lastRating?:NotebookRecallRating;personal?:true;suspended?:true;marked?:true;tags?:string[];schedule?:FlashcardSchedule};
const integer=(value:unknown,max:number)=>typeof value==="number"&&Number.isSafeInteger(value)&&value>=0&&value<=max?value:undefined;
const trim=(value:unknown,max:number)=>typeof value==="string"?value.replace(/\u0000/g,"").trim().slice(0,max):"";
export function cleanCardTags(value:unknown):string[]{
  const list=Array.isArray(value)?value:typeof value==="string"?value.split(","):[];
  return [...new Set(list.filter((v):v is string=>typeof v==="string").map(v=>v.trim().replace(/\s+/g," ").slice(0,40)).filter(Boolean))].slice(0,12);
}

export function sanitizeNotebookRecall(value:unknown):NotebookRecallCard[]{
  if(!Array.isArray(value))return [];
  const seen=new Set<string>(), result:NotebookRecallCard[]=[];
  for(const row of value.slice(0,notebookRecallLimit)){
    if(typeof row!=="object"||!row||typeof row.id!=="string"||!/^[\w-]{1,100}$/.test(row.id)||seen.has(row.id))continue;
    const prompt=trim(row.prompt,notebookPromptLimit),answer=trim(row.answer,notebookAnswerLimit);
    const createdAt=integer(row.createdAt,lastDate),dueAt=integer(row.dueAt,lastDate);
    if(!prompt||!answer||createdAt===undefined||dueAt===undefined)continue;
    const lastReviewedAt=integer(row.lastReviewedAt,lastDate);
    const schedule=sanitizeFlashcardSchedule(row.schedule),tags=cleanCardTags(row.tags);
    result.push({id:row.id,prompt,answer,createdAt,dueAt,step:integer(row.step,intervals.length)??0,
      attempts:integer(row.attempts,10_000)??0,...(row.personal===true&&{personal:true as const}),...(lastReviewedAt!==undefined&&{lastReviewedAt}),...(validFlashcardRating(row.lastRating)&&{lastRating:row.lastRating}),...(schedule&&{schedule}),...(row.suspended===true&&{suspended:true as const}),...(row.marked===true&&{marked:true as const}),...(tags.length&&{tags})});
    seen.add(row.id);
  }
  return result;
}

export function addNotebookRecall(cards:NotebookRecallCard[],prompt:string,answer:string,now=Date.now(),id:string=globalThis.crypto.randomUUID()){
  if(cards.length>=notebookRecallLimit)return {cards,error:"This page has reached its study-card limit."};
  const values={prompt:trim(prompt,notebookPromptLimit),answer:trim(answer,notebookAnswerLimit)};
  if(!values.prompt||!values.answer)return {cards,error:"Enter a question and an answer."};
  if(cards.some(card=>card.prompt.toLocaleLowerCase()===values.prompt.toLocaleLowerCase()&&card.answer===values.answer))return {cards,error:"This study card already exists."};
  const item:NotebookRecallCard={id,...values,createdAt:now,dueAt:now,step:0,attempts:0};
  return {cards:[...cards,item],card:item};
}

export function editNotebookRecall(card:NotebookRecallCard,prompt:string,answer:string):NotebookRecallCard|undefined{
  const q=trim(prompt,notebookPromptLimit), a=trim(answer,notebookAnswerLimit);
  if(!q||!a)return;
  return {...card,prompt:q,answer:a};
}

export function rateNotebookRecall(card:NotebookRecallCard,value:NotebookRecallRating,now=Date.now()):NotebookRecallCard {
  if(card.schedule){
    const next=scheduleFlashcardReview(card.schedule,value,now,card.lastReviewedAt,card.dueAt);
    return {...card,...next,step:next.schedule.phase==="review"?Math.min(intervals.length,Math.max(1,intervals.findIndex(n=>n>=next.schedule.intervalDays)+1)):0,attempts:Math.min(10_000,card.attempts+1),lastReviewedAt:now,lastRating:value};
  }
  const step=value==="again"?0:value==="hard"?Math.max(0,card.step-1):Math.min(intervals.length,card.step+(value==="easy"?2:1));
  const elapsed=value==="again"?10*60_000:value==="hard"?day:intervals[Math.min(intervals.length-1,card.step+(value==="easy"?1:0))]*day;
  return {...card,step,dueAt:now+elapsed,attempts:Math.min(10_000,card.attempts+1),lastReviewedAt:now,lastRating:value};
}

export function orderNotebookRecall(cards:readonly NotebookRecallCard[],now:number,all=false){
  return cards.filter(card=>!card.suspended&&(all||card.dueAt<=now)).sort((a,b)=>a.dueAt-b.dueAt||a.createdAt-b.createdAt||a.id.localeCompare(b.id));
}

export function parseRecallPairs(text:string){
  const pairs:{prompt:string;answer:string}[]=[];
  let skipped=0;
  for(const line of text.slice(0,80_000).split(/\r?\n/)){
    if(!line.trim())continue;
    const match=/^(.+?)\s+::\s+(.+)$/.exec(line);
    if(!match||pairs.length>=notebookRecallLimit){skipped++;continue;}
    const prompt=trim(match[1],notebookPromptLimit),answer=trim(match[2],notebookAnswerLimit);
    if(prompt&&answer)pairs.push({prompt,answer});else skipped++;
  }
  return {pairs,skipped};
}

export function notebookRecallTsv(cards:readonly NotebookRecallCard[]) {
  const clean=(value:string)=>{
    const text=value.replace(/[\t\r\n]+/g," ").trim().replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    return /^[=+\-@]/.test(text)?"'"+text:text;
  };
  return cards.map(card=>clean(card.prompt)+"\t"+clean(card.answer)).join("\n")+"\n";
}

/** Only cards explicitly marked as original writing enter personal exports. */
export function personalFlashcardTsv(cards:readonly NotebookRecallCard[], protectHtml=true){
  const selected=cards.filter(card=>card.personal===true);
  if(protectHtml)return selected.length?notebookRecallTsv(selected):"";
  const plain=(value:string)=>value.replace(/[\t\r\n]+/g," ").trim().replace(/^[=+\-@]/u,"'$&");
  return selected.map(card=>plain(card.prompt)+"\t"+plain(card.answer)).join("\n");
}
