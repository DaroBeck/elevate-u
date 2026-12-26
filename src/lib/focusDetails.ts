import {cleanPlantReceipt,type PlantReceipt} from "./focusPlant";
import {cleanIntervals,type FocusInterval} from "./focusTracking";
export type FocusDetails = { subject: string; subjectKey?: string; activity: string; taskId?:string; intervals?:FocusInterval[]; rounds?:number; mode?:"stopwatch"|"countdown"|"pomodoro"; planting?:PlantReceipt };

export const focusTasks = ["Past paper", "Homework", "Topic questions", "Revision notes", "Flashcards", "Other"] as const;

function label(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\p{Cc}\p{Cf}]/gu, "").trim().replace(/\s+/g, " ").slice(0, 72);
}

export function cleanFocusDetails(input: unknown): FocusDetails | undefined {
  if (!input || typeof input !== "object") return;
  const row = input as Partial<FocusDetails>;
  const subject = label(row.subject), activity = label(row.activity);
  if (!subject && !activity) return;
  const subjectKey = typeof row.subjectKey === "string" && /^(?:\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+|custom:[a-z0-9-]{1,60})$/.test(row.subjectKey) &&
    row.subjectKey.length <= 210 ? row.subjectKey : undefined;
  const taskId=typeof row.taskId==="string"&&/^[a-zA-Z0-9:_-]{1,100}$/.test(row.taskId)?row.taskId:undefined;
  const intervals=cleanIntervals(row.intervals);
  const rounds=Number.isInteger(row.rounds)&&row.rounds!>=0&&row.rounds!<=100?row.rounds:undefined;
  const planting=cleanPlantReceipt(row.planting);
  const mode=row.mode==="countdown"||row.mode==="pomodoro"||row.mode==="stopwatch"?row.mode:undefined;
  return { subject, activity, ...(subject && subjectKey ? { subjectKey } : {}),...(taskId?{taskId}:{}),...(intervals?{intervals}:{}),...(rounds!==undefined?{rounds}:{}),...(mode?{mode}:{}),...(planting?{planting}:{}) };
}
