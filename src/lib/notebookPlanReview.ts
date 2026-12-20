import { isNotebookId, notebookHref } from "./notebookContext";
import { dateKey, type PlannerEntry } from "./studyPlanner";
import type { NewStudyInboxTask } from "./studyInboxStorage";

export const notebookReviewTitle="Review notebook page";
type Failure = {ok:false;message:string};
export function notebookReviewTask(noteId:string,title:string,minutes:string):Failure|{ok:true;task:NewStudyInboxTask & {duration:number;sourceHref:string}} {
  if(!isNotebookId(noteId))return {ok:false,message:"Open a saved notebook page first."};
  const cleanTitle=title.trim();
  if(!cleanTitle||cleanTitle.length>100||/[\x00-\x1f\x7f]/.test(cleanTitle))return {ok:false,message:"Give the review a name up to 100 characters."};
  const duration=/^\d+$/.test(minutes.trim())?Number(minutes):NaN;
  if(!Number.isInteger(duration)||duration<5||duration>480)return {ok:false,message:"Choose a length from 5 to 480 minutes."};
  return {ok:true,task:{title:cleanTitle,duration,sourceHref:notebookHref(noteId)}};
}

export function notebookReviewSlot(noteId:string,title:string,minutes:string,date:string,time:string,now:number):Failure|{ok:true;draft:Omit<PlannerEntry,"id">} {
  const checked=notebookReviewTask(noteId,title,minutes);
  if(!checked.ok)return checked;
  if(!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return {ok:false,message:"Choose a date and time."};
  const start=new Date(date+"T"+time+":00");
  const actualTime=[start.getHours(),start.getMinutes()].map(x=>String(x).padStart(2,"0")).join(":");
  if(!Number.isFinite(+start)||dateKey(start)!==date||actualTime!==time)return {ok:false,message:"That local date or time doesn’t exist. Choose another."};
  if(!Number.isFinite(now)||+start<=now)return {ok:false,message:"Choose a date and time in the future."};
  const [hours,mins]=time.split(":").map(Number);
  if(hours*60+mins+checked.task.duration>24*60)return {ok:false,message:"Choose a slot that ends by midnight."};
  return {ok:true,draft:{...checked.task,date,time,noReview:true}};
}
