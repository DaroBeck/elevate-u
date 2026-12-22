import { originalBank, type Original } from "./dailyChallengeBank";
import { getRolloutQuestionRefs } from "./questionBankRollout";
import { getQuestionBankPilot } from "./questionBankPilot";
import { checkBankChoices, type BankObjectiveKey } from "./questionBankMarks";
import { officialPaperLink } from "./studyWorkspace";

export type DailyLane="warm-up"|"stretch";
export const dailyLanes=[["warm-up","Warm-up",10],["stretch","Stretch",20]] as const;
type OriginalQuestion={kind:"original";id:string;prompt:string;options:string[];correct:number;explanation:string;max:number};
type SourceQuestion={kind:"source";id:string;prompt:string;question:string;scheme:string;max:number;tier?:string;paperCode?:string;sitting?:string;twin?:{questionPdf?:string};objective?:BankObjectiveKey};
export type DailyQuestion=OriginalQuestion|SourceQuestion;
export type DailyResult={id:string;awarded:number;max:number;choices:number[];method:"checked"|"self"};
export type DailyLedger=Record<string,DailyResult>;
export const emptyLedger:DailyLedger={};
const dayFormat=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"});
const dayMatch=/^20\d{2}-\d{2}-\d{2}$/;
const routeMatch=/^\/(gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
export function dailyDate(timestamp:number) {
  const parts=dayFormat.formatToParts(timestamp);
  return ["year","month","day"].map(type=>parts.find(p=>p.type===type)?.value).join("-");
}
function hash(s:string) {
  let x=2166136261;
  for(let i=0;i<s.length;i++)x=Math.imul(x^s.charCodeAt(i),16777619);
  return x>>>0;
}
function ranked<T>(values:readonly T[],seed:string,key:(row:T,index:number)=>string):T[] {
  return values.map((row,index)=>({row,index,weight:hash(seed+"/"+key(row,index))}))
    .sort((a,b)=>a.weight-b.weight||a.index-b.index).map(x=>x.row);
}
const poolCache=new Map<string,ReturnType<typeof buildPool>>();
function buildPool(route:string,lane:DailyLane) {
  const [,level,subject,board]=route.split("/");
  const bank=originalBank(level,subject);
  const originals=bank?.[lane==="warm-up"?0:1]??[];
  const sources=[...getQuestionBankPilot(level,subject,board),...getRolloutQuestionRefs(level,subject,board)];
  const seen=new Set<string>();
  const pool: (SourceQuestion|{kind:"template";id:string;row:Original})[]=originals.map((row,index)=>({kind:"template",id:"original-"+lane+"-"+index,row}));
  for(const row of sources){
    const advanced=row.difficulty==="stretch"||row.difficulty==="challenge";
    if(advanced!==(lane==="stretch")||!Number.isInteger(row.marks)||row.marks<1||row.marks>8)continue;
    // Keep the common challenge accessible where tier-agnostic original items
    // exist. If a course has only board references, explicitly label its tier.
    if(originals.length&&row.tier)continue;
    const qp=officialPaperLink(row.questionPdf), ms=officialPaperLink(row.schemePdf);
    if(!qp||!ms||!Number.isInteger(row.questionPage)||row.questionPage<1||!Number.isInteger(row.schemePage)||row.schemePage<1)continue;
    const url=new URL(qp);url.hash="page="+(row.contextPage??row.questionPage);
    const scheme=new URL(ms);scheme.hash="page="+row.schemePage;
    const identity=[row.year,row.sitting,row.paperCode,row.ref,qp].join("/");
    if(seen.has(identity))continue;
    seen.add(identity);
    const objective=row.objective&&checkBankChoices(row.objective,row.objective.answers,row.marks)?row.objective:undefined;
    pool.push({kind:"source",id:row.id,prompt:`${row.sitting} · ${row.paperLabel} · Question ${row.ref}`,
      question:url.href,scheme:scheme.href,max:row.marks,tier:row.tier,paperCode:row.paperCode,sitting:row.sitting,twin:row.twin,objective});
  }
  // Freeze order for this pool by course and lane, then rotate daily. No
  // account ID, device time zone, other pinned subject, or session is a seed.
  return ranked(pool,"elevateu-daily-1/"+route+"/"+lane,row=>row.id);
}
function poolFor(route:string,lane:DailyLane){
  if(!routeMatch.test(route))return [];
  const key=route+"/"+lane;
  const found=poolCache.get(key);
  if(found)return found;
  const pool=buildPool(route,lane);
  if(poolCache.size>2000)poolCache.clear();
  poolCache.set(key,pool);return pool;
}
export function isDailySupported(route:string) {
  return poolFor(route,"warm-up").length>0&&poolFor(route,"stretch").length>0;
}
export function dailyQuestion(day:string,route:string,lane:DailyLane):DailyQuestion|undefined {
  if(!dayMatch.test(day))return;
  const ordinal=Math.floor(Date.parse(day+"T12:00:00Z")/86_400_000);
  if(!Number.isSafeInteger(ordinal))return;
  const pool=poolFor(route,lane);
  const row=pool[ordinal%pool.length];
  if(!row)return;
  if(row.kind==="source")return row;
  const [prompt,good,b,c,d,explanation]=row.row;
  const options=ranked([good,b,c,d],"choices/"+day+route+row.id,x=>x);
  return {kind:"original",id:row.id,prompt,options,correct:options.indexOf(good)+1,explanation,max:1};
}
export function resultKey(day:string,route:string,lane:DailyLane) {
  return [day,route,lane].join("|");
}
export function gradeDaily(q:DailyQuestion,answer:readonly number[]|string):DailyResult|undefined {
  if(q.kind==="original"){
    const choice=typeof answer!=="string"&&answer.length===1?answer[0]:0;
    if(!Number.isInteger(choice)||choice<1||choice>q.options.length)return;
    return {id:q.id,awarded:Number(choice===q.correct),max:1,choices:[choice],method:"checked"};
  }
  if(q.objective&&typeof answer!=="string"){
    const result=checkBankChoices(q.objective,answer,q.max);
    if(result)return {...result,id:q.id,choices:[...answer]};
  }
  if(!q.objective&&typeof answer==="string"&&/^\d{1,2}$/.test(answer.trim())){
    const awarded=Number(answer);
    if(awarded>=0&&awarded<=q.max)return {awarded,max:q.max,id:q.id,choices:[],method:"self"};
  }
}
function validResult(x:unknown):x is DailyResult {
  if(!x||typeof x!=="object")return false;
  const r=x as Partial<DailyResult>;
  return typeof r.id==="string"&&r.id.length<=200&&Number.isInteger(r.max)&&r.max!>=1&&r.max!<=8&&
    Number.isInteger(r.awarded)&&r.awarded!>=0&&r.awarded!<=r.max!&&Array.isArray(r.choices)&&r.choices.length<=8&&
    r.choices.every(n=>Number.isInteger(n)&&n>=1&&n<=20)&&(r.method==="checked"||r.method==="self");
}
export function readDailyLedger(raw:string|null):DailyLedger {
  if(!raw||raw.length>1_800_000)return emptyLedger;
  try {
    const value=JSON.parse(raw);
    if(!value||typeof value!=="object"||Array.isArray(value))return emptyLedger;
    return Object.fromEntries(Object.entries(value).slice(0,10000).filter(([key,result])=>{
      const [day,path,lane,...rest]=key.split("|");
      return rest.length===0&&dayMatch.test(day)&&routeMatch.test(path)&&dailyLanes.some(([id])=>lane===id)&&validResult(result);
    })) as DailyLedger;
  }catch{return emptyLedger;}
}
export function recordDaily(ledger:DailyLedger,day:string,route:string,lane:DailyLane,result:DailyResult) {
  const key=resultKey(day,route,lane);
  if(Object.hasOwn(ledger,key)||!validResult(result)||!dayMatch.test(day)||!routeMatch.test(route))return ledger;
  return Object.fromEntries([[key,result],...Object.entries(ledger)].slice(0,10000)) as DailyLedger;
}
export function dailyPoints(lane:DailyLane,result:DailyResult) {
  return Math.floor(result.awarded/result.max*(lane==="warm-up"?10:20));
}
export function dailyStats(ledger:DailyLedger,day:string) {
  let points=0,today=0,done=0;
  const active=new Set<string>(),full=new Map<string,number>();
  for (const [key,result] of Object.entries(ledger)) {
    const [date,route,lane]=key.split("|") as [string,string,DailyLane];
    if(date>day)continue;
    const score=dailyPoints(lane,result);
    active.add(date);points+=score;
    if(date===day){today+=score;done++;}
    if(result.awarded===result.max){
      const pair=date+"|"+route;
      full.set(pair,(full.get(pair)??0)+1);
      if(full.get(pair)===2){points+=5;if(date===day)today+=5;}
    }
  }
  let cursor=Date.parse(day+"T12:00:00Z"), streak=0;
  if(!active.has(day))cursor-=86_400_000;
  while(Number.isFinite(cursor)&&active.has(new Date(cursor).toISOString().slice(0,10))){streak++;cursor-=86_400_000;}
  return {points,today,done,streak};
}
