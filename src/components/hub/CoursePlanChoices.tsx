"use client";

import Link from "next/link";
import { useCallback, useState, useSyncExternalStore } from "react";
import { coursePlanKey, coursePlanLink, parseCoursePlanRequest, type CoursePlanRequest, type CoursePlanUnit } from "@/lib/coursePlan";
import type { PlannerEntry } from "@/lib/studyPlanner";

const eventName="elevateu:course-work";
const key=(userId:string)=>eventName+":v1:"+userId;
const frame="space-y-3 rounded-2xl border border-[var(--surface-border)] p-4";
const button="min-h-11 rounded-xl border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent";
type Task={request:CoursePlanRequest;unit:CoursePlanUnit};
function subscribe(listener:()=>void) {
  window.addEventListener(eventName,listener);window.addEventListener("storage",listener);
  return ()=>{window.removeEventListener(eventName,listener);window.removeEventListener("storage",listener);};
}
function read(userId:string) {
  try{return localStorage.getItem(key(userId))??"[]";}catch{return "[]";}
}
function parse(raw:string):Task[] {
  try {
    const list=JSON.parse(raw);
    if(!Array.isArray(list))return [];
    return list.slice(0,500).flatMap(row=>{
      const request=parseCoursePlanRequest(JSON.stringify(row));
      return request?[{request,unit:request.units[0]}]:[];
    });
  }catch{return [];}
}
function save(userId:string,items:Task[]) {
  try{
    localStorage.setItem(key(userId),JSON.stringify(items.map(({request,unit})=>({...request,units:[unit]}))));
    window.dispatchEvent(new Event(eventName));return true;
  }catch{return false;}
}
export function clearUndatedTopic(userId:string,topicKey:string) {
  const items=parse(read(userId));
  const next=items.filter(x=>coursePlanKey(x.request,x.unit)!==topicKey);
  if(next.length!==items.length)save(userId,next);
}

export function CoursePlanChoices({request,userId,entries,openCalendar}:{
  request?:CoursePlanRequest; userId:string; entries:readonly PlannerEntry[];
  openCalendar:(request:CoursePlanRequest,unit:CoursePlanUnit)=>void;
}) {
  const raw=useSyncExternalStore(subscribe,useCallback(()=>read(userId),[userId]),()=>"[]");
  const work=parse(raw);
  const [unitKey,setUnitKey]=useState("");
  const [status,setStatus]=useState("");
  const unit=request?.units.find(item=>item.key===unitKey)??request?.units[0];
  function add(task:Task) {
    const id=coursePlanKey(task.request,task.unit);
    const items=parse(read(userId));
    if(items.some(row=>coursePlanKey(row.request,row.unit)===id)||entries.some(row=>row.planKey===id&&row.status!=="skipped")) {setStatus("This topic is already in your plan.");return;}
    if(items.length>=500){setStatus("Your undated list is full. Remove or schedule a topic first.");return;}
    setStatus(save(userId,[...items,task])?"Added to Work to cover. No date set.":"Could not save to this browser.");
  }
  function choose(task:Task) {
    openCalendar(task.request,task.unit);
  }
  return <>
    {request&&unit&&<section id="course-plan-draft" className={frame}>
      <h3 className="font-bold">Add to My Plan</h3>
      <p className="text-sm text-secondary">{request.course.name} · {request.title}</p>
      <label className="block text-sm">Course topic<select className={button+" ml-2 max-w-full"} value={unit.key} onChange={e=>setUnitKey(e.target.value)}>
        {request.units.map(item=><option key={item.key} value={item.key}>{item.title}</option>)}
      </select></label>
      <div className="flex flex-wrap gap-2">
        <button className={button} onClick={()=>add({request,unit})}>Add to work to cover</button>
        <button className={button} onClick={()=>choose({request,unit})}>Choose a calendar slot</button>
      </div>
    </section>}
    {(request||work.length>0||status)&&<section className={frame} aria-label="Work to cover">
      <h3 className="font-bold">Work to cover</h3>
      <p className="text-sm text-secondary">Topics without a date. They won’t appear in your calendar until you schedule them.</p>
      {work.length>0&&<ul className="space-y-2">{work.map(task=><li className="flex flex-wrap items-center gap-2" key={coursePlanKey(task.request,task.unit)}>
        <Link href={coursePlanLink(task.request,task.unit)} className="mr-auto underline">{task.unit.title} <span className="text-secondary">· {task.request.course.name}</span></Link>
        <button className={button} onClick={()=>choose(task)}>Choose a calendar slot</button>
        <button className={button} aria-label={"Remove "+task.unit.title} onClick={()=>clearUndatedTopic(userId,coursePlanKey(task.request,task.unit))}>Remove</button>
      </li>)}</ul>}
      <p role="status" className="text-sm">{status}</p>
    </section>}
  </>;
}
