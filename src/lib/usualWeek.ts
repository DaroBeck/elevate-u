export const usualWeekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const usualWeekKinds = {
  lesson: "Lesson", club: "Club or activity", commitment: "Other commitment", free: "Free period",
} as const;
export const usualWeekColors = {
  blue: "Blue", mint: "Green", lavender: "Purple", peach: "Orange", rose: "Pink", slate: "Grey",
} as const;
export type UsualWeekKind = keyof typeof usualWeekKinds;
export type UsualWeekColor = keyof typeof usualWeekColors;
export const usualWeekLabels = ["A","B","C","D","E","F","G","H"] as const;
export type UsualWeekLetter = typeof usualWeekLabels[number];
export type AcademicDateRange = { id:string;title:string;startDate:string;endDate:string };
export type UsualWeekSlot = {
  id: string; title: string; day: number; start: string; duration: number;
  kind: UsualWeekKind; color: UsualWeekColor; week: UsualWeekLetter | "both"; subjectPath?: string;
  teacher?:string;room?:string;link?:string;startDate?:string;endDate?:string;termOnly?:boolean;
};
export type UsualWeekException={templateId:string;date:string;kind:"cancelled"|"moved";reason?:string;toDate?:string;start?:string;duration?:number};
export type UsualWeek = { mode: "weekly" | "alternating"; anchor: string; slots: UsualWeekSlot[]; cycleLength?:number; terms?:AcademicDateRange[]; holidays?:AcademicDateRange[]; exceptions?:UsualWeekException[] };
export type UsualWeekEvent = Omit<UsualWeekSlot, "day" | "week"> & { date: string; templateId: string; originalDate?:string; changed?:boolean };
export const emptyUsualWeek: UsualWeek = { mode: "weekly", anchor: "", slots: [] };
export const usualWeekLimit = 400;
export const academicTermLimit=64;
export const academicHolidayLimit=128;

