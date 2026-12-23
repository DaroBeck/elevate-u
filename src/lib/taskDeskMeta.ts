export const taskReminderLeads=[0,15,30,60,1440] as const;
export type TaskReminderLead=typeof taskReminderLeads[number];
export type TaskMeta={listId?:string;labels?:string[];workDate?:string;workTime?:string;reminderLead?:TaskReminderLead;starred?:boolean;urgent?:boolean;important?:boolean};
export const taskListColors=["blue","mint","lavender","peach","rose","slate"] as const;
export type TaskListColor=typeof taskListColors[number];
export type TaskList={id:string;name:string;color:TaskListColor;favorite:boolean;archived:boolean};
export const taskViews=["all","inbox","today","upcoming","deadlines","no-date","starred","completed"] as const;
export type TaskView=typeof taskViews[number];
export const taskLayouts=["list","board","timeline","matrix"] as const;
export type TaskLayout=typeof taskLayouts[number];
export const taskSorts=["smart","work-date","deadline","priority","title","updated"] as const;
export type TaskSort=typeof taskSorts[number];
export type TaskFilter={view:TaskView;listId?:string;label?:string;subjectPath?:string;query?:string;priority?:"urgent"|"high"|"normal"|"low";status?:"open"|"doing"|"done";sort:TaskSort};
export type TaskSavedView={id:string;name:string;filter:TaskFilter;layout:TaskLayout;favorite:boolean};
export type TaskDeskState={lists:TaskList[];views:TaskSavedView[];layout:TaskLayout};
export const emptyTaskDesk=():TaskDeskState=>({lists:[],views:[],layout:"list"});
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
export const validTaskId=(v:unknown):v is string=>typeof v==="string"&&/^[\w-]{1,128}$/.test(v);
const text=(v:unknown,max:number)=>typeof v==="string"?v.trim().replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").slice(0,max):"";
export const validTaskDate=(v:unknown):v is string=>typeof v==="string"&&/^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
export const validTaskTime=(v:unknown):v is string=>typeof v==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export const normalTaskLabel=(s:string)=>text(s,36).normalize("NFKC").toLowerCase();
export function cleanTaskLabels(value:unknown):string[]{
 if(!Array.isArray(value))return [];
 const labels=new Map<string,string>();for(const raw of value.slice(0,30)){const label=text(raw,36).replace(/^[@#]+/,"");if(label&&!labels.has(normalTaskLabel(label)))labels.set(normalTaskLabel(label),label);}return [...labels.values()].slice(0,12);
}
export function cleanTaskMeta(value:unknown):TaskMeta|undefined{
 if(!record(value))return;
 const workDate=validTaskDate(value.workDate)?value.workDate:undefined,workTime=workDate&&validTaskTime(value.workTime)?value.workTime:undefined;
 const labels=cleanTaskLabels(value.labels),listId=validTaskId(value.listId)?value.listId:undefined;
 const reminderLead=workDate&&taskReminderLeads.includes(value.reminderLead as TaskReminderLead)?value.reminderLead as TaskReminderLead:undefined;
 return {...(listId&&{listId}),...(labels.length&&{labels}),...(workDate&&{workDate}),...(workTime&&{workTime}),...(reminderLead!==undefined&&{reminderLead}),...(value.starred===true&&{starred:true}),...(typeof value.urgent==="boolean"&&{urgent:value.urgent}),...(typeof value.important==="boolean"&&{important:value.important})};
}
export function cleanTaskFilter(value:unknown):TaskFilter|undefined{
 if(!record(value)||!taskViews.includes(value.view as TaskView)||!taskSorts.includes(value.sort as TaskSort))return;
 return {view:value.view as TaskView,sort:value.sort as TaskSort,...((value.listId==="unfiled"||validTaskId(value.listId))&&{listId:value.listId as string}),...(text(value.label,36)&&{label:text(value.label,36)}),...(typeof value.subjectPath==="string"&&(/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(value.subjectPath)||value.subjectPath==="general")&&{subjectPath:value.subjectPath}),...(text(value.query,120)&&{query:text(value.query,120)}),...(["urgent","high","normal","low"].includes(String(value.priority))&&{priority:value.priority as TaskFilter["priority"]}),...(["open","doing","done"].includes(String(value.status))&&{status:value.status as TaskFilter["status"]})};
}
export function cleanTaskList(value:unknown):TaskList|undefined{
 if(!record(value)||!validTaskId(value.id)||!taskListColors.includes(value.color as TaskListColor))return;
 const name=text(value.name,72);if(!name)return;
 return {id:value.id,name,color:value.color as TaskListColor,favorite:value.favorite===true,archived:value.archived===true};
}
export function cleanTaskSavedView(value:unknown):TaskSavedView|undefined{
 if(!record(value)||!validTaskId(value.id)||!taskLayouts.includes(value.layout as TaskLayout))return;
 const name=text(value.name,72),filter=cleanTaskFilter(value.filter);if(!name||!filter)return;
 return {id:value.id,name,filter,layout:value.layout as TaskLayout,favorite:value.favorite===true};
}
export function parseTaskDesk(raw:string|null):TaskDeskState|null{
 if(raw===null)return emptyTaskDesk();if(raw.length>500_000)return null;
 try{const v=JSON.parse(raw);if(!record(v)||!Array.isArray(v.lists)||!Array.isArray(v.views)||!taskLayouts.includes(v.layout as TaskLayout)||v.lists.length>100||v.views.length>50)return null;
 const lists=v.lists.map(cleanTaskList),views=v.views.map(cleanTaskSavedView);
 if(lists.some(x=>!x)||views.some(x=>!x)||new Set(lists.map(x=>x?.id)).size!==lists.length||new Set(views.map(x=>x?.id)).size!==views.length)return null;
 return {lists:lists as TaskList[],views:views as TaskSavedView[],layout:v.layout as TaskLayout};}catch{return null;}
}
export const defaultTaskFilter:TaskFilter={view:"all",sort:"smart"};
