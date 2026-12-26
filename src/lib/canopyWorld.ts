import { canopyDurations, cleanCanopyPlanText } from "./canopy";

export const roomModes = {
  quiet: {label:"Quiet library",description:"A calm drop-in room. Work at your own pace, and log only your own study."},
  pomodoro: {label:"Pomodoro room",description:"Take a shared focus sprint. The host controls the countdown; each person tracks their own work."},
  subject: {label:"Subject studio",description:"Work alongside friends who are revising the same subject."},
} as const;
export type RoomMode = keyof typeof roomModes;
export type RoomSettings = {mode:RoomMode;subject:string};
export type ScheduledStudy = {id:string;title:string;startsAt:string;minutes:number;attendance?:{going:boolean;count:number}};
export type SharedGardenDay = {seat:number;day:string;you:boolean};
export type CanopyWorld = {
  settings:RoomSettings | null;
  sessions:ScheduledStudy[] | null;
  garden:SharedGardenDay[] | null;
  gardenTarget?:number|null;
  league?:CanopyLeague|null;
  serverTime:number;
};
export const initialRoomSettings:RoomSettings={mode:"quiet",subject:""};

export function parseRoomSettings(input:Record<string,unknown>):RoomSettings|undefined {
  const {mode}=input;
  if(typeof mode!=="string" || !Object.hasOwn(roomModes,mode)) return;
  const subject=mode==="subject"?cleanCanopyPlanText(input.subject,60,1):"";
  if(subject===undefined) return;
  return {mode:mode as RoomMode,subject};
}
export function parseScheduledStudy(input:Record<string,unknown>,now:number,durations:readonly number[]=canopyDurations): Omit<ScheduledStudy,"id">|undefined {
  const title=cleanCanopyPlanText(input.title,80,2), minutes=input.minutes;
  const startsAt=typeof input.startsAt==="string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(input.startsAt)?Date.parse(input.startsAt):NaN;
  if(!title || typeof minutes!=="number" || !durations.includes(minutes) || !Number.isFinite(startsAt)
    || startsAt<=now || startsAt>now+60*86_400_000 || new Date(startsAt).toISOString()!==input.startsAt) return;
  return {title,minutes,startsAt:new Date(startsAt).toISOString()};
}
export const canopyGardenMinimumSeconds=5*60;
export const canopyGardenWeeklyTarget=5;
export const canopyGardenTargets=[3,5,8,12,20] as const;
export const validGardenTarget=(target:unknown):target is number=>typeof target==="number"&&canopyGardenTargets.some(value=>target===value);
export const canopyGardenMilestones=[
  {count:1,label:"First seed",plant:"Seedling"},
  {count:5,label:"Window box",plant:"Wildflowers"},
  {count:15,label:"Greenhouse",plant:"Fern"},
  {count:30,label:"Orchard",plant:"Apple tree"},
  {count:60,label:"Woodland",plant:"Oak tree"},
] as const;
const ukDay=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"});
export const gardenDate=(time:number)=>ukDay.format(time);
const validGardenDay=(day:string)=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day+"T00:00:00Z"))&&new Date(day+"T00:00:00Z").toISOString().slice(0,10)===day;
export function gardenWeekStart(now:number) {
  const midnight=Date.parse(gardenDate(now)+"T00:00:00Z");
  return new Date(midnight-((new Date(midnight).getUTCDay()+6)%7)*86_400_000).toISOString().slice(0,10);
}
export function summarizeCanopyGarden(days:SharedGardenDay[],now:number) {
  const today=gardenDate(now), start=gardenWeekStart(now);
  const distinct=new Map<string,SharedGardenDay>();
  for (const day of days) if(Number.isInteger(day.seat) && day.seat>=1 && day.seat<=8 && validGardenDay(day.day) && day.day<=today)
    distinct.set(`${day.seat}:${day.day}`,day);
  const values=[...distinct.values()];
  const weekly=values.filter(row=>row.day>=start);
  const personal=values.filter(row=>row.you);
  const distinctSeatsByDay=new Map<string,Set<number>>();
  for(const row of values){
    const seats=distinctSeatsByDay.get(row.day)??new Set<number>();
    seats.add(row.seat);distinctSeatsByDay.set(row.day,seats);
  }
  const togetherDays=[...distinctSeatsByDay].filter(([,seats])=>seats.size>1).map(([day])=>day);
  const contributors=new Set(values.map(row=>row.seat)).size;
  const weeksWithActivity=new Set(values.map(row=>gardenWeekStart(gardenDayTimestamp(row.day)))).size;
  return {total:values.length,weekly:weekly.length,mine:personal.length,togetherDays:togetherDays.length,weeklyTogether:togetherDays.filter(day=>day>=start).length,contributors,weeksWithActivity,
    contributedToday:personal.some(row=>row.day===today),milestones:canopyGardenMilestones.filter(m=>values.length>=m.count)};
}