const dayMs = 86_400_000;
function dateNumber(date: string) {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(date)) return NaN;
  const time = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date ? time : NaN;
}
export function isAcademicDate(date:unknown):date is string {return typeof date==="string"&&Number.isFinite(dateNumber(date));}
export function usualWeekDayIndex(date: string) {
  return (new Date(dateNumber(date)).getUTCDay() + 6) % 7;
}
export function mondayForUsualDate(date: string) {
  const time = dateNumber(date);
  return Number.isFinite(time) ? new Date(time - usualWeekDayIndex(date) * dayMs).toISOString().slice(0, 10) : "";
}
export function usualWeekLetter(date: string, anchor: string): "A" | "B" | undefined {
  const day = dateNumber(mondayForUsualDate(date));
  const first = dateNumber(mondayForUsualDate(anchor));
  if (!Number.isFinite(day) || !Number.isFinite(first)) return;
  return Math.abs((day - first) / (7 * dayMs) % 2) === 1 ? "B" : "A";
}
export function usualWeekCycleLength(timetable:UsualWeek) {
  if(timetable.mode==="weekly")return 1;
  return Number.isInteger(timetable.cycleLength)&&(timetable.cycleLength??0)>=2&&(timetable.cycleLength??9)<=usualWeekLabels.length?timetable.cycleLength!:2;
}
export function activeUsualWeekLabels(timetable:UsualWeek):readonly UsualWeekLetter[]{return usualWeekLabels.slice(0,usualWeekCycleLength(timetable));}
export function usualWeekCycleLabel(timetable:UsualWeek,date:string):UsualWeekLetter|undefined {
  if(!isAcademicDate(date))return;
  if(timetable.mode==="weekly")return "A";
  const first=dateNumber(mondayForUsualDate(timetable.anchor)),day=dateNumber(mondayForUsualDate(date));
  if(!Number.isFinite(first)||!Number.isFinite(day))return;
  const count=usualWeekCycleLength(timetable),index=(day-first)/(7*dayMs);
  return usualWeekLabels[((index%count)+count)%count];
}
export function usualTimeMinutes(time: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(-2));
}
export function usualTimeLabel(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
const coursePattern = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

const optionalText=(value:unknown,max:number)=>typeof value==="string"&&!/[\u0000-\u001f\u007f]/.test(value)?value.trim().slice(0,max):"";
export function safeUsualWeekLink(value:unknown):string|undefined {
  if(typeof value!=="string"||value.length>1500||!/^https:\/\//i.test(value)||/[\u0000-\u0020\u007f\\]/.test(value))return;
  try {const url=new URL(value);if(url.protocol==="https:"&&url.hostname&&!url.username&&!url.password)return url.href;}catch{/* invalid link */}
}
export function cleanAcademicDateRange(value:unknown):AcademicDateRange|undefined {
  if(!isRecord(value)||typeof value.id!=="string"||!/^[a-z0-9_-]{1,72}$/i.test(value.id)||!isAcademicDate(value.startDate)||!isAcademicDate(value.endDate)||value.endDate<value.startDate)return;
  const title=optionalText(value.title,100);return title?{id:value.id,title,startDate:value.startDate,endDate:value.endDate}:undefined;
}
function cleanAcademicDates(value:unknown,limit:number):AcademicDateRange[] {
  if(!Array.isArray(value))return [];
  const ranges=new Map<string,AcademicDateRange>();
  for(const row of value.slice(0,limit)){const range=cleanAcademicDateRange(row);if(range&&!ranges.has(range.id))ranges.set(range.id,range);}
  return [...ranges.values()].sort((a,b)=>a.startDate.localeCompare(b.startDate)||a.endDate.localeCompare(b.endDate)||a.title.localeCompare(b.title));
}
export function academicRangeContains(range:AcademicDateRange,date:string){return date>=range.startDate&&date<=range.endDate;}
export function academicTermForDate(timetable:UsualWeek,date:string){return timetable.terms?.find(range=>academicRangeContains(range,date));}
export function academicHolidayForDate(timetable:UsualWeek,date:string){return timetable.holidays?.find(range=>academicRangeContains(range,date));}
export function schoolClosureForDate(timetable:UsualWeek,date:string):string|undefined {
  if(!isAcademicDate(date))return;
  const holiday=academicHolidayForDate(timetable,date);
  if(holiday)return holiday.title;
  if(timetable.terms?.length&&!academicTermForDate(timetable,date))return "Outside recorded terms";
}
export function usualWeekTermOnly(slot:UsualWeekSlot){return slot.termOnly??(slot.kind==="lesson"||slot.kind==="free");}
export function cleanUsualWeekSlot(value: unknown): UsualWeekSlot | undefined {
  if (!isRecord(value)) return;
  const { id, day, start, duration, kind, color, week, subjectPath } = value;
  const title = typeof value.title === "string" ? value.title.trim() : "";
  if (typeof id !== "string" || !/^[a-z0-9_-]{1,72}$/i.test(id) ||
      !title || title.length > 90 || /[\u0000-\u001f]/.test(title) ||
      typeof day !== "number" || !Number.isInteger(day) || day < 0 || day > 6 ||
      typeof start !== "string" || !Number.isFinite(usualTimeMinutes(start)) ||
      typeof duration !== "number" || !Number.isInteger(duration) || duration < 5 || duration > 960 ||
      usualTimeMinutes(start) + duration > 1440 ||
      typeof kind !== "string" || !Object.hasOwn(usualWeekKinds, kind) ||
      typeof color !== "string" || !Object.hasOwn(usualWeekColors, color) ||
      (week !== "both" && !(usualWeekLabels as readonly unknown[]).includes(week))) return;
  // Invalid optional bounds are ignored rather than making a previously
  // legitimate blocking lesson disappear. The editor refuses inconsistent dates.
  const teacher=optionalText(value.teacher,100),room=optionalText(value.room,100),link=safeUsualWeekLink(value.link);
  const startDate=isAcademicDate(value.startDate)?value.startDate:undefined;
  const endDate=isAcademicDate(value.endDate)?value.endDate:undefined;
  const validBounds=!(startDate&&endDate&&startDate>endDate);
  return { id, title, day, start, duration, kind: kind as UsualWeekKind, color: color as UsualWeekColor, week:week as UsualWeekSlot["week"],
    ...(typeof subjectPath === "string" && subjectPath.length < 210 && coursePattern.test(subjectPath) && { subjectPath }),
    ...(teacher&&{teacher}),...(room&&{room}),...(link&&{link}),
    ...(validBounds&&startDate&&{startDate}),...(validBounds&&endDate&&{endDate}),
    ...(typeof value.termOnly==="boolean"&&{termOnly:value.termOnly}) };
}

export const usualWeekExceptionLimit=500;
export function cleanUsualWeekException(value:unknown):UsualWeekException|undefined{
  if(!isRecord(value)||typeof value.templateId!=="string"||!/^[a-z0-9_-]{1,72}$/i.test(value.templateId)||!isAcademicDate(value.date)||!["cancelled","moved"].includes(String(value.kind)))return;
  const reason=optionalText(value.reason,150)||undefined;
  if(value.kind==="cancelled")return {templateId:value.templateId,date:value.date,kind:"cancelled",reason};
  if(!isAcademicDate(value.toDate)||typeof value.start!=="string"||!Number.isFinite(usualTimeMinutes(value.start))||typeof value.duration!=="number"||!Number.isInteger(value.duration)||value.duration<5||value.duration>960||usualTimeMinutes(value.start)+value.duration>1440)return;
  return {templateId:value.templateId,date:value.date,kind:"moved",reason,toDate:value.toDate,start:value.start,duration:value.duration};
}
function cleanUsualWeekExceptions(value:unknown):UsualWeekException[]{
  if(!Array.isArray(value))return [];
  const rows=new Map<string,UsualWeekException>();
  for(const item of value.slice(0,usualWeekExceptionLimit)){const e=cleanUsualWeekException(item);if(e)rows.set(e.templateId+":"+e.date,e);}
  return [...rows.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.templateId.localeCompare(b.templateId));
}
function occurrenceForSlot(timetable:UsualWeek,slot:UsualWeekSlot,date:string,week:UsualWeekLetter|undefined,dayIndex:number):UsualWeekEvent|undefined{
  if(!week||slot.day!==dayIndex||(slot.week!=="both"&&slot.week!==week)||slot.startDate&&date<slot.startDate||slot.endDate&&date>slot.endDate||usualWeekTermOnly(slot)&&schoolClosureForDate(timetable,date))return;
  const {id,day,week:_week,...rest}=slot;
  void day;void _week;
  return {...rest,date,templateId:id,id:"usual-"+id+"-"+date};
}
export function originalUsualOccurrence(timetable:UsualWeek,templateId:string,date:string):UsualWeekEvent|undefined{
  if(!isAcademicDate(date))return;const slot=timetable.slots.find(s=>s.id===templateId);return slot?occurrenceForSlot(timetable,slot,date,usualWeekCycleLabel(timetable,date),usualWeekDayIndex(date)):undefined;
}
export function setUsualWeekException(timetable:UsualWeek,change:UsualWeekException):UsualWeek|undefined{
  const row=cleanUsualWeekException(change);
  if(!row||!originalUsualOccurrence(timetable,row.templateId,row.date))return;
  const next=(timetable.exceptions??[]).filter(e=>e.templateId!==row.templateId||e.date!==row.date);
  if(next.length>=usualWeekExceptionLimit)return;
  return {...timetable,exceptions:[...next,row]};
}
export function restoreUsualWeekOccurrence(timetable:UsualWeek,templateId:string,date:string):UsualWeek{
  return {...timetable,exceptions:(timetable.exceptions??[]).filter(e=>e.templateId!==templateId||e.date!==date)};
}
export function parseUsualWeek(raw: string | null): UsualWeek {
  if (!raw || raw.length > 1_000_000) return emptyUsualWeek;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || !Array.isArray(data.slots)) return emptyUsualWeek;
    const anchor = typeof data.anchor === "string" ? mondayForUsualDate(data.anchor) : "";
    const slots: UsualWeekSlot[] = [];
    const seen = new Set<string>();
    for (const value of data.slots.slice(0, usualWeekLimit)) {
      const slot = cleanUsualWeekSlot(value);
      if (!slot || seen.has(slot.id)) continue;
      slots.push(slot);
      seen.add(slot.id);
    }
    return { mode: data.mode === "alternating" && anchor ? "alternating" : "weekly", anchor, slots,
      ...(typeof data.cycleLength==="number"&&Number.isInteger(data.cycleLength)&&data.cycleLength>=2&&data.cycleLength<=usualWeekLabels.length&&{cycleLength:data.cycleLength}),
      ...(Array.isArray(data.terms)&&{terms:cleanAcademicDates(data.terms,academicTermLimit)}),
      ...(Array.isArray(data.holidays)&&{holidays:cleanAcademicDates(data.holidays,academicHolidayLimit)}),
      ...(Array.isArray(data.exceptions)&&{exceptions:cleanUsualWeekExceptions(data.exceptions)}) };
  } catch {
    return emptyUsualWeek;
  }
}

