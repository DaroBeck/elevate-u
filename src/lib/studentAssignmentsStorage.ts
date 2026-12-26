import { assignmentLimit,assignmentClosed,cleanAssignment,makeAssignment,parseAssignments,safeAssignmentLink,repeatAssignmentDates,type SchoolAssignmentDraft,type StudentAssignment } from "./studentAssignments";
export type {SchoolAssignmentDraft,StudentAssignment} from "./studentAssignments";
const prefix="elevateu:student-assignments:v1:";
export const assignmentsChanged="elevateu:student-assignments";
const key=(owner:string)=>prefix+encodeURIComponent(owner);
const empty:StudentAssignment[]=[];
const cache=new Map<string,{raw:string|null;rows:StudentAssignment[];corrupt:boolean}>();
type Store=Pick<Storage,"getItem"|"setItem">;
function availableOwner(owner:string){return typeof owner==="string"&&owner.length>0&&owner.length<=300;}
function read(owner:string,override?:Store){
  if(!availableOwner(owner))return {rows:empty,corrupt:true,raw:null};
  try{
    const raw=(override??localStorage).getItem(key(owner));
    const cached=override?undefined:cache.get(owner);
    if(cached&&cached.raw===raw)return cached;
    const parsed=parseAssignments(raw);
    const found={raw,rows:parsed??empty,corrupt:parsed===null};
    if(!override)cache.set(owner,found);
    return found;
  }catch{return {rows:empty,corrupt:true,raw:null};}
}
export function readAssignments(owner:string,override?:Store){return read(owner,override).rows;}
export function assignmentStorageReadable(owner:string,override?:Store){return !read(owner,override).corrupt;}
export const emptyAssignmentSnapshot=()=>empty;
export function subscribeAssignments(listener:()=>void){
  const onStorage=(e:StorageEvent)=>{if(!e.key||e.key.startsWith(prefix))listener();};
  window.addEventListener("storage",onStorage);
  window.addEventListener(assignmentsChanged,listener);
  return ()=>{window.removeEventListener("storage",onStorage);window.removeEventListener(assignmentsChanged,listener);};
}
function write(owner:string,rows:StudentAssignment[],prior:string|null,override?:Store){
  if(!availableOwner(owner)||rows.length>assignmentLimit)return false;
  try{
    const store=override??localStorage;
    if(store.getItem(key(owner))!==prior)return false;
    const raw=JSON.stringify(rows);
    if(raw.length>4_000_000||parseAssignments(raw)===null)return false;
    store.setItem(key(owner),raw);
    if(!override){cache.set(owner,{raw,rows,corrupt:false});window.dispatchEvent(new Event(assignmentsChanged));}
    return true;
  }catch{return false;}
}
export type AssignmentResult={ok:true;assignment:StudentAssignment}|{ok:false;error:string};
export function addAssignment(owner:string,input:Partial<StudentAssignment>,override?:Store,now=Date.now(),newId=()=>crypto.randomUUID()):AssignmentResult{
  const current=read(owner,override);
  if(current.corrupt)return {ok:false,error:"Assignments could not be read safely. Previous data was not overwritten."};
  if(current.rows.length>=assignmentLimit)return {ok:false,error:"You have reached the assignment limit."};
  const a=makeAssignment(input,newId(),now);
  if(!a||input.dueDate&&!a.dueDate||input.submissionLink&&!a.submissionLink)return {ok:false,error:"Enter a valid assignment name, deadline and links."};
  return write(owner,[...current.rows,a],current.raw,override)?{ok:true,assignment:a}:{ok:false,error:"Could not save your assignment. Your previous data is unchanged."};
}
/** Edit with explicit last-known revision to prevent another tab's draft being silently overwritten. */
export function updateAssignment(owner:string,id:string,patch:Partial<StudentAssignment>,expectedUpdatedAt?:number,override?:Store,now=Date.now()):AssignmentResult{
  const current=read(owner,override),old=current.rows.find(a=>a.id===id);
  if(current.corrupt||!old)return {ok:false,error:"Your assignment could not be read. No changes saved."};
  if(expectedUpdatedAt!==undefined&&old.updatedAt!==expectedUpdatedAt)return {ok:false,error:"This assignment changed elsewhere. Reload it before saving your edit."};
  const merged={...old,...patch,id,createdAt:old.createdAt,updatedAt:Math.max(now,old.updatedAt+1)};
  if((patch.status==="submitted"||patch.submissionState==="submitted"||patch.submissionState==="returned")&&!old.submittedAt)merged.submittedAt=now;
  if(patch.submissionState==="notSubmitted"||patch.submissionState==="unrecorded")merged.submittedAt=undefined;
  if(!assignmentClosed(old)&&assignmentClosed(merged))merged.completedAt=now;
  if(assignmentClosed(old)&&!assignmentClosed(merged))merged.completedAt=undefined;
  const row=cleanAssignment(merged);
  if(!row||merged.dueDate&&!row.dueDate||merged.submissionLink&&!row.submissionLink)return {ok:false,error:"Check the assignment details and link format."};
  return write(owner,current.rows.map(a=>a.id===id?row:a),current.raw,override)?{ok:true,assignment:row}:{ok:false,error:"Could not save. Previous information is still intact."};
}
export function removeAssignment(owner:string,id:string,expectedUpdatedAt?:number,override?:Store){
  const current=read(owner,override),old=current.rows.find(a=>a.id===id);
  if(current.corrupt||!old||expectedUpdatedAt!==undefined&&old.updatedAt!==expectedUpdatedAt)return false;
  return write(owner,current.rows.filter(a=>a.id!==id),current.raw,override);
}
export function readSchoolAssignmentExternalIds(owner:string,override?:Store){
  return readAssignments(owner,override).flatMap(a=>a.externalId&&a.source?[{externalId:a.externalId,source:a.source}]:[]);
}
export function importSchoolAssignments(owner:string,input:readonly SchoolAssignmentDraft[],override?:Store,now=Date.now(),newId=()=>crypto.randomUUID()){
  const current=read(owner,override);
  if(current.corrupt)return {added:0,skipped:0,error:"Assignment storage is unavailable. Nothing was imported."};
  const seen=new Set(current.rows.flatMap(a=>a.source&&a.externalId?[a.source+"\u0000"+a.externalId]:[]));
  const added:StudentAssignment[]=[];let skipped=0;
  for(const row of input.slice(0,500)){
    if(!row||typeof row.source!=="string"||typeof row.externalId!=="string"||!row.externalId.trim()||!row.source.trim()){skipped++;continue;}
    const source=row.source.trim().slice(0,100),externalId=row.externalId.trim().slice(0,512),id=source+"\u0000"+externalId;
    if(seen.has(id)||current.rows.length+added.length>=assignmentLimit){skipped++;continue;}
    const href=safeAssignmentLink(row.link);
    const a=makeAssignment({title:row.title,subjectPath:row.subjectPath,dueDate:row.dueDate,dueTime:row.dueTime,dueAt:row.dueAt,instructions:row.instructions,submissionLink:href,estimateMinutes:row.estimateMinutes,status:"not-started",source,externalId},newId(),now);
    if(!a||row.dueDate&&!a.dueDate){skipped++;continue;}
    // Check normalized identity again after sanitation and deduplicate atomically.
    const cleanId=a.source+"\u0000"+a.externalId;
    if(!a.source||!a.externalId||seen.has(cleanId)){skipped++;continue;}
    seen.add(cleanId);added.push(a);
  }
  skipped+=Math.max(0,input.length-500);
  if(!added.length)return {added:0,skipped};
  if(!write(owner,[...current.rows,...added],current.raw,override))return {added:0,skipped,error:"Assignment storage could not save. Nothing was imported."};
  return {added:added.length,skipped};
}


