import {schoolDateValid,schoolDraftValid,type SchoolDraft} from "./studyPlannerAssistant";
export type SchoolEvent={id:string;kind:"class"|"extracurricular";title:string;date:string;time:string;duration:number;room?:string;teacher?:string;href?:string;subjectPath?:string};
const cleanString=(s:unknown,max:number)=>typeof s==="string"?s.trim().slice(0,max):"";
export function cleanSchoolEvent(value:unknown):SchoolEvent|undefined{
  if(!value||typeof value!=="object")return;
  const x=value as Partial<SchoolEvent>;
  if(typeof x.id!=="string"||!/^[-\w]{1,128}$/.test(x.id)||!(x.kind==="class"||x.kind==="extracurricular")||typeof x.title!=="string"||typeof x.date!=="string"||!x.time||!x.duration||!schoolDraftValid(x as SchoolDraft,"2000-01-01"))return;
  let href:string|undefined;
  if(x.href)try{const u=new URL(x.href);if(u.protocol==="https:"&&!u.username&&!u.password)href=u.href;}catch{}
  if(x.href&&!href)return;
  return {id:x.id,kind:x.kind,title:x.title.trim(),date:x.date,time:x.time,duration:x.duration,room:cleanString(x.room,100)||undefined,teacher:cleanString(x.teacher,100)||undefined,href,subjectPath:typeof x.subjectPath==="string"&&/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(x.subjectPath)?x.subjectPath:undefined};
}
export function parseSchoolEvents(raw:string|null):SchoolEvent[]|null{
  if(raw===null)return [];
  if(raw.length>1_000_000)return null;
  try{const a=JSON.parse(raw);if(!Array.isArray(a)||a.length>1000)return null;const ids=new Set<string>();const rows:SchoolEvent[]=[];for(const item of a){const row=cleanSchoolEvent(item);if(!row||ids.has(row.id))return null;ids.add(row.id);rows.push(row);}return rows.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));}catch{return null;}
}
export function schoolDateRange(start:string,count:number):string[]{
  if(!schoolDateValid(start)||count<1||count>366)return [];
  return Array.from({length:count},(_,i)=>{const d=new Date(start+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10);});
}
export type SchoolDayItem={id:string;kind:"Homework"|"Work date"|"Lesson"|"Activity"|"Study"|"School exam"|"Board exam"|"Calendar"|"Reminder"|"Free period";title:string;date:string;time?:string;duration?:number;detail?:string;href?:string;subjectHref?:string;onlineHref?:string;done?:boolean;personalEventId?:string;templateId?:string;originalDate?:string;changed?:boolean};
export function sortSchoolDay(items:readonly SchoolDayItem[]){
  return [...items].sort((a,b)=>(a.date+(a.time??"23:59")).localeCompare(b.date+(b.time??"23:59"))||a.title.localeCompare(b.title));
}
export function schoolDayClashes(items:readonly SchoolDayItem[]){
  const timed=items.filter(x=>x.time&&x.duration&&x.kind!=="Homework"&&x.kind!=="Work date"&&x.kind!=="Reminder"&&x.kind!=="Free period"&&!x.done);
  const minute=(x:string)=>Number(x.slice(0,2))*60+Number(x.slice(3));
  const ids=new Set<string>();
  for(let i=0;i<timed.length;i++)for(let j=i+1;j<timed.length;j++){const a=timed[i],b=timed[j];if(a.date===b.date&&minute(a.time!)<minute(b.time!)+b.duration!&&minute(b.time!)<minute(a.time!)+a.duration!){ids.add(a.id);ids.add(b.id);}}
  return ids;
}
const escapeIcs=(s:string)=>s.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;");
const icsUtc=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
const icsDate=(s:string)=>s.replaceAll("-","");
function foldIcs(line:string){let out="",bytes=0;const enc=new TextEncoder();for(const ch of line){const n=enc.encode(ch).length;if(bytes+n>75){out+="\r\n ";bytes=1;}out+=ch;bytes+=n;}return out;}
/** Explicit, finite offline export; no school or personal account connection. */
export function schoolAgendaIcs(rows:readonly SchoolDayItem[],selected:readonly SchoolDayItem["kind"][],now=new Date()){
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//ElevateU//School Planner//EN","CALSCALE:GREGORIAN"];
  for(const r of sortSchoolDay(rows)){
    if(!selected.includes(r.kind)||r.done||!schoolDateValid(r.date))continue;
    if(r.kind==="Calendar"||r.kind==="Reminder"||r.kind==="Free period")continue;
    const start=r.time?new Date(r.date+"T"+r.time+":00"):null;
    const timed=r.kind!=="Homework"&&start&&Number.isFinite(+start)&&r.duration&&r.duration>0&&r.duration<1440;
    const uid=encodeURIComponent(r.id+"-"+r.date).slice(0,400)+"@elevateu-school";
    lines.push("BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+icsUtc(now),"SUMMARY:"+escapeIcs((r.kind==="Homework"?"Deadline: ":r.kind==="Board exam"?"Official exam: ":r.kind==="School exam"?"School exam: ":"")+r.title));
    if(timed)lines.push("DTSTART:"+icsUtc(start),"DTEND:"+icsUtc(new Date(+start+r.duration!*60000)));
    else {const next=schoolDateRange(r.date,2)[1];if(!next)continue;lines.push("DTSTART;VALUE=DATE:"+icsDate(r.date),"DTEND;VALUE=DATE:"+icsDate(next));if(r.time)lines.push("DESCRIPTION:"+escapeIcs((r.kind==="Homework"?"Deadline":"Recorded start")+": "+r.time+" (local time; no duration supplied)"));}
    if(r.kind==="Homework")lines.push("TRANSP:TRANSPARENT");
    lines.push("END:VEVENT");
  }
  return [...lines,"END:VCALENDAR"].map(foldIcs).join("\r\n")+"\r\n";
}
