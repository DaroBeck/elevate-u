import type { PracticeSession } from "./questionPracticeSessions";
import type { NotebookState } from "./notebook";
import { notebookContentText } from "./notebook";
import type { BankQuestionRef } from "./questionBankIndex";

/** Compare only submitted attempts at the same exact question and mark maximum.
 * Repeat self-marking of a single attempt is not another sitting. */
export function revisionComparisons(sessions:readonly PracticeSession[], ids:readonly string[], rows:ReadonlyMap<string,BankQuestionRef>, allowed:ReadonlySet<string>) {
  const selected=new Set(ids);
  const records=new Map<string,Map<string,PracticeSession>>();
  for(const s of sessions) {
    if(s.submittedAt===undefined)continue;
    for(const id of s.ids) {
      if(!selected.has(id)||!allowed.has(id))continue;
      const q=rows.get(id),mark=s.marks[id];
      if(!q||mark?.max!==q.marks||(s.maxMarks?.[id]!==undefined&&s.maxMarks[id]!==q.marks))continue;
      const history=records.get(id)??new Map<string,PracticeSession>();
      if(!history.has(s.attemptId)||history.get(s.attemptId)!.savedAt<s.savedAt)history.set(s.attemptId,s);
      records.set(id,history);
    }
  }
  return ids.flatMap(id=>{
    const history=[...(records.get(id)?.values()??[])].sort((a,b)=>a.submittedAt!-b.submittedAt!||a.attemptId.localeCompare(b.attemptId));
    return history.length>=2?[{id,first:history[0],latest:history[history.length-1],attempts:history.length}]:[];
  });
}
/** An authored Correction Desk note is separate from a later marked attempt. */
export function exactNotebookCorrection(state:NotebookState,course:string,id:string) {
  const href=course+"/question-bank?"+new URLSearchParams({item:id});
  for(const note of state.notes.filter(n=>n.archivedAt===null&&n.resource?.href===href&&n.captureId&&n.tags.includes("correction desk")).sort((a,b)=>b.updatedAt-a.updatedAt)){
    const table=note.content.content?.find(n=>n.type==="table");
    const headers=table?.content?.[0]?.content?.map(notebookContentText);
    const cells=table?.content?.[1]?.content?.map(notebookContentText);
    if(headers?.join("|")==="My original answer|Why I lost marks|My corrected answer"&&cells?.length===3&&cells[2].trim()){
      return {id:note.id,original:cells[0],reason:cells[1],corrected:cells[2],updatedAt:note.updatedAt};
    }
  }
}
