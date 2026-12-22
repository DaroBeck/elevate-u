import type { Mistake } from "./studyWorkspace";
import { exactMistakeKey } from "./savedRevision";

/** Categories are chosen by students. Free text is never classified automatically. */
export const mistakeReasons = ["Didn’t know it","Misread the question","Careless slip","Missed a key word","Ran out of time","Calculation error","Missing units","Wrong command word","Incomplete explanation"] as const;
export type MistakeReason=typeof mistakeReasons[number];
function explicitReasons(notes:string) {
  // Older PaperReviewDialog saved an explicit selected reason followed by ": ".
  // Match only that known historical form prefix, not words embedded in prose.
  const legacy=["Knowledge gap","Ran out of time","Misread the question"] as const;
  const selected=new Set<MistakeReason>();
  for(const line of notes.split(/\r?\n/).map(s=>s.trim())) {
    const reason=mistakeReasons.find(r=>r===line);
    if(reason)selected.add(reason);
    const former=legacy.find(r=>line===r||line.startsWith(r+": "));
    if(former)selected.add(former==="Knowledge gap"?"Didn’t know it":former);
  }
  return selected;
}
export function mistakePatternSummary(mistakes:readonly Mistake[]) {
  const rows=new Map<string,Set<MistakeReason>>();
  for(const m of mistakes) {
    const key=exactMistakeKey(m)??"note:"+m.id;
    const row=rows.get(key)??new Set<MistakeReason>();
    for(const reason of explicitReasons(m.notes))row.add(reason);
    rows.set(key,row);
  }
  return {total:rows.size,rated:[...rows.values()].filter(r=>r.size>0).length,reasons:mistakeReasons.map(reason=>({reason,count:[...rows.values()].filter(r=>r.has(reason)).length})).filter(r=>r.count>0).sort((a,b)=>b.count-a.count||a.reason.localeCompare(b.reason))};
}
export function hasMistakeReason(mistakes:readonly Pick<Mistake,"notes">[],reason:MistakeReason) {
  return mistakes.some(m=>explicitReasons(m.notes).has(reason));
}
