import {canopyIdPattern} from "./canopy";
import type {PlannerEntry} from "./studyPlanner";
const dateKey=(date:Date)=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
import type {ScheduledStudy} from "./canopyWorld";

/** Personal reservations never imply a partner accepted or a room is occupied. */
export const deskDurations=[25,50,75,100] as const;
export const deskModes=["solo","buddy","group"] as const;
export type DeskMode=typeof deskModes[number];
export const deskModeLabel:Record<DeskMode,string>={solo:"Solo study",buddy:"Study with a friend",group:"Group study"};
export type DeskReflection={goals:{id:string;label:string;done:boolean}[];outcome:string;next:string};
export const blankReflection:DeskReflection={goals:[],outcome:"",next:""};
export function parseDeskReflection(raw:string):DeskReflection{
  try{
    const data=JSON.parse(raw);
    if(!data||typeof data!=="object")return blankReflection;
    return {goals:Array.isArray(data.goals)?data.goals.filter((item:unknown):item is DeskReflection["goals"][number]=>{
      if(!item||typeof item!=="object")return false;
      const row=item as Record<string,unknown>;
      return typeof row.id==="string"&&/^[\w-]{1,128}$/.test(row.id)&&typeof row.label==="string"&&row.label.trim().length>0&&row.label.length<=120&&typeof row.done==="boolean";
    }).slice(0,20):[],outcome:typeof data.outcome==="string"?data.outcome.slice(0,500):"",next:typeof data.next==="string"?data.next.slice(0,500):""};
  }catch{return blankReflection;}
}
export function deskPlanKey(mode:DeskMode,room?:string){
  return "canopy-desk:"+mode+(room&&canopyIdPattern.test(room)?":"+room:"");
}
export function isDeskBlock(entry:PlannerEntry){return /^canopy-desk:(solo|buddy|group)(?::[a-f0-9-]{36})?$|^canopy-event:[a-f0-9-]{36}:[a-f0-9-]{36}$/.test(entry.planKey??"");}
export function canopyDeskRoomHref(key:unknown,href:unknown):string|undefined{
  if(typeof key!=="string"||typeof href!=="string")return;
  const event=/^canopy-event:([a-f0-9-]{36}):([a-f0-9-]{36})$/.exec(key);
  const personal=/^canopy-desk:(?:buddy|group):([a-f0-9-]{36})$/.exec(key);
  const room=event?.[1]??personal?.[1];
  if(room&&canopyIdPattern.test(room)&&(!event||canopyIdPattern.test(event[2]))&&href==="/hub?view=canopy&room="+room)return href;
}
export function personalDeskSlot(input:{mode:DeskMode;title:string;startsAt:string;minutes:number;subjectKey?:string;room?:string},now:number):Omit<PlannerEntry,"id">|undefined{
  const date=new Date(input.startsAt);
  if(!deskModes.includes(input.mode)||!deskDurations.some(n=>n===input.minutes)||!Number.isFinite(+date)||+date<=now||+date>now+60*86_400_000||!input.title.trim()||input.title.trim().length>100)return;
  const planKey=deskPlanKey(input.mode,input.room);
  return {title:input.title.trim(),date:dateKey(date),time:date.toTimeString().slice(0,5),duration:input.minutes,subjectKey:input.subjectKey||undefined,planKey,noReview:true,sourceHref:canopyDeskRoomHref(planKey,"/hub?view=canopy&room="+input.room)};
}
export function groupDeskSlot(room:string,event:ScheduledStudy,now:number):Omit<PlannerEntry,"id">|undefined{
  if(!canopyIdPattern.test(room)||!canopyIdPattern.test(event.id))return;
  const date=new Date(event.startsAt);
  if(!Number.isFinite(+date)||+date<=now||!event.title.trim()||event.title.length>80||![15,25,45,50,75,100].includes(event.minutes))return;
  const planKey="canopy-event:"+room+":"+event.id;
  return {title:event.title,date:dateKey(date),time:date.toTimeString().slice(0,5),duration:event.minutes,planKey,noReview:true,sourceHref:canopyDeskRoomHref(planKey,"/hub?view=canopy&room="+room)};
}
