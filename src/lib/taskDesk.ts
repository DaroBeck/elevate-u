import {assignmentClosed,assignmentDeadline,assignmentProgress,repeatAssignmentDates,type StudentAssignment} from "./studentAssignments";
import {cleanTaskLabels,normalTaskLabel,validTaskDate,validTaskTime,type TaskFilter,type TaskMeta} from "./taskDeskMeta";
import {parseSchoolLine} from "./studyPlannerAssistant";
import {dateKey} from "./studyPlanner";
export type TaskPriority="urgent"|"high"|"normal"|"low";
export const taskPriorityLabels:Record<TaskPriority,string>={urgent:"P1 · Urgent",high:"P2 · High",normal:"P3 · Normal",low:"P4 · Low"};
const ranks={urgent:0,high:1,normal:2,low:3};
export function taskPriority(a:StudentAssignment):TaskPriority{return a.task?.urgent===true?"urgent":a.priority;}
export function taskIsLate(a:StudentAssignment,today:string,now:number){
 return !assignmentClosed(a)&&!!a.dueDate&&(a.dueDate<today||((a.dueTime!==undefined||a.dueAt!==undefined)&&assignmentDeadline(a)<now));
}
export function taskBoardStatus(a:StudentAssignment):"todo"|"doing"|"ready"|"done"{return assignmentClosed(a)?"done":a.status==="working"?"doing":a.status==="ready"?"ready":"todo";}
export function taskMatrix(a:StudentAssignment,now:number):"do"|"plan"|"quick"|"later"{
 const urgent=a.task?.urgent===true||!!a.dueDate&&assignmentDeadline(a)<=now+2*86400000;
 const important=a.task?.important??a.priority==="high";
 return urgent?(important?"do":"quick"):(important?"plan":"later");
}
export function taskDateAfter(date:string,n:number){
 if(!validTaskDate(date))return "";
 const d=new Date(date+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);
}
export function matchesTaskDesk(a:StudentAssignment,f:TaskFilter,today:string,now:number){
 const closed=assignmentClosed(a),work=a.task?.workDate,due=a.dueDate,upcoming=taskDateAfter(today,14);
 if(f.view==="completed"?!closed:f.view!=="all"&&closed)return false;
 if(f.view==="inbox"&&(a.task?.listId||work||due))return false;
 if(f.view==="today"&&!(work&&work<=today||due&&due<=today))return false;
 if(f.view==="upcoming"&&!(work&&work>=today&&work<=upcoming||due&&due>=today&&due<=upcoming))return false;
 if(f.view==="deadlines"&&!due)return false;
 if(f.view==="no-date"&&(work||due))return false;
 if(f.view==="starred"&&!a.task?.starred)return false;
 if(f.listId&& (f.listId==="unfiled"?!!a.task?.listId:a.task?.listId!==f.listId))return false;
 if(f.label&&!a.task?.labels?.some(l=>normalTaskLabel(l)===normalTaskLabel(f.label!)))return false;
 if(f.subjectPath&&(f.subjectPath==="general"?!!a.subjectPath:a.subjectPath!==f.subjectPath))return false;
 if(f.priority&&taskPriority(a)!==f.priority)return false;
 if(f.status&&(f.status==="done"?!closed:f.status==="doing"?taskBoardStatus(a)!=="doing":closed))return false;
 if(f.query&&!([a.title,a.instructions,a.kind,...(a.task?.labels??[])].join(" ").toLowerCase().includes(f.query.toLowerCase().trim())))return false;
 void now;
 return true;
}
export function sortTaskDesk(items:readonly StudentAssignment[],f:TaskFilter,today:string,now:number){
 const byDeadline=(a:StudentAssignment,b:StudentAssignment)=>assignmentDeadline(a)-assignmentDeadline(b);
 const byWork=(a:StudentAssignment,b:StudentAssignment)=>(a.task?.workDate??"9999").localeCompare(b.task?.workDate??"9999")||(a.task?.workTime??"23:59").localeCompare(b.task?.workTime??"23:59");
 const byRank=(a:StudentAssignment,b:StudentAssignment)=>ranks[taskPriority(a)]-ranks[taskPriority(b)];
 return [...items].sort((a,b)=>Number(assignmentClosed(a))-Number(assignmentClosed(b))||(f.sort==="title"?a.title.localeCompare(b.title):f.sort==="updated"?b.updatedAt-a.updatedAt:f.sort==="deadline"?byDeadline(a,b):f.sort==="work-date"?byWork(a,b):f.sort==="priority"?byRank(a,b):Number(taskIsLate(b,today,now))-Number(taskIsLate(a,today,now))||Number(b.task?.starred===true)-Number(a.task?.starred===true)||byRank(a,b)||byDeadline(a,b)||byWork(a,b))||byDeadline(a,b)||a.title.localeCompare(b.title));
}
export type QuickTaskDraft={title:string;task:TaskMeta;priority:StudentAssignment["priority"];dueDate?:string;dueTime?:string;estimateMinutes:number;listName?:string;repeat?:"weekly"|"daily"|"fortnightly"|"monthly";repeatCount?:number;warnings:string[]};
export function parseQuickTask(raw:string,today:string):QuickTaskDraft|undefined{
 if(!raw.trim()||raw.length>450||!validTaskDate(today))return;
 let value=raw.trim(),dueDate:string|undefined,dueTime:string|undefined;const warnings:string[]=[];
 const deadline=value.match(/\{([^{}]+)\}/);
 if(deadline){const d=parseSchoolLine("Homework: deadline "+deadline[1],today);if(d?.date&&validTaskDate(d.date)){dueDate=d.date;dueTime=d.time;}else warnings.push("Review the hard deadline; it was not understood.");value=value.replace(deadline[0]," ");}
 if(/[{}]/.test(value))warnings.push("Unmatched deadline braces; review the title and dates.");
 let listName:string|undefined;
 value=value.replace(/(?:^|\s)#(?:"([^"]+)"|([\w-]+))/g,(_,a,b)=>{if(!listName)listName=String(a??b).replaceAll("-"," ");return " ";});
 const labels:string[]=[];value=value.replace(/(?:^|\s)@(?:"([^"]+)"|([\w-]+))/g,(_,a,b)=>{labels.push(String(a??b));return " ";});
 let priority:StudentAssignment["priority"]="normal",urgent=false;
 value=value.replace(/(?:^|\s)!p([1-4])\b/gi,(_,n)=>{urgent=n==="1";priority=n==="1"||n==="2"?"high":n==="4"?"low":"normal";return " ";});
 // The school parser handles local dates, weekdays and times; the hard deadline was parsed separately.
 const work=parseSchoolLine("Homework: "+value.trim(),today);
 if(!work)return;
 let title=work.title.trim();const repeat=work.repeat==="weekly"?"weekly" as const:undefined;
 const repeated=value.match(/\b(?:daily|every day|fortnightly|monthly)\b/i);
 let frequency:QuickTaskDraft["repeat"]=repeat;
 if(repeated){frequency=/fortnightly/i.test(repeated[0])?"fortnightly":/monthly/i.test(repeated[0])?"monthly":"daily";title=title.replace(repeated[0]," ").trim();}
 if(!title)return;
 if(work.time&&!work.date)warnings.push("Choose a work date for the intended time.");
 if(frequency&&dueDate)warnings.push("A repeated work date is separate from a fixed deadline. Choose one-time or remove the deadline.");
 const task:TaskMeta={workDate:work.date||undefined,workTime:work.date?work.time:undefined,labels:cleanTaskLabels(labels),urgent:urgent||undefined};
 return {title:title.slice(0,100),task,priority,dueDate,dueTime,estimateMinutes:work.duration??30,listName,repeat:frequency,repeatCount:frequency?4:undefined,warnings};
}
export const repeatTaskDates=repeatAssignmentDates;
export function taskWorkPreview(a:StudentAssignment,now:number,date:string,time:string,duration:number,allowLate=false){
 if(assignmentClosed(a)||!validTaskDate(date)||!validTaskTime(time)||!Number.isInteger(duration)||duration<5||duration>480)return "Enter a future date, time and length.";
 const start=+new Date(date+"T"+time);if(start<=now)return "Choose a future time.";
 const [h,m]=time.split(":").map(Number);if(h*60+m+duration>1440)return "A work block must finish on the same day.";
 if(!allowLate&&start+duration*60000>assignmentDeadline(a))return "This block would finish after the hard deadline. Choose an earlier time or explicitly update the deadline.";
 return undefined;
}
export function taskStats(rows:readonly StudentAssignment[],today:string,now:number){
 const seven=taskDateAfter(today,-6);
 return {open:rows.filter(r=>!assignmentClosed(r)).length,due:rows.filter(r=>taskIsLate(r,today,now)||!assignmentClosed(r)&&r.dueDate===today).length,
   plannedToday:rows.filter(r=>!assignmentClosed(r)&&r.task?.workDate===today).length,completedWeek:rows.filter(r=>assignmentClosed(r)&&r.completedAt!==undefined&&dateKey(new Date(r.completedAt))>=seven&&dateKey(new Date(r.completedAt))<=today).length,meanProgress:rows.length?Math.round(rows.reduce((n,r)=>n+assignmentProgress(r),0)/rows.length):0};
}
