import type { ArcadeQuestion } from "./arcadeQuestions";
export type TrailCheckpoint={question:ArcadeQuestion;title:string;boss:boolean};
export type SubjectTrail={coursePath:string;topic:string;checkpoints:TrailCheckpoint[];full:boolean};
export type TrailRecord={coursePath:string;topic:string;solved:string[];firstTry:string[];updatedAt:number;completedAt?:number};
export const emptyTrailRecords:TrailRecord[]=[];
const validCourse=(value:unknown):value is string=>typeof value==="string"&&/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(value)&&value.length<210;
const safeText=(value:unknown,max:number):value is string=>typeof value==="string"&&value.trim().length>0&&value.length<=max&&!/[\u0000-\u001f]/.test(value);
const safePrompt=(value:unknown,max:number):value is string=>typeof value==="string"&&value.trim().length>0&&value.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
const safeTime=(value:unknown):value is number=>typeof value==="number"&&Number.isSafeInteger(value)&&value>0&&value<=8.64e15;
function validQuestion(q:ArcadeQuestion){
  const choices=(v:{choices:string[];correctIndex:number;prompt:string;explanation:string})=>safePrompt(v.prompt,2000)&&safePrompt(v.explanation,3000)&&Array.isArray(v.choices)&&v.choices.length>=2&&v.choices.length<=8&&v.choices.every(c=>safePrompt(c,1000))&&Number.isInteger(v.correctIndex)&&v.correctIndex>=0&&v.correctIndex<v.choices.length;
  return safeText(q.id,180)&&safeText(q.topic,200)&&[1,2,3].includes(q.difficulty)&&choices(q)&&(!q.method||choices(q.method));
}
const stageTitle=(difficulty:ArcadeQuestion["difficulty"])=>difficulty===1?"Build the foundations":difficulty===2?"Apply your knowledge":"Advanced practice";

/** Never invent levels. A full boss requires independent authored foundation,
 * application and advanced questions within this exact qualification and topic. */
export function buildSubjectTrails(coursePath:string,questions:readonly ArcadeQuestion[]):SubjectTrail[]{
  if(!validCourse(coursePath))return [];
  const idCounts=new Map<string,number>();
  for(const q of questions)if(q&&typeof q.id==="string")idCounts.set(q.id,(idCounts.get(q.id)??0)+1);
  const groups=new Map<string,{topic:string;rows:ArcadeQuestion[]}>();
  for(const q of questions){
    if(!q||!validQuestion(q)||idCounts.get(q.id)!==1)continue;
    const topic=q.topic.trim(),key=topic.toLowerCase(),group=groups.get(key)??{topic,rows:[]};
    group.rows.push(q);groups.set(key,group);
  }
  return [...groups.values()].map(({topic,rows})=>{
    const easy=rows.filter(q=>q.difficulty===1),medium=rows.filter(q=>q.difficulty===2),hard=rows.filter(q=>q.difficulty===3);
    const full=easy.length>0&&medium.length>0&&hard.length>0;
    // At most six checkpoint-sized steps. Prefer a hard question with an authored
    // method for the actual boss, rather than pretending any question is marked by AI.
    const boss=full?(hard.findLast(q=>Boolean(q.method))??hard.at(-1)):undefined;
    const warmup=easy.slice(0,1);
    const applications=medium.slice(0,2);
    const advanced=hard.filter(q=>q!==boss).slice(0,2);
    const selected=[...warmup,...applications,...advanced,...(boss?[boss]:[])];
    if(!full){
      // Show every available level represented but advertise as practice, not a boss.
      return {coursePath,topic,full,checkpoints:selected.map(question=>({question,title:stageTitle(question.difficulty),boss:false}))};
    }
    return {coursePath,topic,full,checkpoints:selected.map(question=>({question,title:question===boss?"Final boss":stageTitle(question.difficulty),boss:question===boss}))};
  }).filter(trail=>trail.checkpoints.length>0).sort((a,b)=>Number(b.full)-Number(a.full)||a.topic.localeCompare(b.topic));
}
function ids(value:unknown):string[]{
  return Array.isArray(value)?[...new Set(value.filter((id):id is string=>safeText(id,180)))]:[];
}
export function parseTrailRecords(raw:string|null):TrailRecord[]{
  if(!raw || raw.length>1_000_000)return emptyTrailRecords;
  try{
    const data=JSON.parse(raw);
    if(!Array.isArray(data))return emptyTrailRecords;
    const unique=new Map<string,TrailRecord>();
    for(const row of data){
      if(!row||!validCourse(row.coursePath)||!safeText(row.topic,200)||!safeTime(row.updatedAt))continue;
      const solved=ids(row.solved),firstTry=ids(row.firstTry).filter(id=>solved.includes(id));
      const record:TrailRecord={coursePath:row.coursePath,topic:row.topic,solved,firstTry,updatedAt:row.updatedAt,...(safeTime(row.completedAt)&&row.completedAt<=row.updatedAt?{completedAt:row.completedAt}:{})};
      const key=record.coursePath+"|"+record.topic.toLowerCase(),old=unique.get(key);
      if(!old||old.updatedAt<=record.updatedAt)unique.set(key,record);
    }
    return [...unique.values()];
  }catch{return emptyTrailRecords;}
}
export function trailRecord(records:readonly TrailRecord[],trail:SubjectTrail){
  return records.find(row=>row.coursePath===trail.coursePath&&row.topic.toLowerCase()===trail.topic.toLowerCase());
}
export function trailProgress(trail:SubjectTrail,record:TrailRecord|undefined){
  const ids=new Set(record?.solved??[]),confirmed=trail.checkpoints.filter(checkpoint=>ids.has(checkpoint.question.id));
  const nextIndex=trail.checkpoints.findIndex(checkpoint=>!ids.has(checkpoint.question.id));
  const firstTry=confirmed.filter(checkpoint=>record?.firstTry.includes(checkpoint.question.id)).length;
  return {solved:confirmed.length,total:trail.checkpoints.length,nextIndex,complete:nextIndex===-1,firstTry};
}
/** Validate against the exact next checkpoint and its official authored answer.
 * Method questions require the correct method choice too, not just the final value.
 * Retries are allowed and aren't an additional award. */
export function completeTrailCheckpoint(records:readonly TrailRecord[],trail:SubjectTrail,attempt:{
  questionId:string;answerIndex:number;methodIndex?:number;retried:boolean;now:number;
}):TrailRecord[]|undefined{
  if(!safeTime(attempt.now))return;
  const previous=trailRecord(records,trail),progress=trailProgress(trail,previous);
  if(progress.nextIndex<0)return;
  const checkpoint=trail.checkpoints[progress.nextIndex],q=checkpoint.question;
  if(attempt.questionId!==q.id||attempt.answerIndex!==q.correctIndex||
      (q.method?attempt.methodIndex!==q.method.correctIndex:attempt.methodIndex!==undefined))return;
  const solved=[...new Set([...(previous?.solved??[]),q.id])];
  const firstTry=[...new Set([...(previous?.firstTry??[]),...(!attempt.retried?[q.id]:[])])];
  const completed=trail.checkpoints.every(item=>solved.includes(item.question.id));
  const updatedAt=Math.max(attempt.now,previous?.updatedAt??0);
  const next:TrailRecord={coursePath:trail.coursePath,topic:trail.topic,solved,firstTry,updatedAt,...(previous?.completedAt||completed?{completedAt:previous?.completedAt??updatedAt}:{})};
  return [...records.filter(record=>record!==previous),next];
}
