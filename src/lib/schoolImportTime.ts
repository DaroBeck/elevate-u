/** Preserve exact instants from an authorised calendar snapshot. Floating
 * iCalendar times remain local wall times; an unknown/custom timezone or
 * ambiguous DST instant is never silently reinterpreted as UTC. */
export type SchoolDeadlineMode = "date" | "floating" | "instant" | "needs-review";
export type SchoolDeadline = { date: string; time?: string; dueTime?: string; dueAt?: number; mode: SchoolDeadlineMode; sourceZone?: string };
export function validSchoolDate(value: string): boolean {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const y = Number(value.slice(0,4)), m = Number(value.slice(5,7)), d=Number(value.slice(8,10));
  return m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate();
}
export function validSchoolClock(value: string): boolean { return /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value); }
export function localSchoolZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; }
}
const formatters = new Map<string,Intl.DateTimeFormat>();
function formatter(zone: string) {
  if (!zone || zone.length>100) return;
  try {
    if (formatters.has(zone)) return formatters.get(zone);
    const fmt = new Intl.DateTimeFormat("en-GB", {timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
    if (formatters.size<100) formatters.set(zone,fmt);
    return fmt;
  } catch { return; }
}
export function schoolZoneKnown(zone: string): boolean { return Boolean(formatter(zone)); }
function wallNumber(date:string,clock:string) {
  const [y,m,d]=date.split("-").map(Number),[h,min,sec=0]=clock.split(":").map(Number);
  return Date.UTC(y,m-1,d,h,min,sec);
}
function inZone(time:number,zone:string):{date:string;clock:string}|undefined {
  try {
    const fmt=formatter(zone); if(!fmt)return;
    const parts=Object.fromEntries(fmt.formatToParts(time).map(p=>[p.type,p.value]));
    const date=parts.year+"-"+parts.month+"-"+parts.day,clock=parts.hour+":"+parts.minute+":"+parts.second;
    return validSchoolDate(date)&&validSchoolClock(clock)?{date,clock}:undefined;
  } catch { return; }
}
/** Find every instant matching the source's civil date and clock. Includes
 * both sides of a clock change so gaps/folds are detected, never guessed. */
export function possibleSchoolInstants(date:string,clock:string,zone:string):number[] {
  if(!validSchoolDate(date)||!validSchoolClock(clock)||!schoolZoneKnown(zone))return [];
  const target=wallNumber(date,clock), wantedClock=clock.length===5?clock+":00":clock, offsets=new Set<number>();
  for(let h=-48;h<=48;h+=6){
    const probe=target+h*3600000,p=inZone(probe,zone);
    if(p)offsets.add(wallNumber(p.date,p.clock)-probe);
  }
  return [...offsets].map(offset=>target-offset).filter(instant=>{
    const p=inZone(instant,zone);return p?.date===date&&p.clock===wantedClock;
  }).sort((a,b)=>a-b);
}
function fromInstant(instant:number,sourceDate:string,sourceClock:string,sourceZone:string,targetZone:string):SchoolDeadline {
  const p=inZone(instant,targetZone);
  const time=sourceClock+" "+sourceZone;
  if(!p)return {date:sourceDate,time,dueTime:sourceClock.slice(0,5),mode:"needs-review",sourceZone};
  return {date:p.date,time,dueTime:p.clock.slice(0,5),dueAt:instant,mode:"instant",sourceZone};
}
/** Interpret a timed source value. Date-only is never automatically given a
 * time. A local floating clock keeps its local date/time. Unknown timezone
 * identifiers or ambiguous/nonexistent DST times require explicit editing. */
export function schoolDeadline(date:string,clock:string|undefined,sourceZone:string|undefined,targetZone=localSchoolZone()):SchoolDeadline|undefined {
  if(!validSchoolDate(date))return;
  if(!clock)return {date,mode:"date"};
  if(!validSchoolClock(clock))return;
  const normalized=clock.endsWith(":00")&&clock.length===8?clock.slice(0,5):clock;
  if(!sourceZone||sourceZone.toLowerCase()==="local"){
    // The local assignment field is minute-based. For a floating clock
    // containing non-zero seconds, require explicit minute mapping rather
    // than pretending it has an unambiguous UTC instant.
    const needsReview=clock.length===8&&!clock.endsWith(":00");
    return {date,dueTime:clock.slice(0,5),time:normalized+(needsReview?" (floating local time; minute confirmation needed)":" (floating local time)"),mode:needsReview?"needs-review":"floating"};
  }
  const zone=sourceZone.trim();
  // Explicit RFC3339 offsets are exact (including non-hour offsets). -00:00
  // denotes unknown local offset, not a claim of UTC.
  if(/^[+-]\d{2}:\d{2}$/.test(zone)&&zone!=="-00:00"){
    const h=Number(zone.slice(1,3)),m=Number(zone.slice(4,6));
    if(h<=23&&m<=59){const offset=(h*60+m)*(zone[0]==="-"?-1:1);return fromInstant(wallNumber(date,clock)-offset*60000,date,normalized,zone,targetZone);}
  }
  const canonicalZone=zone==="Z"?"UTC":zone;
  const matches=possibleSchoolInstants(date,clock,canonicalZone);
  if(matches.length===1)return fromInstant(matches[0],date,normalized,canonicalZone,targetZone);
  return {date,dueTime:clock.slice(0,5),time:normalized+" "+zone+" (timezone needs review)",mode:"needs-review",sourceZone:zone};
}
/** Parse only explicit unambiguous formats. No Date.parse of arbitrary
 * formats, locale-specific dates or guessed UTC. */
export function parseSchoolDateTime(value:string,targetZone=localSchoolZone()):SchoolDeadline|undefined {
  const match=/^(20\d{2}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?(Z|[+-]\d{2}:\d{2})?$/.exec(value);
  return match?schoolDeadline(match[1],match[2]+":"+match[3]+(match[4]?":"+match[4]:""),match[5],targetZone):undefined;
}
