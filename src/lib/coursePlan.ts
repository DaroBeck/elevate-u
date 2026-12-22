import { busyWeekSlots } from "./hubWeek";
import { allowedSlot, realisticPlan, type Availability, type PlanExam, type PreviewAdjustment, type Suggestion } from "./realisticPlan";
import { slotsOverlap } from "./revisionGuide";
import { dateKey, type PlannerEntry } from "./studyPlanner";
import type { StudySubject } from "./studyWorkspace";

export type CoursePlanUnit={ key:string; title:string; item?:string };
export type CoursePlanRequest={ course:StudySubject; title:string; units:CoursePlanUnit[] };
export type CoursePlanSuggestion=Suggestion & {planKey:string; sourceHref:string};
const pathPattern=/^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
export const coursePlanIdPattern=/^[a-f0-9-]{36}$/;
export const coursePlanRequestKey=(id:string)=>"elevateu:course-plan-request:v1:"+id;
const plain=(value:unknown,max:number)=>typeof value==="string"?value.trim().slice(0,max):"";

export function parseCoursePlanRequest(raw:string|null):CoursePlanRequest|undefined {
  try {
    if(!raw || raw.length>65536)return;
    const input=JSON.parse(raw);
    if(!input||typeof input!=="object"||!input.course||!Array.isArray(input.units))return;
    const path=plain(input.course.path,210), name=plain(input.course.name,110), level=plain(input.course.level,50), board=plain(input.course.board,100);
    const title=plain(input.title,160);
    if(!pathPattern.test(path)||!name||!title)return;
    const seen=new Set<string>();
    const units=input.units.slice(0,150).flatMap((unit:unknown):CoursePlanUnit[]=>{
      if(!unit||typeof unit!=="object")return [];
      const data=unit as Record<string,unknown>;
      const key=plain(data.key,480),title=plain(data.title,160),item=plain(data.item,300);
      if(!key||!title||seen.has(key)||/[\u0000-\u001f]/.test(key))return [];
      seen.add(key);
      return [{key,title,...(item?{item}:{})}];
    });
    if(units.length)return {course:{path,name,level,board},title,units};
  }catch{/* Invalid or expired draft */}
}

export function coursePlanKey(request:CoursePlanRequest,unit:CoursePlanUnit) {
  return request.course.path+"|"+unit.key;
}
export function coursePlanLink(request:CoursePlanRequest,unit:CoursePlanUnit) {
  return request.course.path+"/full-course"+(unit.item?"?"+new URLSearchParams({item:unit.item}):"");
}
type PlanInputs={
  request:CoursePlanRequest; existing:readonly PlannerEntry[]; exams:readonly PlanExam[]; now:number;
  availability:Availability; busy:boolean; pausedPaths:readonly string[]; duration:number; limit:number;
  adjustment?:PreviewAdjustment; exclude?:readonly string[]; keep?:readonly CoursePlanSuggestion[];
  skip?:readonly string[]; only?:string;
};

export function buildCoursePlan({request,existing,exams,now,availability,busy,pausedPaths,duration,limit,adjustment,exclude,keep=[],skip=[],only}:PlanInputs):CoursePlanSuggestion[] {
  if(pausedPaths.includes(request.course.path))return [];
  const busyLimit=busy?busyWeekSlots(existing,dateKey(new Date(now))):undefined;
  const remaining=Math.min(limit,busyLimit?.remaining??3,3)-keep.length;
  if(remaining<=0)return [];
  // Historical entries, including skipped or completed work, are not carried forward.
  const planned=new Set([...existing,...keep].map(entry=>entry.planKey));
  const units=request.units.filter(unit=>{
    const key=coursePlanKey(request,unit);
    return (!only||only===key)&&!planned.has(key)&&!skip.includes(key);
  });
  if(!units.length)return [];
  const suggestions=realisticPlan({subjects:[{key:request.course.path,label:request.course.name}],existing,exams,now,availability,
    duration:busy?Math.min(15,duration):duration,limit:Math.min(remaining,units.length),before:busyLimit?.before,adjustment,exclude,keep});
  return suggestions.map((slot,i)=>{
    const unit=units[i];
    return {...slot,title:unit.title.slice(0,100),planKey:coursePlanKey(request,unit),sourceHref:coursePlanLink(request,unit),
      reason:slot.reason.startsWith("Verified exam:")?slot.reason:"Fits your availability and avoids the exams and study sessions on your plan."};
  });
}

export function canAcceptCoursePlan(input:PlanInputs,chosen:readonly CoursePlanSuggestion[]) {
  const {request,existing,exams,now,availability,busy,pausedPaths,duration,limit,adjustment}=input;
  const busyLimit=busy?busyWeekSlots(existing,dateKey(new Date(now))):undefined;
  const oneSlot=adjustment==="shorter"||adjustment==="starter"||adjustment==="protect";
  const remaining=Math.min(limit,busyLimit?.remaining??3,oneSlot?1:3);
  const maxDuration=busy||oneSlot?Math.min(15,duration):duration;
  if(!chosen.length||chosen.length>remaining||pausedPaths.includes(request.course.path))return false;
  const validKeys=new Set(request.units.map(unit=>coursePlanKey(request,unit)));
  const existingKeys=new Set(existing.map(row=>row.planKey));
  const keys=new Set<string>();
  for(const row of chosen){
    if(!validKeys.has(row.planKey)||existingKeys.has(row.planKey)||keys.has(row.planKey)||row.duration>maxDuration||
      (busyLimit&&row.date>=busyLimit.before)||!allowedSlot(row,availability,exams,existing,now))return false;
    keys.add(row.planKey);
  }
  return !chosen.some((row,i)=>chosen.slice(i+1).some(later=>slotsOverlap(row,later)||row.date===later.date));
}
