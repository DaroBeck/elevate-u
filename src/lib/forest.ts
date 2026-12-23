import type { HubActivity } from "./hubActivity";
import {cleanPlantReceipt,forestSpecies,validSpecies} from "./focusPlant";
export {forestSpecies} from "./focusPlant";

/** One tree per achieved planting goal, or earlier measured session/timed paper of ten minutes or more. */
export type ForestTree = { id: string; at: number; minutes: number; size: 1 | 2 | 3; subject: string; species: number; together?: boolean; planted?:boolean; subjectKey?:string; activity?:string; taskId?:string };
export type ForestRange = "day" | "week" | "month" | "all";

export const minimumTreeMinutes = 10;

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Default species is stable per subject. Students may choose another seed. */
export function speciesFor(subject: string) {
  return subject ? hash(subject.toLowerCase()) % forestSpecies.length : 0;
}

export function treeSize(minutes: number): 1 | 2 | 3 {
  return minutes >= 60 ? 3 : minutes >= 25 ? 2 : 1;
}

export function forestTrees(rows: readonly HubActivity[], now: number): ForestTree[] {
  return [...new Map(rows.map(row=>[row.id,row])).values()].filter(row => {
    if((row.kind!=="focus"&&row.kind!=="paper")||row.endedAt>now)return false;
    const planting=row.kind==="focus"?cleanPlantReceipt(row.details?.planting):undefined;
    return planting?planting.result==="grown"&&row.seconds>=planting.goalSeconds:row.seconds>=minimumTreeMinutes*60;
  })
    .map(row => {
      const minutes = Math.round(row.seconds / 60);
      const details=row.details??row.paperDetails;
      const subject = details?.subject || (row.kind === "paper" ? "Past papers" : "");
      const planting=row.kind==="focus"?cleanPlantReceipt(details?.planting):undefined;
      return { id: row.id, at: row.endedAt, minutes, size: treeSize(minutes), subject, species: planting?.species??speciesFor(subject),...(planting?{planted:true}:{}),...(details?.subjectKey?{subjectKey:details.subjectKey}:{}),...(details?.activity?{activity:details.activity}:{}),...(details?.taskId?{taskId:details.taskId}:{}) };
    }).sort((a, b) => a.at - b.at);
}

export function rangeStart(range: ForestRange, now: number) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  if (range === "week") d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  if (range === "month") d.setDate(1);
  return range === "all" ? 0 : +d;
}

export function forestSummary(trees: readonly ForestTree[]) {
  const subjects = new Map<string, { key:string; subject: string; species: number; varieties:number[]; trees: number; minutes: number }>();
  for (const t of trees) {
    const name = t.subject || "Other";
    const key=treeSubjectKey(t);
    const row = subjects.get(key) ?? { key,subject: name, species: t.species,varieties:[], trees: 0, minutes: 0 };
    row.trees++; row.minutes += t.minutes;if(!row.varieties.includes(t.species))row.varieties.push(t.species);
    subjects.set(key, row);
  }
  return {
    trees: trees.length,
    minutes: trees.reduce((sum, t) => sum + t.minutes, 0),
    large: trees.filter(t => t.size === 3).length,
    subjects: [...subjects.values()].sort((a, b) => b.minutes - a.minutes),
  };
}

/** Calendar period navigation uses local calendar days; DST does not move the boundaries. */
export function forestPeriod(range:ForestRange,now:number,offset=0){
  if(range==="all")return {from:0,to:now+1};
  const date=new Date(rangeStart(range,now));
  if(range==="month")date.setMonth(date.getMonth()+offset);
  else date.setDate(date.getDate()+offset*(range==="week"?7:1));
  const from=+date;
  if(range==="month")date.setMonth(date.getMonth()+1);
  else date.setDate(date.getDate()+(range==="week"?7:1));
  return {from,to:Math.min(+date,now+1)};
}
export function treeSubjectKey(tree:ForestTree){return tree.subjectKey||"name:"+tree.subject.toLowerCase();}
export function cleanTree(x:unknown):ForestTree|undefined {
  if(!x||typeof x!=="object")return;
  const item=x as Partial<ForestTree>;
  const planted=item.planted===true&&validSpecies(item.species);
  if(typeof item.id!=="string"||!item.id||item.id.length>300||typeof item.at!=="number"||!Number.isFinite(item.at)||item.at<=0||typeof item.minutes!=="number"||!Number.isFinite(item.minutes)||item.minutes<(planted?5:10)||item.minutes>1800||typeof item.subject!=="string"||item.subject.length>210)return;
  const subjectKey=typeof item.subjectKey==="string"&&item.subjectKey.length<=210&&/^(?:\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+|custom:[a-z0-9-]{1,60})$/.test(item.subjectKey)?item.subjectKey:undefined;
  const activity=typeof item.activity==="string"?item.activity.slice(0,72):undefined;
  const taskId=typeof item.taskId==="string"&&/^[a-zA-Z0-9:_-]{1,100}$/.test(item.taskId)?item.taskId:undefined;
  return {id:item.id,at:item.at,minutes:item.minutes,size:treeSize(item.minutes),subject:item.subject,species:planted?item.species!:speciesFor(item.subject),...(planted?{planted:true}:{}),...(subjectKey?{subjectKey}:{}),...(activity?{activity}:{}),...(taskId?{taskId}:{})};
}
