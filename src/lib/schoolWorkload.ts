"use client";
import {assignmentWorkload,type StudentAssignment} from "./studentAssignments";
import {dateKey,dayAt,parsePlanner,type PlannerEntry} from "./studyPlanner";
import {plannerStorageKey} from "./plannedStudy";
import {weekStart} from "./hubWeek";
import {projectUsualWeek} from "./usualWeek";
import {schoolDayBusyBlocks} from "./schoolDayStorage";
import {readPlanPreferences} from "@/components/hub/PlanPreferences";
import {readWeekPreferences} from "@/components/hub/WeekPreferences";
import {readUsualWeek} from "@/components/hub/usualWeekStorage";
import {readExternalCalendars} from "@/components/hub/externalCalendars";
export type SchoolWorkloadSettings={blockMinutes:25|45|60;dailyMinutes:number;horizonDays:number};
const addDay=(date:string,offset:number)=>{const d=dayAt(date);d.setDate(d.getDate()+offset);return dateKey(d);};
export const schoolWorkloadSignature=(rows:readonly Omit<PlannerEntry,"id">[])=>JSON.stringify(rows.map(r=>[r.planKey,r.title,r.date,r.time,r.duration,r.subjectKey??"",r.sourceHref??""]));

export function readSchoolWorkload(owner:string,items:StudentAssignment[],settings:SchoolWorkloadSettings,examDates:readonly string[],now=Date.now()){
  const raw=localStorage.getItem(plannerStorageKey(owner));
  if(raw!==null&&!Array.isArray(JSON.parse(raw)))throw new Error("The planner cannot be read safely.");
  const entries=parsePlanner(raw??"[]");
  if(raw&&JSON.parse(raw).length!==entries.length)throw new Error("Some existing calendar entries cannot be read safely. No assignment blocks were scheduled.");
  const today=dateKey(new Date(now));
  const dates=Array.from({length:settings.horizonDays+1},(_,i)=>addDay(today,i-1));
  const usual=projectUsualWeek(readUsualWeek(owner),dates);
  const external=readExternalCalendars(owner).flatMap(calendar=>calendar.events.map(e=>({...e,time:e.allDay?"00:00":e.time,duration:e.allDay?Math.max(1440,e.duration):e.duration})));
  const busy=[...schoolDayBusyBlocks(owner),...usual.filter(e=>e.kind!=="free").map(e=>({date:e.date,time:e.start,duration:e.duration})),...external.map(e=>({date:e.date,time:e.time,duration:e.duration}))];
  const busyDays=dates.filter(date=>readWeekPreferences(owner,weekStart(date)).busy);
  const pausedSubjects=Object.fromEntries(dates.map(date=>[date,readWeekPreferences(owner,weekStart(date)).paused]));
  return assignmentWorkload(items,{...settings,now,entries,busy,free:usual.filter(e=>e.kind==="free").map(e=>({...e,time:e.start})),examDates,busyDays,pausedSubjects,availability:readPlanPreferences(owner).availability});
}
