import {parsePlanResource,type PlanResource} from "./planResourceLinks";
import {dateKey,type PlannerEntry} from "./studyPlanner";

export function directPlanSlot(resource:PlanResource,course:string,title:string,minutes:string,date:string,time:string,now:number):
  {ok:false;message:string}|{ok:true;draft:Omit<PlannerEntry,"id">} {
  const linked=parsePlanResource(resource,course);
  if(!linked)return {ok:false,message:"This exact resource is no longer available."};
  const label=title.trim();
  if(!label||label.length>100||/[\x00-\x1f\x7f]/.test(label))return {ok:false,message:"Give this task a name up to 100 characters."};
  const duration=/^\d+$/.test(minutes.trim())?Number(minutes):NaN;
  if(!Number.isInteger(duration)||duration<5||duration>480)return {ok:false,message:"Choose a length from 5 to 480 minutes."};
  if(!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return {ok:false,message:"Choose a date and time."};
  const start=new Date(date+"T"+time+":00");
  const actualTime=[start.getHours(),start.getMinutes()].map(n=>String(n).padStart(2,"0")).join(":");
  if(!Number.isFinite(+start)||dateKey(start)!==date||actualTime!==time||!Number.isFinite(now)||+start<=now)return {ok:false,message:"Choose a valid date and time in the future."};
  const [hours,mins]=time.split(":").map(Number);
  if(hours*60+mins+duration>1440)return {ok:false,message:"Choose a slot that ends by midnight."};
  return {ok:true,draft:{title:label,date,time,duration,subjectKey:course,sourceHref:linked.href,resourceKind:linked.kind,noReview:true}};
}
