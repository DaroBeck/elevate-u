export const schoolKinds = ["homework","class","extracurricular","exam","reminder"] as const;
export type SchoolKind = typeof schoolKinds[number];
export type SchoolDraft = {kind:SchoolKind;title:string;date:string;time?:string;duration?:number;subjectPath?:string;repeat?:"weekly";repeatCount?:number};
export type SchoolAgendaItem = SchoolDraft & {id:string;done?:boolean};
const days=["sun","mon","tue","wed","thu","fri","sat"];
const pad=(n:number)=>String(n).padStart(2,"0");
export function schoolDateValid(date:string) {
  if(!/^20\d{2}-\d{2}-\d{2}$/.test(date))return false;
  const t=new Date(date+"T12:00:00Z");
  return Number.isFinite(+t)&&t.toISOString().slice(0,10)===date;
}
export function parseSchoolLine(input:string,today:string):SchoolDraft|undefined {
  let text=input.trim();
  if(!text||text.length>200||/[\r\n]/.test(text)||!schoolDateValid(today))return;
  const tag=text.match(/^(homework|class|extracurricular|club|exam|reminder)(?:\s*[:–-]\s*|\s+)/i);
  const inferred=text.match(/\b(homework|class|exam|club|extracurricular)\b/i)?.[1].toLowerCase();
  const role=tag?.[1].toLowerCase()??inferred??"reminder";
  const kind=(role==="club"?"extracurricular":role) as SchoolKind;
  if(tag)text=text.slice(tag[0].length);
  const weekly=/\b(?:every\s+(?:sun(?:day)?|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?)|weekly)\b/i.test(text)&&["class","extracurricular","homework"].includes(kind);
  if(weekly)text=text.replace(/\bevery\s+(?=sun|mon|tue|wed|thu|fri|sat)/i,"").replace(/\bweekly\b/i," ");
  let date="",time:string|undefined,duration:number|undefined;
  const iso=text.match(/\b20\d{2}-\d{2}-\d{2}\b/);
  const relative=text.match(/\b(next\s+)?(today|tomorrow|sun(?:day)?|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?)\b/i);
  if(iso) {date=iso[0];text=text.replace(iso[0]," ");}
  else if(relative) {
    const d=new Date(today+"T12:00:00Z"), word=relative[2].toLowerCase();
    const target=days.indexOf(word.slice(0,3)), weekday=d.getUTCDay();
    const delta=word==="today"?0:word==="tomorrow"?1:relative[1]?7-(weekday+6)%7+(target+6)%7:(target-weekday+7)%7;
    d.setUTCDate(d.getUTCDate()+delta);date=d.toISOString().slice(0,10);
    text=text.replace(relative[0]," ");
  }
  const hour=text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b(\d{1,2}):(\d{2})\b/i);
  if(hour) {
    const h=Number(hour[1]??hour[4]),m=Number(hour[2]??hour[5]??0), ap=hour[3]?.toLowerCase();
    if(m<60&&(ap?h>=1&&h<=12:h<24))time=pad(ap?h%12+(ap==="pm"?12:0):h)+":"+pad(m);
    text=text.replace(hour[0]," ");
  }
  const length=text.match(/\b(?:for\s+)?(\d{1,3})\s*(hours?|hrs?|h|minutes?|mins?|m)\b/i);
  if(length){
    const value=Number(length[1])*(length[2].toLowerCase().startsWith("h")?60:1);
    if(value>=5&&value<=480)duration=value;
    text=text.replace(length[0]," ");
  }
  const title=text.replace(/\s+(?:due|on|at|for|next)\s*$/i,"").replace(/\s+/g," ").trim();
  return {kind,title,date,time,duration,...(weekly?{repeat:"weekly" as const,...(kind==="homework"?{repeatCount:4}:{})}:{})};
}

export function schoolDraftValid(item:SchoolDraft,today:string) {
  return schoolKinds.includes(item.kind)&&item.title.trim().length>0&&item.title.trim().length<=100
    && !/[\u0000-\u001f]/.test(item.title)&&schoolDateValid(item.date)&&item.date>=today
    &&(!item.subjectPath||/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(item.subjectPath))
    &&(!item.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time))&&
    (item.duration===undefined||Number.isInteger(item.duration)&&item.duration>=5&&item.duration<=480)
    &&(!["class","extracurricular"].includes(item.kind)||!!item.time&&item.duration!==undefined)
    &&(!item.time||!item.duration||minutes(item.time)+item.duration<=1440)
    &&(!item.repeat||item.repeat==="weekly"&&["class","extracurricular","homework"].includes(item.kind)&&(item.kind!=="homework"||Number.isInteger(item.repeatCount)&&item.repeatCount!>=1&&item.repeatCount!<=24));
}
const minutes=(time:string)=>{const [h,m]=time.split(":").map(Number);return h*60+m;};
export function schoolDaySummary(agenda:readonly SchoolAgendaItem[],today:string,now:number,occupied:readonly {date:string;time:string;duration:number}[]=[]) {
  const ordered=[...agenda].sort((a,b)=>(a.date+(a.time??"23:59")).localeCompare(b.date+(b.time??"23:59")));
  const todays=ordered.filter(a=>a.date===today);
  const due=ordered.filter(a=>!a.done&&["homework","exam","reminder"].includes(a.kind)&&a.date<=today);
  const task=due.find(a=>a.kind==="homework");
  if(!task)return {todays,due,tip:undefined};
  const events=[...todays.filter(a=>!a.done&&["class","exam","extracurricular"].includes(a.kind)),...occupied.filter(a=>a.date===today)];
  const blockSize=Math.max(5,Math.min(25,task.duration??25));
  const clock=new Date(now), first=Math.max(480,Math.ceil((clock.getHours()*60+clock.getMinutes()+1)/5)*5);
  if(events.some(e=>!e.time||!e.duration))return {todays,due,tip:{title:task.title,duration:blockSize}};
  for(let t=first;t+blockSize<=21*60;t+=5){
    if(events.some(e=>t<minutes(e.time!)+e.duration!&&minutes(e.time!)<t+blockSize))continue;
    return {todays,due,tip:{title:task.title,duration:blockSize,time:pad(Math.floor(t/60))+":"+pad(t%60)}};
  }
  return {todays,due,tip:{title:task.title,duration:blockSize}};
}
