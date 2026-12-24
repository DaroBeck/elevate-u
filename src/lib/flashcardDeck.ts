import type {NotebookRecallCard} from "./notebookRecall";
export type FlashcardFilter="all"|"due"|"new"|"learning"|"review"|"marked"|"suspended"|"difficult";
export function matchesFlashcard(card:NotebookRecallCard,filter:FlashcardFilter,query:string,tag:string,now:number){
  if(tag&&!card.tags?.includes(tag))return false;
  const needle=query.trim().toLocaleLowerCase();
  if(needle&&![card.prompt,card.answer,...card.tags??[]].some(text=>text.toLocaleLowerCase().includes(needle)))return false;
  if(filter==="all")return true;
  if(filter==="suspended")return !!card.suspended;
  if(filter==="marked")return !!card.marked;
  if(card.suspended)return false;
  if(filter==="due")return card.dueAt<=now;
  if(filter==="new")return card.attempts===0;
  if(filter==="learning")return card.schedule?.phase==="learning"||card.schedule?.phase==="relearning";
  if(filter==="review")return card.schedule?card.schedule.phase==="review":card.attempts>0;
  return (card.schedule?.lapses??0)>=3||card.lastRating==="again"||card.lastRating==="hard";
}
export function flashcardDeckStats(cards:readonly NotebookRecallCard[],now:number){
  const active=cards.filter(card=>!card.suspended),start=new Date(now);start.setHours(0,0,0,0);
  const days=Array.from({length:7},(_,day)=>{const date=new Date(start);date.setDate(start.getDate()+day);return date.getTime();});
  const tomorrow=new Date(start);tomorrow.setDate(start.getDate()+7);
  const ends=[...days.slice(1),tomorrow.getTime()];
  const workload=days.map((date,i)=>({date,count:active.filter(card=>card.dueAt<ends[i]&&(i===0||card.dueAt>=date)).length}));
  const history=cards.flatMap(card=>card.schedule?.history??[]);
  return {total:cards.length,active:active.length,due:active.filter(card=>card.dueAt<=now).length,
    newCards:active.filter(card=>card.attempts===0).length,learning:active.filter(card=>card.schedule?.phase==="learning"||card.schedule?.phase==="relearning").length,
    review:active.filter(card=>card.schedule?.phase==="review"||!card.schedule&&card.attempts>0).length,suspended:cards.length-active.length,
    reviewedToday:history.filter(row=>row.at>=days[0]&&row.at<=now).length,workload};
}
