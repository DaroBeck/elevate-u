import { dayKey, type HubActivity } from "./hubActivity";
import { dateKey, dayAt, type PlannerEntry } from "./studyPlanner";
import type { StudySubject } from "./studyWorkspace";
import { assignmentClosed,type StudentAssignment } from "./studentAssignments";
import { assessmentSeries, type SchoolAssessment } from "./schoolAssessments";

export type AnalyticsWindow = 7|28|90;
export const windowLengths:AnalyticsWindow[]=[7,28,90];
const noSubject="unassigned";
const localDate = (date:string) => dayAt(date);
const normalise = (s:string)=>s.normalize("NFKC").toLowerCase().trim().replace(/\s+/gu," ");
export function analyticsRange(now:number,days:AnalyticsWindow,previous=false){
  const end=new Date(now); end.setHours(0,0,0,0); if(previous)end.setDate(end.getDate()-days);
  const start=new Date(end);start.setDate(start.getDate()-days+1);
  const endExclusive=new Date(end);endExclusive.setDate(endExclusive.getDate()+1);
  const cutoff=Math.min(now,+endExclusive-1);
  return {first:dateKey(start),last:dateKey(end),cutoff};
}
type Range=ReturnType<typeof analyticsRange>;
export function withinRange(date:string,range:Range){return date>=range.first&&date<=range.last;}
const duration=(x:number,max:number)=>Number.isFinite(x)&&x>=0&&x<=max?x:0;
const uniqueById=<T extends {id:string}>(rows:readonly T[]) => [...new Map(rows.map(row=>[row.id,row])).values()];
function activitySubject(row:HubActivity){
  const details=row.kind==="paper"?row.paperDetails:row.details;
  return details?.subjectKey ? {key:details.subjectKey,label:details.subject||details.subjectKey}
    : details?.subject ? {key:"recorded:"+normalise(details.subject),label:details.subject+" (unmatched)"}
      : {key:noSubject,label:"No subject"};
}
function activityType(row:HubActivity) {
  if(row.kind==="paper")return "Past papers";
  if(row.kind==="questions")return "Question bank";
  const name=(row.details?.activity??"").trim().toLowerCase();
  const known:Record<string,string>={"past paper":"Past papers","homework":"Homework","topic questions":"Topic questions","revision notes":"Revision notes","flashcards":"Flashcards","other":"Other","notebook":"Notebook"};
  return Object.hasOwn(known,name)?known[name]:"Other / named focus";
}
function startsByCutoff(entry:PlannerEntry,range:Range){
  const start=+new Date(entry.date+"T"+entry.time+":00");
  return Number.isFinite(start)&&start<=range.cutoff;
}
type SubjectRow={key:string;label:string;planned:number;actualSeconds:number;blocks:number;completed:number;sessions:number;skipped:number};
type ActivityRow={label:string;seconds:number;sessions:number;questions:number};
export function calculateStudyAnalytics(args:{entries:readonly PlannerEntry[];activity:readonly HubActivity[];subjects:readonly StudySubject[];range:Range}){
  const {entries,activity,subjects,range}=args;
  const known=new Map(subjects.map(s=>[s.path,s.name+" · "+s.level+" · "+s.board]));
  const bySubject=new Map<string,SubjectRow>(),byActivity=new Map<string,ActivityRow>(),daily=new Map<string,{day:string;planned:number;actualSeconds:number}>();
  const getDay=(date:string)=>{const prior=daily.get(date);if(prior)return prior;const row={day:date,planned:0,actualSeconds:0};daily.set(date,row);return row;};
  const subject=(key:string,label:string)=>{const item=bySubject.get(key);if(item)return item;const row={key,label:known.get(key)??label,planned:0,actualSeconds:0,blocks:0,completed:0,sessions:0,skipped:0};bySubject.set(key,row);return row;};
  const cursor=localDate(range.first);
  while(dateKey(cursor)<=range.last&&daily.size<100){getDay(dateKey(cursor));cursor.setDate(cursor.getDate()+1);}
  let planned=0,actualSeconds=0,blocks=0,completed=0,skipped=0,moved=0,sessions=0,questions=0,unmatchedSeconds=0;
  for(const entry of uniqueById(entries)){
    if(!withinRange(entry.date,range)||!startsByCutoff(entry,range))continue;
    const minutes=duration(entry.duration,480);if(!minutes)continue;
    const key=entry.subjectKey??noSubject;
    const row=subject(key,key===noSubject?"No subject":known.get(key)??"Previously selected subject");
    row.planned+=minutes;row.blocks++;planned+=minutes;blocks++;getDay(entry.date).planned+=minutes;
    if(entry.status==="skipped"){skipped++;row.skipped++;}
    else if(entry.status==="done"&&(!entry.completedOn||entry.completedOn<=range.last)){completed++;row.completed++;}
    if(entry.status==="moved"||entry.movedFrom)moved++;
  }
  for(const activityRow of uniqueById(activity)){
    if(!Number.isFinite(activityRow.endedAt)||activityRow.endedAt>range.cutoff)continue;
    const day=dayKey(activityRow.endedAt);if(!withinRange(day,range))continue;
    const type=activityType(activityRow),item=byActivity.get(type)??{label:type,seconds:0,sessions:0,questions:0};
    const count=activityRow.kind==="questions"?Math.floor(duration(activityRow.questions??0,500)):0;
    questions+=count;item.questions+=count;
    // A day of marked Question Bank answers is not a timed session.
    const seconds=activityRow.kind==="questions"?0:Math.floor(duration(activityRow.seconds,108000));
    if(seconds>0){
      const identity=activitySubject(activityRow),row=subject(identity.key,identity.label);
      row.actualSeconds+=seconds;row.sessions++;actualSeconds+=seconds;sessions++;item.seconds+=seconds;item.sessions++;
      if(!known.has(identity.key))unmatchedSeconds+=seconds;
      getDay(day).actualSeconds+=seconds;
    }
    if(count||seconds)byActivity.set(type,item);
  }
  return {planned,actualSeconds,blocks,completed,skipped,moved,sessions,questions,unmatchedSeconds,completionRate:blocks?Math.round(completed/blocks*100):undefined,
    subjects:[...bySubject.values()].sort((a,b)=>b.actualSeconds-a.actualSeconds||b.planned-a.planned||a.label.localeCompare(b.label)),
    activities:[...byActivity.values()].sort((a,b)=>b.seconds-a.seconds||b.questions-a.questions||a.label.localeCompare(b.label)),
    daily:[...daily.values()]};
}