/** A personal grove tree requires a genuine shared study day by you and at
 * least one other member. A stable UK-day timestamp avoids repeat awards. */
export function gardenDaysTogether(days:SharedGardenDay[],now:number) {
  const today=gardenDate(now);
  const others=new Set(days.filter(row=>!row.you).map(row=>row.day));
  return [...new Set(days.filter(row=>row.you&&others.has(row.day)&&row.day<=today&&validGardenDay(row.day)).map(row=>row.day))].sort();
}
export function gardenDayTimestamp(day:string) {
  const utc=Date.parse(day+"T00:00:00Z");
  return gardenDate(utc-3_600_000)===day?utc-3_600_000:utc;
}


/** Canopy XP is distinct from private Study World XP. Only completed shared
 * stopwatch days AFTER an independent league opt-in are passed by the server.
 * A daily cap means longer hours, more sessions and self-reported logs never
 * increase an individual's rank. No points are accepted from the client. */
export const canopyXPPerDay=20;
export type CanopyXPPeriod="week"|"month";
export type CanopyXPRow={seat:number;you:boolean;days:number;xp:number;rank:number};
export type CanopyLeague={
  optedIn:boolean;participants:number;earnedToday:boolean;week:CanopyXPRow[];month:CanopyXPRow[];
};
export function rankCanopyXP(days:SharedGardenDay[],now:number,period:CanopyXPPeriod):CanopyXPRow[] {
  const today=gardenDate(now);
  const starts=period==="week"?gardenWeekStart(now):today.slice(0,7)+"-01";
  const bySeat=new Map<number,{you:boolean;days:Set<string>}>();
  for(const row of days) {
    if(!Number.isInteger(row.seat)||row.seat<1||row.seat>8||!validGardenDay(row.day)||row.day<starts||row.day>today)continue;
    const value=bySeat.get(row.seat)??{you:row.you,days:new Set<string>()};
    value.days.add(row.day);bySeat.set(row.seat,value);
  }
  const sorted=[...bySeat].map(([seat,value])=>({seat,you:value.you,days:value.days.size,xp:value.days.size*canopyXPPerDay}))
    .sort((a,b)=>b.xp-a.xp||a.seat-b.seat);
  let rank=0;
  return sorted.map((row,i)=>{
    if(i===0||row.xp!==sorted[i-1].xp)rank=i+1;
    return {...row,rank};
  });
}
export function summarizeCanopyLeague(days:SharedGardenDay[],now:number,optedIn:boolean,participants:number):CanopyLeague {
  const eligible=optedIn?days:days.filter(row=>!row.you);
  return {optedIn,participants,earnedToday:optedIn&&eligible.some(row=>row.you&&row.day===gardenDate(now)),
    week:rankCanopyXP(eligible,now,"week"),month:rankCanopyXP(eligible,now,"month")};
}

/** One-off calendar file: no private room identifier, member data or invite
 * link is included. Export is user-initiated and does not create reminders. */
export function canopyCalendarEvent(session:ScheduledStudy,now:number) {
  const stamp=(time:number)=>new Date(time).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
  const safe=session.title.replace(/\\/g,"\\\\").replace(/\r\n|[\r\n]/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;");
  const start=Date.parse(session.startsAt);
  const id=session.id.replace(/[^a-f0-9-]/gi,"");
  return [
    "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//ElevateU//Canopy//EN","CALSCALE:GREGORIAN","BEGIN:VEVENT",
    "UID:canopy-"+id+"@elevateu","DTSTAMP:"+stamp(now),"DTSTART:"+stamp(start),"DTEND:"+stamp(start+session.minutes*60_000),
    "SUMMARY:"+safe,"DESCRIPTION:Open Canopy on ElevateU to study when ready.","END:VEVENT","END:VCALENDAR",""
  ].join("\r\n");
}
