import { cleanUsualWeekSlot,usualWeekDays,usualTimeMinutes,usualWeekLimit,type UsualWeek,type UsualWeekSlot,type UsualWeekKind } from "./usualWeek";
import { parseSchoolCsvRecords,latestSchoolCalendarRecords,schoolIcsDate,schoolImportFingerprint,schoolImportLink,unescapeSchoolIcs,SchoolImportError,SCHOOL_IMPORT_MAX_BYTES,type SchoolImportSource } from "./schoolImport";
import { localSchoolZone,validSchoolDate } from "./schoolImportTime";
export type SchoolWeekMapping=""|"both"|"A"|"B"|"C"|"D"|"E"|"F"|"G"|"H";
export type TimetableDraft={key:string;title:string;day:number;start:string;duration:number;week:SchoolWeekMapping;kind:UsualWeekKind;subject?:string;subjectPath?:string;teacher?:string;room?:string;link?:string;startDate?:string;endDate?:string;sourceDate?:string;sourceTime?:string};
export type TimetableSnapshot={rows:TimetableDraft[];warnings:string[];skipped:number;format:"csv"|"ics"};
const text=(s:string|undefined,max:number)=>s?.trim().replace(/[\x00-\x1f\x7f]/g,"").slice(0,max)||"";
const header=(s:string)=>s.trim().toLowerCase().replace(/[^a-z0-9]/g,"");
const weekLabels=["A","B","C","D","E","F","G","H"] as const;
const kinds=["lesson","club","commitment","free"] as const;
function week(value:string):SchoolWeekMapping {
  const v=value.trim().toUpperCase();
  if(!v||v==="BOTH"||v==="ALL"||v==="EVERY WEEK")return "both";
  if(weekLabels.includes(v as typeof weekLabels[number]))return v as SchoolWeekMapping;
  return "";
}
function day(value:string) {
  if(/^[1-7]$/.test(value))return Number(value)-1;
  return usualWeekDays.findIndex(d=>d.toLowerCase()===value.trim().toLowerCase()||d.slice(0,3).toLowerCase()===value.trim().toLowerCase());
}
function endMinutes(value:string){return value==="24:00"?1440:usualTimeMinutes(value);}
function validSlotTime(start:string,duration:number){
  const from=usualTimeMinutes(start);
  return Number.isFinite(from)&&Number.isInteger(duration)&&duration>=5&&duration<=960&&from+duration<=1440;
}
function notice(result:TimetableSnapshot,message:string){result.skipped++;if(result.warnings.length<20)result.warnings.push(message);}
function keyFor(source:SchoolImportSource,suffix:string){return "import-"+schoolImportFingerprint(source+"|timetable|"+suffix);}
function parseTimetableCsv(input:string,source:SchoolImportSource):TimetableSnapshot {
  const records=parseSchoolCsvRecords(input);
  if(!records.length)throw new SchoolImportError("The timetable CSV is empty.");
  const headers=records[0].map(header),names=headers.filter(Boolean);
  if(new Set(names).size!==names.length)throw new SchoolImportError("The timetable CSV has duplicate column names.");
  const find=(...aliases:string[])=>aliases.map(a=>headers.indexOf(a)).find(i=>i>=0)??-1;
  const titleCol=find("title","class","lesson","classroom","name"),dayCol=find("day","weekday"),startCol=find("start","starttime"),endCol=find("end","endtime"),durationCol=find("duration","durationminutes","minutes");
  if([titleCol,dayCol,startCol].some(i=>i<0)||(endCol<0&&durationCol<0))throw new SchoolImportError("Use the weekly timetable template with title, day, start and end (or duration_minutes).");
  const weekCol=find("week","cycle"),subjectCol=find("subject","course","subjectpath"),teacherCol=find("teacher"),roomCol=find("room","location"),kindCol=find("kind","type"),fromCol=find("startdate","fromdate"),toCol=find("enddate","todate"),linkCol=find("link","url");
  const result:TimetableSnapshot={rows:[],warnings:[],skipped:0,format:"csv"};
  for(const [index,record] of records.slice(1).entries()){
    if(result.rows.length>=150){notice(result,"Only 150 timetable entries can be previewed. Split larger files.");continue;}
    const v=(col:number)=>col>=0?record[col]?.trim()||"":"";
    const title=text(v(titleCol),90),weekday=day(v(dayCol)),start=v(startCol),end=v(endCol),durationRaw=v(durationCol);
    const duration=end?endMinutes(end)-usualTimeMinutes(start):/^\d{1,4}$/.test(durationRaw)?Number(durationRaw):NaN;
    const mapping=week(v(weekCol)),kind=(v(kindCol).toLowerCase()||"lesson") as UsualWeekKind;
    const startDate=v(fromCol),endDate=v(toCol);
    if(!title||weekday<0||!validSlotTime(start,duration)||!mapping||!kinds.includes(kind)||
      (end&&durationRaw&&Number(durationRaw)!==duration)||
      (startDate&&!validSchoolDate(startDate))||(endDate&&!validSchoolDate(endDate))||
      (startDate&&endDate&&endDate<startDate)){
      notice(result,"Row "+(index+2)+": check title, weekday, time, cycle, kind and optional date range.");continue;
    }
    const link=schoolImportLink(v(linkCol));
    if(v(linkCol)&&!link&&result.warnings.length<20)result.warnings.push("Row "+(index+2)+": unsafe or invalid link omitted.");
    result.rows.push({key:keyFor(source,"csv-"+index+"|"+title+"|"+weekday+"|"+start),title,day:weekday,start,duration,week:mapping,kind,
      subject:text(v(subjectCol),210)||undefined,teacher:text(v(teacherCol),100)||undefined,room:text(v(roomCol),100)||undefined,
      link,startDate:startDate||undefined,endDate:endDate||undefined});
  }
  return result;
}
function calendarDay(date:string){return (new Date(date+"T00:00:00Z").getUTCDay()+6)%7;}
function parseTimetableIcs(input:string,source:SchoolImportSource,targetZone:string):TimetableSnapshot{
  const result:TimetableSnapshot={rows:[],warnings:["Dated calendar events are suggestions only. Pick a timetable cycle for each selected event to intentionally turn it into a repeating slot. Use Plan calendar import for real one-off dates or recurring iCalendar rules without converting them."],skipped:0,format:"ics"};
  const seen=new Set<string>();
  const latest=latestSchoolCalendarRecords(input);
  if(latest.duplicates){result.skipped+=latest.duplicates;result.warnings.push(latest.duplicates+" duplicate calendar revisions omitted; only the latest revision is considered.");}
  for(const [index,component] of latest.records.entries()){
    if(result.rows.length>=150){notice(result,"Only 150 timetable entries can be previewed. Split larger files.");continue;}
    if(component.kind!=="calendar-event")continue;
    const prop=(name:string)=>component.props.find(p=>p.name===name);
    const field=(name:string)=>unescapeSchoolIcs(prop(name)?.value||"");
    if(field("STATUS").toUpperCase()==="CANCELLED"){notice(result,"Cancelled calendar event omitted.");continue;}
    // Recurrence rules (including finite and exception schedules) must not
    // turn into an indefinite usual-week pattern. The user can use Plan's
    // dated calendar import or a stated weekly template instead.
    if(prop("RRULE")||prop("RDATE")||prop("EXRULE")){notice(result,"Event "+(index+1)+": recurring series omitted; use Plan's calendar import or the weekly CSV template.");continue;}
    const title=text(field("SUMMARY"),90),start=schoolIcsDate(prop("DTSTART"),targetZone),end=schoolIcsDate(prop("DTEND"),targetZone);
    if(!title||!start?.dueTime||!end?.dueTime||start.mode==="needs-review"||end.mode==="needs-review"||
      start.date!==end.date||Boolean(start.dueAt)!==Boolean(end.dueAt)){
      notice(result,"Event "+(index+1)+": requires unambiguous same-day start and end times.");continue;
    }
    const duration=usualTimeMinutes(end.dueTime)-usualTimeMinutes(start.dueTime);
    // Usual Week displays minute precision; don't silently shorten an
    // exact interval across a clock change or discard seconds.
    if(!validSlotTime(start.dueTime,duration)||
      (start.dueAt!==undefined&&end.dueAt!==undefined&&(end.dueAt-start.dueAt!==duration*60000||start.dueAt%60000!==0||end.dueAt%60000!==0))||
      (start.mode==="floating"&&[field("DTSTART"),field("DTEND")].some(value=>/T\d{4}(?!00)\d{2}/.test(value)))){
      notice(result,"Event "+(index+1)+": invalid or non-minute-local lesson duration.");continue;
    }
    const identity=field("UID")+"|"+field("RECURRENCE-ID")+"|"+start.date+"|"+start.dueTime+"|"+title;
    if(seen.has(identity)){notice(result,"Duplicate event omitted.");continue;}seen.add(identity);
    result.rows.push({key:keyFor(source,identity),title,day:calendarDay(start.date),start:start.dueTime,duration,week:"",kind:"lesson",sourceDate:start.date,sourceTime:[start.time,end.time].filter(Boolean).join(" – "),
      subject:text(field("CATEGORIES"),210)||undefined,room:text(field("LOCATION"),100)||undefined,link:schoolImportLink(field("URL").trim())});
  }
  return result;
}
export function parseSchoolTimetable(input:string,source:SchoolImportSource,fileName?:string,targetZone=localSchoolZone()):TimetableSnapshot{
  if(new TextEncoder().encode(input).byteLength>SCHOOL_IMPORT_MAX_BYTES)throw new SchoolImportError("This snapshot exceeds 2 MB.");
  const body=input.trim();
  if(!body)throw new SchoolImportError("Choose a timetable snapshot or paste its contents.");
  return /\.ics$/i.test(fileName||"")||(!/\.csv$/i.test(fileName||"")&&/^(?:\uFEFF)?BEGIN:VCALENDAR/i.test(body))
    ?parseTimetableIcs(body,source,targetZone):parseTimetableCsv(body,source);
}
export function schoolWeekMappings(timetable:UsualWeek):readonly SchoolWeekMapping[]{
  return timetable.mode==="weekly"?["both"]:["both",...weekLabels.slice(0,Math.max(2,Math.min(8,timetable.cycleLength??2)))];
}
function sameCycle(a:string,b:string){return a==="both"||b==="both"||a===b;}
function sameSpan(a:UsualWeekSlot,b:UsualWeekSlot) {
  const timeA=usualTimeMinutes(a.start),timeB=usualTimeMinutes(b.start);
  return a.day===b.day&&sameCycle(a.week,b.week)&&timeA<timeB+b.duration&&timeB<timeA+a.duration;
}
type DatedSlot=UsualWeekSlot&{startDate?:string;endDate?:string};
function overlapDates(a:DatedSlot,b:DatedSlot){
  return (a.startDate??"")<=(b.endDate??"9999")&&(b.startDate??"")<=(a.endDate??"9999");
}
export function mergeSchoolTimetable(timetable:UsualWeek,rows:readonly TimetableDraft[]){
  const slots=[...timetable.slots],outcomes:{key:string;state:"added"|"duplicate"|"conflict"|"invalid"|"full"}[]=[];
  for(const row of rows){
    if(!schoolWeekMappings(timetable).includes(row.week)){outcomes.push({key:row.key,state:"invalid"});continue;}
    const color=row.kind==="lesson"?"blue":row.kind==="free"?"slate":row.kind==="club"?"mint":"peach";
    const slot=cleanUsualWeekSlot({id:row.key,title:row.title,day:row.day,start:row.start,duration:row.duration,kind:row.kind,color,week:row.week,
      subjectPath:row.subjectPath,teacher:row.teacher,room:row.room,link:row.link,startDate:row.startDate,endDate:row.endDate,termOnly:row.kind==="lesson"||row.kind==="free"});
    if(!slot){outcomes.push({key:row.key,state:"invalid"});continue;}
    const equivalent=slots.some(other=>other.id===slot.id||other.title.toLowerCase()===slot.title.toLowerCase()&&other.day===slot.day&&other.start===slot.start&&other.duration===slot.duration&&other.week===slot.week&&other.subjectPath===slot.subjectPath&&overlapDates(other,slot));
    if(equivalent){outcomes.push({key:row.key,state:"duplicate"});continue;}
    if(slots.some(other=>sameSpan(other,slot)&&overlapDates(other,slot))){outcomes.push({key:row.key,state:"conflict"});continue;}
    if(slots.length>=usualWeekLimit){outcomes.push({key:row.key,state:"full"});continue;}
    slots.push(slot);outcomes.push({key:row.key,state:"added"});
  }
  return {timetable:{...timetable,slots},outcomes};
}
export const SCHOOL_TIMETABLE_CSV_TEMPLATE=
  "title,day,start,end,week,subject,teacher,room,kind,start_date,end_date,link\r\n"+
  "Example lesson,Monday,09:00,10:00,both,Biology,,Lab 1,lesson,,,\r\n";
