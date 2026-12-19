import { planCoursePattern } from "./planResourceLinks";
import { parsePlanner, type PlannerEntry } from "./studyPlanner";

export type PlanTemplateBlock = Pick<PlannerEntry,"title"|"time"|"duration"|"subjectKey"|"color"|"resourceKind"|"sourceHref"|"noReview">;
export type PlanTemplate = {id:string;name:string;block:PlanTemplateBlock};
export const maxPlanTemplates=24;
export const maxPlanTemplateName=60;

export function normaliseTemplateName(value:unknown):string{
  if(typeof value!=="string" || /[\u0000-\u001f\u007f]/.test(value))return "";
  const clean=value.trim().replace(/ +/g," ");
  return clean.length<=maxPlanTemplateName ? clean : "";
}

/** Reuse the plan's resource validator, but don't carry any completed or scheduled state. */
export function makePlanTemplate(id:unknown,name:unknown,value:unknown):PlanTemplate|undefined{
  if(typeof id!=="string" || !/^[\w-]{1,128}$/.test(id) || !value || typeof value!=="object")return;
  const label=normaliseTemplateName(name);
  if(!label)return;
  const raw=value as Record<string,unknown>;
  const subjectKey=typeof raw.subjectKey==="string"&&raw.subjectKey.length<=210&&planCoursePattern.test(raw.subjectKey)?raw.subjectKey:undefined;
  const [entry]=parsePlanner(JSON.stringify([{
    id,date:"2000-01-01",title:typeof raw.title==="string"?raw.title.trim():"",
    time:raw.time,duration:raw.duration,subjectKey,color:raw.color,
    sourceHref:subjectKey&&raw.sourceHref,resourceKind:raw.resourceKind,noReview:raw.noReview,
  }]));
  if(!entry)return;
  const hour=Number(entry.time.slice(0,2)), minute=Number(entry.time.slice(3,5));
  if(hour*60+minute+entry.duration>1440)return;
  const {title,time,duration,color,sourceHref,resourceKind,noReview}=entry;
  return {id,name:label,block:{title,time,duration,subjectKey,color,sourceHref,resourceKind,noReview}};
}

export function parsePlanTemplates(raw:string|null):PlanTemplate[]{
  if(!raw)return [];
  try{
    const rows:unknown=JSON.parse(raw);
    if(!Array.isArray(rows))return [];
    const out:PlanTemplate[]=[];
    const ids=new Set<string>(),names=new Set<string>();
    for(const item of rows.slice(0,maxPlanTemplates*2)){
      const template=makePlanTemplate(item?.id,item?.name,item?.block);
      if(!template||ids.has(template.id)||names.has(template.name.toLowerCase()))continue;
      ids.add(template.id);names.add(template.name.toLowerCase());out.push(template);
      if(out.length===maxPlanTemplates)break;
    }
    return out;
  }catch{return [];}
}
