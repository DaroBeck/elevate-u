import { parseStudy, type Mistake, type StudySubject } from "./studyWorkspace";

export const syncKind = (kind:unknown): kind is SyncKind => kind==="subject" || kind==="mistake" || kind==="completion";
export type SyncKind = "subject"|"mistake"|"completion";
export type SyncedCompletion = { automaticAt?:number; manual?:{done:boolean;at:number} };
export type ProgressValue = StudySubject|Mistake|SyncedCompletion;
export type ProgressItem = { kind:SyncKind; itemKey:string; value:ProgressValue|null };
export type CloudItem = ProgressItem & {revision:number};
export type ProgressChange = ProgressItem & {revision:number};
export const recordKey = (row:Pick<ProgressItem,"kind"|"itemKey">) => row.kind+":"+row.itemKey;
export const syncedArchive=/^(gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
export const paperItemKey=(archive:string,paper:string)=>archive+"|"+paper;
export function splitPaperItem(key:string) {
  const i=key.indexOf("|");const archive=key.slice(0,i), paper=key.slice(i+1);
  return i>0&&syncedArchive.test(archive)&&paper.length>0&&paper.length<650&&!/[\u0000-\u001f\u007f]/.test(paper) ? {archive,paper} : null;
}
const validRevision=(n:unknown): n is number=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<2147480000;
const stamp=(n:unknown): n is number=>typeof n==="number"&&Number.isFinite(n)&&n>0&&n<4_102_444_800_000;
export function parseProgressChange(value:unknown):ProgressChange|null {
  if(!value||typeof value!=="object"||Array.isArray(value)) return null;
  const {kind,itemKey,revision,value:raw}=value as Record<string,unknown>;
  if(!syncKind(kind)||typeof itemKey!=="string"||!validRevision(revision)) return null;
  if(kind==="subject"&&(!itemKey.startsWith("/")||!syncedArchive.test(itemKey.slice(1))||itemKey.length>210)) return null;
  if(kind==="mistake"&&!/^[a-zA-Z0-9-]{1,80}$/.test(itemKey)) return null;
  if(kind==="completion"&&!splitPaperItem(itemKey)) return null;
  if(raw===null) return {kind,itemKey,revision,value:null};
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  if(kind==="subject") {
    const [subject]=parseStudy(JSON.stringify({subjects:[raw]})).subjects;
    return subject?.path===itemKey?{kind,itemKey,revision,value:subject}:null;
  }
  if(kind==="mistake"){
    const [mistake]=parseStudy(JSON.stringify({mistakes:[raw]})).mistakes;
    return mistake?.id===itemKey?{kind,itemKey,revision,value:mistake}:null;
  }
  const x=raw as SyncedCompletion;
  const automaticAt=stamp(x.automaticAt)?x.automaticAt:undefined;
  const manual=x.manual&&typeof x.manual.done==="boolean"&&stamp(x.manual.at)?{done:x.manual.done,at:x.manual.at}:undefined;
  return automaticAt||manual?{kind,itemKey,revision,value:{automaticAt,manual}}:null;
}
export const sameProgress=(a:unknown,b:unknown)=>JSON.stringify(a??null)===JSON.stringify(b??null);
export function pendingProgress(local:Map<string,ProgressItem>,baseline:Map<string,CloudItem>):ProgressChange[]{
  const ids=new Set([...local.keys(),...baseline.keys()]);
  const edits:ProgressChange[]=[];
  for(const id of ids){
    const here=local.get(id), before=baseline.get(id);
    if(!sameProgress(here?.value,before?.value)){
      const record=here??before;if(!record)continue;
      edits.push({kind:record.kind,itemKey:record.itemKey,revision:before?.revision??0,value:here?.value??null});
    }
  }
  return edits;
}