export function addAssignmentSeries(owner:string,input:Partial<StudentAssignment>,frequency:"daily"|"weekly"|"fortnightly"|"monthly",count:number,override?:Store,now=Date.now(),newId=()=>crypto.randomUUID()):AssignmentResult {
  const current=read(owner,override),dates=input.dueDate?repeatAssignmentDates(input.dueDate,frequency,count):[];
  if(current.corrupt||!dates.length||dates.length!==count||current.rows.length+dates.length>assignmentLimit)return {ok:false,error:"Set valid repeat deadlines within the assignment limit."};
  const seriesId=newId();
  const created:StudentAssignment[]=[];
  for(const dueDate of dates){
    const a=makeAssignment({...input,dueDate,dueAt:undefined,seriesId,source:undefined,externalId:undefined,status:"not-started",submissionState:undefined,progressPercent:undefined,submittedAt:undefined,completedAt:undefined,receiptLink:undefined,receiptNote:undefined,draft:"",finalWork:"",feedback:"",history:[],notebookId:undefined,remainingMinutes:undefined,subtasks:input.subtasks?.map(t=>({...t,done:false}))},newId(),now);
    if(!a)return {ok:false,error:"Could not create the repeat series. Nothing was added."};created.push(a);
  }
  return write(owner,[...current.rows,...created],current.raw,override)?{ok:true,assignment:created[0]}:{ok:false,error:"Could not save the repeat series. Nothing was added."};
}

