import type { BankOutline, BankTopic } from "./questionBank";
import type { ChecklistExtras } from "./checklistOutlines";
import type { BankQuestionScore } from "./questionBankMarks";
import type { StudySubjectDefaults } from "./studySubjectDefaults";

export type ReadinessOutline = { id: string; label: string; rows: string[] };
export type ReadinessMetadata = {
  outlines: ReadinessOutline[];
  questions: { id:string; marks:number; tier?:string; format?:string; code?:string; label?:string; qualification?:string }[];
  papers: { key:string; tier:string; format?:string; code?:string; label?:string; qualification?:string }[];
};
export function readinessOutlines(outlines: readonly BankOutline[], extras: ChecklistExtras):ReadinessOutline[] {
  const ids=(topic:BankTopic, parent:string[]):string[]=>{
    const path=[...parent,topic.id], id=JSON.stringify(path);
    return [id,...(topic.children??[]).flatMap(child=>ids(child,path)),...(extras[id]??[]).map(skill=>skill.id)];
  };
  return outlines.map(outline=>({id:outline.id,label:outline.label,rows:[...new Set(outline.groups.flatMap(group=>group.topics.flatMap(topic=>ids(topic,[outline.id,group.id]))))]})).filter(o=>o.rows.length);
}
export function selectReadinessOutline(outlines:readonly ReadinessOutline[], defaults?:StudySubjectDefaults) {
  if(outlines.length===1)return outlines[0];
  if(!defaults)return;
  const choices=[defaults.specCode,defaults.format,defaults.tier].filter(Boolean).map(x=>x!.toLowerCase());
  const match=outlines.filter(o=>choices.some(choice=>o.id.toLowerCase()===choice||o.label.toLowerCase().split(/[^a-z0-9-]+/).includes(choice)));
  return match.length===1?match[0]:undefined;
}
export function readinessConfidence(outline:ReadinessOutline|undefined, raw: unknown) {
  if(!outline)return;
  const ratings=raw&&typeof raw==="object"?raw as Record<string,unknown>:{};
  const counts={total:outline.rows.length,confident:0,learning:0,practice:0,unrated:0};
  for(const id of outline.rows){
    const rating=Object.hasOwn(ratings,id)?ratings[id]:undefined;
    if(rating==="confident"||rating==="learning"||rating==="practice")counts[rating]++;else counts.unrated++;
  }
  return counts;
}
const norm=(v?:string)=>v?.trim().toLowerCase();
function matches(tier:string|undefined,format:string|undefined,code:string|undefined,defaults?:StudySubjectDefaults){
  if(defaults?.specCode){
    const expected=defaults.specCode.toLowerCase().replace(/\s/g,"");
    const actual=code?.toLowerCase().replace(/\s/g,"");
    if(!actual||(actual!==expected&&!actual.startsWith(expected+"/")))return false;
  }
  if(defaults?.tier&&norm(tier)!==norm(defaults.tier))return false;
  if(defaults?.format&&norm(format)!==norm(defaults.format))return false;
  return true;
}
export function readinessRecentQuestions(questions:ReadinessMetadata["questions"], scores:Readonly<Record<string,BankQuestionScore>>, now:number,defaults?:StudySubjectDefaults){
  const eligible=questions.filter(q=>matches(q.tier,q.format,q.code,defaults));
  const dated=eligible.flatMap(q=>{
    const s=scores[q.id];
    return s&&s.max===q.marks&&s.at&&s.at>=now-30*864e5&&s.at<=now&&s.awarded>=0&&s.awarded<=s.max?[s]:[];
  });
  return {available:eligible.length,marked:dated.length,awarded:dated.reduce((n,s)=>n+s.awarded,0),max:dated.reduce((n,s)=>n+s.max,0)};
}
export function readinessTimedPapers(papers:ReadinessMetadata["papers"],read:(key:string)=>unknown,completed:unknown,now:number,defaults?:StudySubjectDefaults,requireScopedEvidence=false, accountCompletion?:(key:string)=>boolean){
  const eligible=papers.filter(p=>matches(p.tier,p.format,p.code,defaults));
  const records=completed&&typeof completed==="object"?completed as Record<string,{automaticAt?:unknown}>:{};
  let count=0;
  for(const p of eligible){
    if(accountCompletion?.(p.key)){count++;continue;}
    const a=read(p.key) as {mode?:unknown;finishedAt?:unknown;endsAt?:unknown;pausedMs?:unknown;startedAt?:unknown;totalSeconds?:unknown}|null;
    if(!a||a.mode!=="timed"||typeof a.startedAt!=="number"||a.startedAt<=0||typeof a.totalSeconds!=="number"||a.totalSeconds<=0)continue;
    const finish=typeof a.finishedAt==="number"&&a.finishedAt>0?a.finishedAt:typeof a.endsAt==="number"&&a.pausedMs===undefined?a.endsAt:0;
    if(finish<a.startedAt||finish>now)continue;
    if(requireScopedEvidence&&records[p.key]?.automaticAt!==finish)continue;
    count++;
  }
  return {available:eligible.length,completed:count};
}

