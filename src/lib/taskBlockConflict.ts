"use client";
import {plannerStorageKey} from "./plannedStudy";
import {parsePlanner} from "./studyPlanner";
import {slotsOverlap} from "./revisionGuide";
import {projectUsualWeek} from "./usualWeek";
import {schoolDayBusyBlocks} from "./schoolDayStorage";
import {readUsualWeek} from "@/components/hub/usualWeekStorage";
import {readExternalCalendars} from "@/components/hub/externalCalendars";
import {taskDateAfter} from "./taskDesk";
/** A dry-run of the calendar overlap rules used at actual scheduling. */
export function readTaskBlockConflict(owner:string,date:string,time:string,duration:number):string|undefined{
 try{
   const raw=localStorage.getItem(plannerStorageKey(owner))??"[]",input=JSON.parse(raw),existing=parsePlanner(raw);
   if(!Array.isArray(input)||input.length!==existing.length)return "Existing planner data could not be read safely.";
   const usual=projectUsualWeek(readUsualWeek(owner),[taskDateAfter(date,-1),date]).filter(r=>r.kind!=="free").map(r=>({...r,time:r.start}));
   const external=readExternalCalendars(owner).flatMap(c=>c.events.map(e=>({...e,time:e.allDay?"00:00":e.time,duration:e.allDay?Math.max(e.duration,1440):e.duration})));
   const hit=[...existing.filter(e=>e.status!=="skipped"),...usual,...external,...schoolDayBusyBlocks(owner)].find(e=>slotsOverlap({date,time,duration,title:"New work block"},e));
   return hit?"This overlaps "+(hit.title||"an existing calendar commitment")+". Choose another time.":undefined;
 }catch{return "Could not check your calendar safely.";}
}
