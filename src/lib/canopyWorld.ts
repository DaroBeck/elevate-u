import { canopyDurations, cleanCanopyPlanText } from "./canopy";

export const roomModes = {
  quiet: {label:"Quiet library",description:"A calm drop-in room. Work at your own pace, and log only your own study."},
  pomodoro: {label:"Pomodoro room",description:"Take a shared focus sprint. The host controls the countdown; each person tracks their own work."},
  subject: {label:"Subject studio",description:"Work alongside friends who are revising the same subject."},
} as const;
export type RoomMode = keyof typeof roomModes;
export type RoomSettings = {mode:RoomMode;subject:string};
export type ScheduledStudy = {id:string;title:string;startsAt:string;minutes:number};
export type SharedGardenDay = {seat:number;day:string;you:boolean};
export type CanopyWorld = {
  settings:RoomSettings | null;
  sessions:ScheduledStudy[] | null;
  garden:SharedGardenDay[] | null;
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
export function parseScheduledStudy(input:Record<string,unknown>,now:number): Omit<ScheduledStudy,"id">|undefined {
  const title=cleanCanopyPlanText(input.title,80,2), minutes=input.minutes;
  const startsAt=typeof input.startsAt==="string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(input.startsAt)?Date.parse(input.startsAt):NaN;
  if(!title || typeof minutes!=="number" || !canopyDurations.some(n=>n===minutes) || !Number.isFinite(startsAt)
    || startsAt<=now || startsAt>now+60*86_400_000 || new Date(startsAt).toISOString()!==input.startsAt) return;
  return {title,minutes,startsAt:new Date(startsAt).toISOString()};
}
export const canopyGardenMinimumSeconds=5*60;
export const canopyGardenWeeklyTarget=5;
export const canopyGardenMilestones=[
  {count:1,label:"First seed",plant:"Seedling"},
  {count:5,label:"Window box",plant:"Wildflowers"},
  {count:15,label:"Greenhouse",plant:"Fern"},
  {count:30,label:"Orchard",plant:"Apple tree"},
  {count:60,label:"Woodland",plant:"Oak tree"},
] as const;
const ukDay=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"});
export const gardenDate=(time:number)=>ukDay.format(time);
export function gardenWeekStart(now:number) {
  const midnight=Date.parse(gardenDate(now)+"T00:00:00Z");
  return new Date(midnight-((new Date(midnight).getUTCDay()+6)%7)*86_400_000).toISOString().slice(0,10);
}
export function summarizeCanopyGarden(days:SharedGardenDay[],now:number) {
  const today=gardenDate(now), start=gardenWeekStart(now);
  const distinct=new Map<string,SharedGardenDay>();
  for (const day of days) if(day.seat>=1 && day.seat<=8 && /^\d{4}-\d{2}-\d{2}$/.test(day.day) && day.day<=today)
    distinct.set(`${day.seat}:${day.day}`,day);
  const values=[...distinct.values()];
  const weekly=values.filter(row=>row.day>=start);
  const personal=values.filter(row=>row.you);
  return {total:values.length,weekly:weekly.length,mine:personal.length,
    contributedToday:personal.some(row=>row.day===today),milestones:canopyGardenMilestones.filter(m=>values.length>=m.count)};
}

/** A personal grove tree requires a genuine shared study day by you and at
 * least one other member. A stable UK-day timestamp avoids repeat awards. */
export function gardenDaysTogether(days:SharedGardenDay[],now:number) {
  const today=gardenDate(now);
  const others=new Set(days.filter(row=>!row.you).map(row=>row.day));
  return [...new Set(days.filter(row=>row.you&&others.has(row.day)&&row.day<=today&&/^\d{4}-\d{2}-\d{2}$/.test(row.day)).map(row=>row.day))].sort();
}
export function gardenDayTimestamp(day:string) {
  const utc=Date.parse(day+"T00:00:00Z");
  return gardenDate(utc-3_600_000)===day?utc-3_600_000:utc;
}