const timedKey=(owner:string,archive:string,key:string)=>"elevateu:readiness-timed:v1:"+encodeURIComponent(owner)+":"+encodeURIComponent(archive)+":"+encodeURIComponent(key);
type TimedStore=Pick<Storage,"getItem"|"setItem">;
export function recordReadinessTimedStart(store:TimedStore,owner:string,archive:string,key:string,start:number){
  try{
    const k=timedKey(owner,archive,key),prev=JSON.parse(store.getItem(k)??"{}");
    store.setItem(k,JSON.stringify({start,completed:prev.completed}));
  }catch{/* optional device storage */}
}
export function ownsReadinessTimedStart(store:Pick<Storage,"getItem">,owner:string,archive:string,key:string,start:number|undefined){
  if(!start)return false;
  try{return JSON.parse(store.getItem(timedKey(owner,archive,key))??"{}").start===start;}catch{return false;}
}
export function recordReadinessTimedFinish(store:TimedStore,owner:string,archive:string,key:string,start:number|undefined,finish:number){
  try{
    const k=timedKey(owner,archive,key),prev=JSON.parse(store.getItem(k)??"{}");
    if(start&&prev.start===start&&finish>=start)store.setItem(k,JSON.stringify({...prev,completed:finish}));
  }catch{/* optional device storage */}
}
export function hasReadinessTimedCompletion(store:Pick<Storage,"getItem">,owner:string,archive:string,key:string,now:number){
  try{const d=JSON.parse(store.getItem(timedKey(owner,archive,key))??"{}");return typeof d.completed==="number"&&d.completed>0&&d.completed<=now;}catch{return false;}
}

type ComponentSource = { code?:string; tier?:string; format?:string; qualification?:string; label?:string };
/** Do not merge variants, optional modules, AS/A Level or missing/known codes. */
export function readinessComponentKey(source:ComponentSource) {
  const code=source.code?.trim().replace(/\s+/g,"").toUpperCase();
  const label=source.label?.trim();
  if(!code&&!label)return;
  return JSON.stringify([code??"",code?"":label?.toLowerCase(),norm(source.tier)??"",norm(source.format)??"",norm(source.qualification)??""]);
}
export function readinessComponents(metadata:ReadinessMetadata, scores:Readonly<Record<string,BankQuestionScore>>, completed:(paper:ReadinessMetadata["papers"][number])=>boolean,now:number,defaults?:StudySubjectDefaults) {
  type Group={key:string;label:string;code?:string;tier?:string;format?:string;qualification?:string;questions:ReadinessMetadata["questions"];papers:ReadinessMetadata["papers"]};
  const groups=new Map<string,Group>();
  const add=(source:ComponentSource)=>{
    if(!matches(source.tier,source.format,source.code,defaults))return;
    const key=readinessComponentKey(source);
    if(!key)return;
    let group=groups.get(key);
    if(!group){group={key,label:source.label??source.code??"Component",code:source.code,tier:source.tier,format:source.format,qualification:source.qualification,questions:[],papers:[]};groups.set(key,group);}
    return group;
  };
  for(const q of metadata.questions)add(q)?.questions.push(q);
  for(const p of metadata.papers)add(p)?.papers.push(p);
  return [...groups.values()].map(g=>({...g,recent:readinessRecentQuestions(g.questions,scores,now),timed:{available:new Set(g.papers.map(p=>p.key)).size,completed:new Set(g.papers.filter(completed).map(p=>p.key)).size}}))
    .sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true})||(a.code??"").localeCompare(b.code??"",undefined,{numeric:true})||a.key.localeCompare(b.key));
}