/** Repeat an intended work date, never manufacture recurring hard deadlines. */
export function addTaskWorkSeries(owner:string,input:Partial<StudentAssignment>,frequency:"daily"|"weekly"|"fortnightly"|"monthly",count:number,override?:Store,now=Date.now(),newId=()=>crypto.randomUUID()):AssignmentResult{
 const current=read(owner,override),dates=input.task?.workDate?repeatAssignmentDates(input.task.workDate,frequency,count):[];
 if(current.corrupt||input.dueDate||input.dueAt!==undefined||!dates.length||dates.length!==count||current.rows.length+dates.length>assignmentLimit)return {ok:false,error:"Choose a repeated work date without a hard deadline. Check the number of occurrences."};
 const seriesId=newId(),created:StudentAssignment[]=[];
 for(const workDate of dates){
   const a=makeAssignment({...input,task:{...input.task,workDate},seriesId,dueDate:undefined,dueTime:undefined,dueAt:undefined,source:undefined,externalId:undefined,status:"not-started",submissionState:undefined,progressPercent:undefined,submittedAt:undefined,completedAt:undefined,receiptLink:undefined,receiptNote:undefined,draft:"",finalWork:"",feedback:"",history:[],notebookId:undefined,remainingMinutes:undefined,subtasks:input.subtasks?.map(t=>({...t,done:false}))},newId(),now);
   if(!a||a.task?.workDate!==workDate)return {ok:false,error:"Could not validate the series. Nothing was added."};created.push(a);
 }
 return write(owner,[...current.rows,...created],current.raw,override)?{ok:true,assignment:created[0]}:{ok:false,error:"Could not save the series. Nothing was added."};
}
/** Apply a task-desk bulk action atomically, preserving school hand-in data and timestamps. */
export function updateTaskBatch(owner:string,updates:readonly {id:string;revision:number;patch:{task?:StudentAssignment["task"];status?:"not-started"|"working"|"completed"}}[],override?:Store,now=Date.now()){
 const current=read(owner,override);
 if(current.corrupt||!updates.length||new Set(updates.map(u=>u.id)).size!==updates.length)return false;
 const map=new Map(updates.map(u=>[u.id,u]));
 if(updates.some(u=>!current.rows.some(r=>r.id===u.id&&r.updatedAt===u.revision&&(!u.patch.status||r.status!=="submitted"&&r.status!=="returned"))))return false;
 const next=current.rows.map(a=>{const u=map.get(a.id);if(!u)return a;
  const value={...a,...u.patch,updatedAt:Math.max(now,a.updatedAt+1)};
  if(!assignmentClosed(a)&&assignmentClosed(value))value.completedAt=now;
  if(assignmentClosed(a)&&!assignmentClosed(value))value.completedAt=undefined;
  return cleanAssignment(value);
 });
 if(next.some(a=>!a))return false;
 return write(owner,next as StudentAssignment[],current.raw,override);
}
