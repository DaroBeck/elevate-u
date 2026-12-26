import type { NotebookNote } from "./notebook";
import type { NotebookRecallCard } from "./notebookRecall";

export const notebookReviewSessionLimit = 12;
export type NotebookReviewFilter = { id: string; label: string; noteIds: readonly string[] };
export type NotebookReviewRef = {noteId:string; cardId:string; dueAt:number;createdAt:number;version?:string};
export const notebookReviewKey = ({noteId,cardId}:Pick<NotebookReviewRef,"noteId"|"cardId">)=>noteId+":"+cardId;
// Numeric content/review signature avoids keeping answer text in queue references.
const signature=(card:NotebookRecallCard)=>{
  const raw=JSON.stringify([card.prompt,card.answer,card.attempts,card.lastReviewedAt,card.lastRating,card.schedule,card.suspended]);
  let hash=2166136261;for(let i=0;i<raw.length;i++){hash^=raw.charCodeAt(i);hash=Math.imul(hash,16777619);}
  return (hash>>>0).toString(36);
};
type QueueNote = Pick<NotebookNote,"id"|"archivedAt"|"recall">;

export function notebookDueReviewRefs(notes:readonly QueueNote[],now:number,noteIds?:ReadonlySet<string>,omit?:ReadonlySet<string>,includeFuture=false):NotebookReviewRef[]{
  const result:NotebookReviewRef[]=[];
  const seen=new Set<string>();
  for(const note of notes){
    if(note.archivedAt!==null||(noteIds&&!noteIds.has(note.id)))continue;
    for(const card of note.recall??[]){
      if(card.suspended||!Number.isFinite(card.dueAt)||(!includeFuture&&card.dueAt>now))continue;
      const ref={noteId:note.id,cardId:card.id,dueAt:card.dueAt,createdAt:card.createdAt,version:signature(card)};
      const key=notebookReviewKey(ref);
      if(seen.has(key)||omit?.has(key))continue;
      seen.add(key);
      result.push(ref);
    }
  }
  return result.sort((a,b)=>a.dueAt-b.dueAt||a.createdAt-b.createdAt||a.noteId.localeCompare(b.noteId)||a.cardId.localeCompare(b.cardId));
}

export function notebookReviewBatch(refs:readonly NotebookReviewRef[],limit=notebookReviewSessionLimit){
  return refs.slice(0,Math.max(1,Math.min(60,Math.floor(limit)||notebookReviewSessionLimit)));
}

/** Existing learning cards and due reviewed cards precede unseen material.
 * The cap is per round, not a hidden daily quota. */
export function selectFlashcardBatch(notes:readonly QueueNote[],refs:readonly NotebookReviewRef[],limit:number,newLimit:number,mode:"due"|"cram"){
  if(mode==="cram")return notebookReviewBatch(refs,limit);
  const byId=new Map(notes.map(n=>[n.id,n]));
  const seen:NotebookReviewRef[]=[],newCards:NotebookReviewRef[]=[];
  for(const ref of refs){
    const card=byId.get(ref.noteId)?.recall?.find(c=>c.id===ref.cardId);
    if(!card||card.suspended)continue;
    (card.attempts===0?newCards:seen).push(ref);
  }
  return notebookReviewBatch([...seen,...newCards.slice(0,Math.max(0,Math.min(60,Math.floor(newLimit)||0)))],limit);
}

export function resolveNotebookReviewCard(note:NotebookNote|undefined,ref:NotebookReviewRef,now:number,includeFuture=false):NotebookRecallCard|undefined {
  if(!note||note.id!==ref.noteId||note.archivedAt!==null)return;
  const card=note.recall?.find(item=>item.id===ref.cardId);
  // A deleted or externally rescheduled card does not get a second rating.
  return card&&!card.suspended&&card.dueAt===ref.dueAt&&(!ref.version||ref.version===signature(card))&&(includeFuture||card.dueAt<=now)?card:undefined;
}
