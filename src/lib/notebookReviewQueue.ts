import type { NotebookNote } from "./notebook";
import type { NotebookRecallCard } from "./notebookRecall";

export const notebookReviewSessionLimit = 12;
export type NotebookReviewFilter = { id: string; label: string; noteIds: readonly string[] };
export type NotebookReviewRef = {noteId:string; cardId:string; dueAt:number;createdAt:number};
export const notebookReviewKey = ({noteId,cardId}:Pick<NotebookReviewRef,"noteId"|"cardId">)=>noteId+":"+cardId;
type QueueNote = Pick<NotebookNote,"id"|"archivedAt"|"recall">;

export function notebookDueReviewRefs(notes:readonly QueueNote[],now:number,noteIds?:ReadonlySet<string>,omit?:ReadonlySet<string>):NotebookReviewRef[]{
  const result:NotebookReviewRef[]=[];
  const seen=new Set<string>();
  for(const note of notes){
    if(note.archivedAt!==null||(noteIds&&!noteIds.has(note.id)))continue;
    for(const card of note.recall??[]){
      if(!Number.isFinite(card.dueAt)||card.dueAt>now)continue;
      const ref={noteId:note.id,cardId:card.id,dueAt:card.dueAt,createdAt:card.createdAt};
      const key=notebookReviewKey(ref);
      if(seen.has(key)||omit?.has(key))continue;
      seen.add(key);
      result.push(ref);
    }
  }
  return result.sort((a,b)=>a.dueAt-b.dueAt||a.createdAt-b.createdAt||a.noteId.localeCompare(b.noteId)||a.cardId.localeCompare(b.cardId));
}

export function notebookReviewBatch(refs:readonly NotebookReviewRef[]){
  return refs.slice(0,notebookReviewSessionLimit);
}

export function resolveNotebookReviewCard(note:NotebookNote|undefined,ref:NotebookReviewRef,now:number):NotebookRecallCard|undefined {
  if(!note||note.id!==ref.noteId||note.archivedAt!==null)return;
  const card=note.recall?.find(item=>item.id===ref.cardId);
  // A deleted or externally rescheduled card does not get a second rating.
  return card&&card.dueAt===ref.dueAt&&card.dueAt<=now?card:undefined;
}
