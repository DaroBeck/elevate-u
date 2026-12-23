import type { PlannerEntry } from "./studyPlanner";
import type { StudySubject } from "./studyWorkspace";
import type { HubFirstStep } from "./hubFirstStep";
import {assignmentClosed,assignmentHref,assignmentPlanKey,sortedAssignments,type StudentAssignment} from "./studentAssignments";
import { customSubject, type TimerSubject } from "./studyTimer";

export type LaunchChoice = { id:string; title:string; minutes:number; detail:string; subject:TimerSubject; href?:string; taskId?:string; block?:PlannerEntry };
const general=customSubject("Independent study")!;
const exactSubject=(subject:StudySubject):TimerSubject=>({key:subject.path,name:subject.name,detail:[subject.board,subject.level].filter(Boolean).join(" · ")});
export {focusResourceHref} from "./focusResource";
import {focusResourceHref} from "./focusResource";
export function focusLaunchChoices(input:{entries:readonly PlannerEntry[];subjects:readonly StudySubject[];paused:readonly string[];now:number;today:string;step?:HubFirstStep;busy?:boolean;assignments?:readonly StudentAssignment[];selectedAssignmentId?:string}):LaunchChoice[]{
  const subjects=input.subjects.filter(s=>!input.paused.includes(s.path));
  const planned=input.entries.filter(block=>block.date===input.today&&block.status!=="done"&&block.status!=="skipped"&&!input.paused.includes(block.subjectKey??""))
    .map(block=>({block,start:+new Date(block.date+"T"+block.time)})).filter(row=>Number.isFinite(row.start))
    .sort((a,b)=>{const order=(row:typeof a)=>row.start<=input.now&&row.start+row.block.duration*60000>input.now?0:row.start>input.now?1:2;
      return order(a)-order(b)||a.start-b.start||a.block.id.localeCompare(b.block.id);});
  const choices:LaunchChoice[]=planned.map(({block,start})=>{
    const subject=subjects.find(item=>item.path===block.subjectKey);
    return {id:"plan:"+block.id,title:block.title,minutes:block.duration,detail:block.time+" · "+(start>input.now?"Later today":start+block.duration*60000>input.now?"Scheduled now":"Earlier today")+" · Planned block",subject:subject?exactSubject(subject):general,href:focusResourceHref(block.sourceHref),block};
  });
  const assignmentChoices=sortedAssignments((input.assignments??[]).filter(a=>!assignmentClosed(a)&&!input.paused.includes(a.subjectPath??"")&&!planned.some(p=>p.block.planKey===assignmentPlanKey(a.id))),input.today);
  const explicit=assignmentChoices.find(a=>a.id===input.selectedAssignmentId);
  const chosenAssignments=[...new Map([...(explicit?[explicit]:[]),...assignmentChoices.slice(0,3)].map(a=>[a.id,a])).values()];
  for(const assignment of chosenAssignments){
    const subject=subjects.find(s=>s.path===assignment.subjectPath);
    choices.push({id:"assignment:"+assignment.id,title:assignment.title,minutes:Math.max(5,Math.min(input.busy?10:45,assignment.remainingMinutes??assignment.estimateMinutes)),detail:assignment.dueDate?"Assignment · Due "+assignment.dueDate:"Assignment · No deadline",subject:subject?exactSubject(subject):general,href:assignmentHref(assignment.id),taskId:assignment.id});
  }
  const step=input.step;
  if(step?.kind==="open"&&step.href!=="/hub?view=exams"&&step.href!=="/hub?view=plan"){
    const href=focusResourceHref(step.href),subject=href&&subjects.find(s=>href===s.path||href.startsWith(s.path+"/"));
    if(href)choices.push({id:"recommended",title:step.title,minutes:input.busy?Math.min(10,step.minutes??10):step.minutes??15,detail:step.context,subject:subject?exactSubject(subject):general,href});
  }
  return [...choices,{id:"custom",title:"My own study task",minutes:input.busy?10:25,detail:"Choose a subject and a small goal.",subject:subjects[0]?exactSubject(subjects[0]):general}];
}
