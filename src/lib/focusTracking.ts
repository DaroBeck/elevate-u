// Exact elapsed intervals are only available for newly timed sessions. Older
// sessions retain their recorded duration without inventing start/pause times.
import type {PlantReceipt} from "./focusPlant";
import type { HubActivity } from "./hubActivity";
import type { StudentAssignment } from "./studentAssignments";
export type FocusInterval = [number,number];
export const maxIntervals=48;
export function cleanIntervals(value:unknown):FocusInterval[]|undefined {
 if(!Array.isArray(value)||value.length>maxIntervals)return;
 let prev=0; const out:FocusInterval[]=[];
 for(const row of value){if(!Array.isArray(row)||row.length!==2||!row.every(Number.isSafeInteger)||row[0]<=0||row[1]<row[0]||row[0]<prev||row[1]-row[0]>108_000_000)return;prev=row[1];out.push([row[0],row[1]]);}
 return out;
}
export function addInterval(rows:FocusInterval[]|undefined,start:number|null,end:number):FocusInterval[]|undefined{
 if(!rows||!start||!Number.isSafeInteger(end)||end<start)return undefined;
 if(end===start)return rows;
 return cleanIntervals([...rows,[start,end]]);
}
export function intervalSeconds(rows:readonly FocusInterval[],from:number,to:number){
 return rows.reduce((sum,[start,end])=>sum+Math.max(0,Math.min(end,to)-Math.max(start,from)),0)/1000;
}
export function exactIntervals(row:HubActivity){
 const intervals=cleanIntervals(row.details?.intervals??row.paperDetails?.intervals);
 if(!intervals||intervals.some(([,end])=>end>row.endedAt)||Math.abs(intervalSeconds(intervals,0,Number.MAX_SAFE_INTEGER)-row.seconds)>1.01)return;
 return intervals;
}
export type StudyRecord={id:string;kind:"manual"|"timed"|"older";subjectKey:string;subject:string;activity:string;seconds:number;endedAt:number;intervals?:FocusInterval[];taskId?:string;rounds:number;planting?:PlantReceipt};
export type ManualStudy={id:string;subjectKey:string;subject:string;activity:string;start:number;end:number;taskId?:string};
const str=(x:unknown,max:number)=>typeof x==="string"?x.replace(/[\p{Cc}\p{Cf}]/gu,"").trim().slice(0,max):"";
export function cleanManualStudy(value:unknown):ManualStudy|undefined{
 if(!value||typeof value!=="object")return;const a=value as Partial<ManualStudy>;
 const id=str(a.id,100),subjectKey=str(a.subjectKey,210),subject=str(a.subject,72),activity=str(a.activity,72),taskId=str(a.taskId,100);
 if(!/^manual:[a-zA-Z0-9-]+$/.test(id)||!subject||!activity||!/^(?:\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+|custom:[a-z0-9-]{1,60})$/.test(subjectKey)||!Number.isSafeInteger(a.start)||!Number.isSafeInteger(a.end)||a.start!<=0||a.end!<=a.start!||a.end!-a.start!>12*3600000)return;
 return {id,subjectKey,subject,activity,start:a.start!,end:a.end!,...(taskId?{taskId}:{})};
}
export function studyRecords(rows:readonly HubActivity[],manual:readonly ManualStudy[]=[]):StudyRecord[]{
 const records:StudyRecord[]=[];
 for(const r of new Map(rows.map(r=>[r.id,r])).values()){
  if(r.kind==="questions"||r.seconds<=0)continue;
  const details=r.details??r.paperDetails,subject=details?.subject||"Other study",intervals=exactIntervals(r);
  records.push({id:r.id,kind:intervals?"timed":"older",subjectKey:details?.subjectKey??"name:"+subject.toLowerCase(),subject,activity:details?.activity|| (r.kind==="paper"?"Past paper":"Focus"),seconds:r.seconds,endedAt:r.endedAt,intervals,taskId:details?.taskId,rounds:details?.rounds??0,...(details?.planting?{planting:details.planting}:{})});
 }
 for(const a of manual)records.push({id:a.id,kind:"manual",subjectKey:a.subjectKey,subject:a.subject,activity:a.activity,seconds:(a.end-a.start)/1000,endedAt:a.end,intervals:[[a.start,a.end]],taskId:a.taskId,rounds:0});
 return records.sort((a,b)=>b.endedAt-a.endedAt);
}
export function reportSeconds(record:StudyRecord,from:number,to:number){
 return record.intervals?intervalSeconds(record.intervals,from,to):record.endedAt>=from&&record.endedAt<to?record.seconds:0;
}
export function focusRange(now:number,period:"day"|"week"|"month"){const start=new Date(now);start.setHours(0,0,0,0);if(period==="week")start.setDate(start.getDate()-(start.getDay()+6)%7);if(period==="month")start.setDate(1);const end=new Date(start);if(period==="month")end.setMonth(end.getMonth()+1);else end.setDate(end.getDate()+(period==="week"?7:1));return {from:+start,to:+end};}
export function focusReport(records:readonly StudyRecord[],from:number,to:number){
 const subjects=new Map<string,{key:string;name:string;timed:number;manual:number;rounds:number}>();
 let timed=0,manual=0,unplaced=0,rounds=0;
 for(const r of records){const seconds=reportSeconds(r,from,to);if(!seconds)continue;
  const s=subjects.get(r.subjectKey)??{key:r.subjectKey,name:r.subject,timed:0,manual:0,rounds:0};
  if(r.kind==="manual"){s.manual+=seconds;manual+=seconds;}else{s.timed+=seconds;timed+=seconds;if(!r.intervals)unplaced+=seconds;if(r.endedAt>=from&&r.endedAt<to){s.rounds+=r.rounds;rounds+=r.rounds;}}
  subjects.set(s.key,s);
 }
 return {timed,manual,unplaced,rounds,subjects:[...subjects.values()].sort((a,b)=>b.timed+b.manual-a.timed-a.manual)};
}
export function tenMinuteGrid(records:readonly StudyRecord[],from:number,to:number){
 return Array.from({length:Math.ceil((to-from)/600000)},(_,i)=>{
  const start=from+i*600000,end=Math.min(to,start+600000);
  const portions=records.flatMap(r=>{const seconds=r.intervals?intervalSeconds(r.intervals,start,end):0;return seconds?[{subject:r.subject,key:r.subjectKey,seconds,manual:r.kind==="manual"}]:[];});
  return {start,end,portions};
 });
}
// Manual entries must not overlap another manual interval or a proven timed
// interval. Older sessions have no trustworthy clock interval to compare.
export function manualConflict(entry:ManualStudy,records:readonly StudyRecord[]){
 return records.some(r=>r.id!==entry.id&&r.intervals?.some(([start,end])=>start<entry.end&&entry.start<end));
}
export function taskEffort(task:StudentAssignment,records:readonly StudyRecord[]){
 const rows=records.filter(r=>r.taskId===task.id),timed=rows.filter(r=>r.kind!=="manual"),manual=rows.filter(r=>r.kind==="manual");
 return {timed:timed.reduce((n,r)=>n+r.seconds,0),manual:manual.reduce((n,r)=>n+r.seconds,0),rounds:timed.reduce((n,r)=>n+r.rounds,0),estimate:task.estimateMinutes*60};
}
