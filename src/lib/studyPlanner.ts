import {canopyDeskRoomHref} from "./canopyDesk";
import {parsePlanResource} from "./planResourceLinks";
import {isPlannerColor,type PlannerColor} from "./plannerColors";
import {parseMistakeReviewHref} from "./paperQuestionRetry";
export type PlannerResourceKind = "topic"|"paper"|"cards"|"collection";
export type PlannerEntry = {id:string; title:string; date:string; time:string; duration:number; subjectKey?:string; status?:"planned"|"done"|"skipped"|"moved"; movedFrom?:string; originalDuration?:number; completedOn?:string; reviewStage?:number; reviewHandled?:true; noReview?:true; planKey?:string; sourceHref?:string; color?:PlannerColor; resourceKind?:PlannerResourceKind};
export type PlannerSubject = { key: string; label: string };

const pad = (n:number) => String(n).padStart(2,"0");
export function dateKey(date:Date) {
  return [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join("-");
}
export function dayAt(iso:string) { return new Date(iso + "T12:00:00"); }
export function calendarDays(month:string) {
  const first=dayAt(month+"-01");
  const offset=(first.getDay()+6)%7;
  const count=Math.ceil((offset+new Date(first.getFullYear(),first.getMonth()+1,0).getDate())/7)*7;
  return Array.from({length:count},(_,i)=>dateKey(new Date(first.getFullYear(),first.getMonth(),i+1-offset)));
}
/** Only an exact, same-site note target; never accept a generic redirect or external URL. */
export function parseNotebookHref(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 180) return;
  return /^\/hub\?view=notebook&noteId=[a-zA-Z0-9_-]{1,128}$/.test(value) ? value : undefined;
}
function cleanPlannerSource(value:unknown,course?:string,kind?:PlannerResourceKind,planKey?:string):string|undefined {
  if(typeof value!=="string"||value.length>1400)return;
  const assignment=kind===undefined&&typeof planKey==="string"?/^assignment:([a-zA-Z0-9_-]{1,128})$/.exec(planKey):null;
  if(assignment&&value==="/hub?view=assignments&assignmentId="+assignment[1])return value;
  const note=kind===undefined?(parseNotebookHref(value)??parseMistakeReviewHref(value)??canopyDeskRoomHref(planKey,value)):undefined;
  if(note)return note;
  const exact=/^(\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+)\/(full-course(?:\?item=[%a-zA-Z0-9+_.~*-]+)?|flashcards)$/.exec(value);
  if(!exact||(course&&exact[1]!==course))return;
  if(exact[2]==="flashcards")return kind==="cards"&&course?value:undefined;
  return kind===undefined?value:undefined;
}
export function parsePlanner(raw:string):PlannerEntry[] {
  try {
    const value:unknown=JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.flatMap((v):PlannerEntry[]=> {
      if (!v || typeof v.id!=="string" || !/^[\w-]{1,128}$/.test(v.id) ||
          typeof v.title!=="string" || !v.title.trim() || v.title.length>100 ||
          typeof v.date!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(v.date) ||
          !Number.isFinite(+dayAt(v.date)) || dateKey(dayAt(v.date))!==v.date ||
          typeof v.time!=="string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) ||
          !Number.isInteger(v.duration) || v.duration<5 || v.duration>480) return [];
      const item:PlannerEntry={id:v.id,title:v.title,date:v.date,time:v.time,duration:v.duration,subjectKey:typeof v.subjectKey==="string"?v.subjectKey:undefined};
      if(v.status==="done"||v.status==="skipped"||v.status==="moved")item.status=v.status;
      if(typeof v.movedFrom==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v.movedFrom)&&Number.isFinite(+dayAt(v.movedFrom))&&dateKey(dayAt(v.movedFrom))===v.movedFrom)item.movedFrom=v.movedFrom;
      if (Number.isInteger(v.reviewStage) && v.reviewStage>=0 && v.reviewStage<=4) item.reviewStage=v.reviewStage;
      if (v.reviewHandled===true) item.reviewHandled=true;
      if (v.noReview===true) item.noReview=true;
      if (Number.isInteger(v.originalDuration) && v.originalDuration >= 5 && v.originalDuration <= 480) item.originalDuration = v.originalDuration;
      if (typeof v.planKey === "string" && v.planKey.length<=691 && !/[\u0000-\u001f]/.test(v.planKey))item.planKey=v.planKey;
      if(isPlannerColor(v.color))item.color=v.color;
      const linked=parsePlanResource({kind:v.resourceKind,label:v.title,href:v.sourceHref},item.subjectKey);
      const href=linked?.href ?? (v.resourceKind!=="topic"&&v.resourceKind!=="paper" ? cleanPlannerSource(v.sourceHref,item.subjectKey,v.resourceKind,item.planKey) : undefined);
      if(href) {
        item.sourceHref=href;
        if(v.resourceKind==="topic"||v.resourceKind==="paper"||v.resourceKind==="cards"||v.resourceKind==="collection")item.resourceKind=v.resourceKind;
      }
      if (item.status === "done" && typeof v.completedOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.completedOn)
        && Number.isFinite(+dayAt(v.completedOn)) && dateKey(dayAt(v.completedOn)) === v.completedOn) item.completedOn = v.completedOn;
      return [item];
    }).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)||a.id.localeCompare(b.id));
  } catch { return []; }
}
function eventTimes(entry:PlannerEntry) {
  const start=new Date(entry.date+"T"+entry.time+":00");
  return [start,new Date(start.getTime()+entry.duration*60_000)];
}
function utc(date:Date) {return date.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");}
export function googleCalendarUrl(entry:PlannerEntry,subject?:string) {
  const [start,end]=eventTimes(entry);
  const args=new URLSearchParams({action:"TEMPLATE",text:entry.title,dates:utc(start)+"/"+utc(end),details:subject?"Study session · "+subject:"Study session from ElevateU"});
  return "https://calendar.google.com/calendar/render?"+args;
}
function escapeText(s:string) {return s.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;");}
function fold(line:string) {
  let length=0;
  let out="";
  const encoder=new TextEncoder();
  for (const ch of line) {
    const bytes=encoder.encode(ch).length;
    if(length+bytes>75) {out+="\r\n ";length=1;}
    length+=bytes;
    out+=ch;
  }
  return out;
}
export function studyCalendarFile(entries:PlannerEntry[],subjects:PlannerSubject[]=[],now=new Date()) {
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//ElevateU//Study Planner//EN","CALSCALE:GREGORIAN"];
  for (const entry of entries) {
    if (entry.status==="skipped" || entry.status==="done") continue;
    const [start,end]=eventTimes(entry);
    lines.push("BEGIN:VEVENT","UID:"+entry.id+"@elevateu-planner","DTSTAMP:"+utc(now),"DTSTART:"+utc(start),"DTEND:"+utc(end),"SUMMARY:"+escapeText(entry.title));
    const subject=subjects.find(s=>s.key===entry.subjectKey);
    if(subject) lines.push("DESCRIPTION:"+escapeText(subject.label));
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n")+"\r\n";
}
