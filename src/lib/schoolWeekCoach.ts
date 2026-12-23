import {assignmentClosed,assignmentDeadline,assignmentPlanKey,type StudentAssignment} from "./studentAssignments";
import type {PlannerEntry} from "./studyPlanner";
import {sortSchoolDay,type SchoolDayItem} from "./schoolDay";

export function schoolCommitmentStage(item:SchoolDayItem,now:number,today:string){
  if(item.done||item.date<today)return "past";
  if(item.date>today)return "upcoming";
  if(!item.time)return "today";
  const start=+new Date(item.date+"T"+item.time);
  if(!Number.isFinite(start))return "today";
  if(now<start)return "upcoming";
  if(item.duration&&now<start+item.duration*60000)return "current";
  return "past";
}
export function assignmentCoverage(a:StudentAssignment,entries:readonly PlannerEntry[],now:number){
  const linked=entries.filter(e=>e.planKey===assignmentPlanKey(a.id)), deadline=assignmentDeadline(a);
  const completed=linked.filter(e=>e.status==="done").reduce((n,e)=>n+e.duration,0);
  const outstanding=assignmentClosed(a)?0:Math.max(0,a.remainingMinutes??a.estimateMinutes-completed);
  const active=linked.filter(e=>e.status!=="done"&&e.status!=="skipped"&&+new Date(e.date+"T"+e.time)>=now);
  const planned=active.filter(e=>+new Date(e.date+"T"+e.time)+e.duration*60000<=deadline).reduce((n,e)=>n+e.duration,0);
  const afterDeadline=active.filter(e=>+new Date(e.date+"T"+e.time)+e.duration*60000>deadline).reduce((n,e)=>n+e.duration,0);
  return {outstanding,planned,afterDeadline,completed,unplanned:Math.max(0,outstanding-planned)};
}
export function schoolWeekSummary(items:readonly SchoolDayItem[],assignments:readonly StudentAssignment[],entries:readonly PlannerEntry[],dates:readonly string[],today:string,now:number){
  const week=sortSchoolDay(items.filter(i=>dates.includes(i.date)));
  const current=week.find(i=>(i.kind==="Lesson"||i.kind==="Activity"||i.kind==="Study")&&schoolCommitmentStage(i,now,today)==="current");
  const next=week.find(i=>(i.kind==="Lesson"||i.kind==="Activity"||i.kind==="School exam"||i.kind==="Board exam"||i.kind==="Study")&&schoolCommitmentStage(i,now,today)==="upcoming");
  const dayRows=dates.map(date=>{
    const due=assignments.filter(a=>a.dueDate===date&&!assignmentClosed(a));
    const coverage=due.map(a=>assignmentCoverage(a,entries,now));
    return {date,deadlines:due.length,unplanned:coverage.reduce((n,a)=>n+a.unplanned,0),lessonMinutes:items.filter(i=>i.date===date&&i.kind==="Lesson").reduce((n,i)=>n+(i.duration??0),0),planned:entries.filter(e=>e.date===date&&e.status!=="skipped"&&e.status!=="done").reduce((n,e)=>n+e.duration,0),exams:items.filter(i=>i.date===date&&(i.kind==="School exam"||i.kind==="Board exam")).length};
  });
  const active=assignments.filter(a=>!assignmentClosed(a));
  const overdue=active.filter(a=>a.dueDate&&(a.dueDate<today||(a.dueTime||a.dueAt!==undefined)&&assignmentDeadline(a)<now));
  const dueSoon=active.filter(a=>a.dueDate&&a.dueDate>=today&&dates.includes(a.dueDate)&&!overdue.includes(a));
  const undated=active.filter(a=>!a.dueDate);
  const actionable=[...overdue,...dueSoon,...undated].map(a=>({a,...assignmentCoverage(a,entries,now)}));
  actionable.sort((x,y)=>Number(overdue.includes(y.a))-Number(overdue.includes(x.a))||Number(y.unplanned>0)-Number(x.unplanned>0)||assignmentDeadline(x.a)-assignmentDeadline(y.a)||Number(y.a.priority==="high")-Number(x.a.priority==="high")||x.a.title.localeCompare(y.a.title));
  return {current,next,dayRows,overdue,dueSoon,undated,actionable,unplanned:actionable.reduce((n,a)=>n+a.unplanned,0)};
}
