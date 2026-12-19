import {asMinutes,atMinute} from "./plannerCalendar";
import type {PlannerEntry} from "./studyPlanner";

export type Slot = Pick<PlannerEntry,"date"|"time"|"duration">;
export type PlanGesture = "move" | "resize";
const dayMinutes = 24 * 60;
const snapMinutes = 5;
const minDuration = 5;
const maxDuration = 480;
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

export function adjustPlannerSlot(slot:Slot,gesture:PlanGesture,deltaMinutes:number,day=slot.date):Slot {
  if (!Number.isFinite(deltaMinutes) || !dayPattern.test(day)) return slot;
  const start = asMinutes(slot.time);
  if (!Number.isFinite(start) || start < 0 || start >= dayMinutes || !Number.isInteger(slot.duration) || slot.duration < minDuration) return slot;
  const step = Math.round(deltaMinutes / snapMinutes) * snapMinutes;
  if (gesture === "resize") {
    if (!step) return slot;
    const bound = Math.min(maxDuration, dayMinutes - start);
    if (bound < minDuration) return slot;
    return {...slot, duration:Math.max(minDuration, Math.min(bound,slot.duration + step))};
  }
  if (!step && day===slot.date) return slot;
  const time = atMinute(Math.max(0,Math.min(dayMinutes-slot.duration,start+step)));
  return {date:day,time,duration:slot.duration};
}

export function samePlannerSlot(left:Slot,right:Slot) {
  return left.date===right.date && left.time===right.time && left.duration===right.duration;
}