export function visibleUsualWeekSlots(timetable: UsualWeek, week: UsualWeekLetter) {
  const labels=activeUsualWeekLabels(timetable),active=labels.includes(week)?week:"A";
  return timetable.slots.filter(slot => slot.week === "both" || slot.week === active);
}

export function projectUsualWeek(timetable: UsualWeek, dates: readonly string[]): UsualWeekEvent[] {
  const schedule: UsualWeekEvent[] = [],requested=new Set(dates);
  const changes=new Map((timetable.exceptions??[]).map(e=>[e.templateId+":"+e.date,e]));
  for (const date of requested) {
    if(!isAcademicDate(date))continue;const week=usualWeekCycleLabel(timetable,date),dayIndex=usualWeekDayIndex(date);
    for (const slot of timetable.slots) {
      const original=occurrenceForSlot(timetable,slot,date,week,dayIndex);
      if(original&&!changes.has(slot.id+":"+date))schedule.push(original);
    }
  }
  // A moved class is an explicit one-off, even when the destination is outside
  // a term or the next rotation. If its source no longer exists, do not invent it.
  for(const exception of changes.values()){
    if(exception.kind!=="moved"||!exception.toDate||!requested.has(exception.toDate)||!exception.start||!exception.duration)continue;
    const original=originalUsualOccurrence(timetable,exception.templateId,exception.date);
    if(original)schedule.push({...original,date:exception.toDate,start:exception.start,duration:exception.duration,originalDate:exception.date,changed:true});
  }
  return schedule.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start) || a.title.localeCompare(b.title));
}

/** Upcoming recurring lessons/clubs use the same projection as conflict checks. */
export function nextUsualWeekEvents(timetable:UsualWeek,fromDate:string,days=14):UsualWeekEvent[]{
  if(!isAcademicDate(fromDate)||!Number.isInteger(days)||days<1||days>70)return [];
  const start=dateNumber(fromDate),dates=Array.from({length:days},(_,i)=>new Date(start+i*dayMs).toISOString().slice(0,10));
  return projectUsualWeek(timetable,dates);
}