/** Descriptive evidence, never a causal comparison. Only student-labelled comparable
 * assessments with exact subjects and at least three distinct dates may be joined
 * to timed activities. A method-labelled session isn't an assessment itself. */
export function learningEvidence(assessments:readonly SchoolAssessment[],activity:readonly HubActivity[],range:Range){
  const scored=assessments.filter(row=>withinRange(row.date,range));
  return assessmentSeries(scored).map(series=>{
    if(!series.coursePath||series.distinctDays<3)return {...series,studyEvidence:undefined,reason:"At least three comparable assessment dates and an exact saved course are needed."};
    const earliest=series.chronological[0].date,latest=series.chronological.at(-1)!.date;
    // Exclude study finished on the result day: the ordering of test vs study is unknown.
    const matching=uniqueById(activity).filter(row=>row.endedAt<=range.cutoff&&row.kind!=="questions"&&activitySubject(row).key===series.coursePath&&dayKey(row.endedAt)>=earliest&&dayKey(row.endedAt)<latest&&duration(row.seconds,108000)>0);
    if(matching.length<2||new Set(matching.map(row=>dayKey(row.endedAt))).size<2)return {...series,studyEvidence:undefined,reason:"Not enough exact-course timed sessions between those assessment dates to describe study activities."};
    const methods=new Map<string,{seconds:number;sessions:number}>();
    matching.forEach(row=>{const type=activityType(row),prior=methods.get(type)??{seconds:0,sessions:0};prior.seconds+=row.seconds;prior.sessions++;methods.set(type,prior);});
    return {...series,studyEvidence:{sessions:matching.length,seconds:matching.reduce((sum,row)=>sum+row.seconds,0),methods:[...methods.entries()].map(([label,info])=>({label,...info})).sort((a,b)=>b.seconds-a.seconds)},reason:undefined};
  });
}

/** Deadline cohorts are explicitly shown with their current status, not
 * claimed completion timestamps where no dated submission is available. */
export function assignmentWindowStats(assignments:readonly StudentAssignment[],range:Range) {
  const due=uniqueById(assignments).filter(a=>a.dueDate&&withinRange(a.dueDate,range));
  const submittedWithin=uniqueById(assignments).filter(a=>typeof a.submittedAt==="number"&&a.submittedAt<=range.cutoff&&withinRange(dayKey(a.submittedAt),range));
  const closed=due.filter(assignmentClosed).length;
  const subtasks=due.flatMap(a=>a.subtasks);
  return {due:due.length,closed,open:due.length-closed,submittedWithin:submittedWithin.length,subtasksDone:subtasks.filter(s=>s.done).length,subtasksTotal:subtasks.length};
}
