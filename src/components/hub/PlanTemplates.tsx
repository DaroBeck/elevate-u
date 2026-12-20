"use client";

import { BookmarkPlus, CopyPlus, Trash2 } from "lucide-react";
import { useCallback, useState, useSyncExternalStore } from "react";
import {makePlanTemplate,maxPlanTemplateName,maxPlanTemplates,normaliseTemplateName,parsePlanTemplates,type PlanTemplate} from "@/lib/planTemplates";
import type {PlannerEntry} from "@/lib/studyPlanner";

const templateEvent="elevateu:plan-templates-changed";
const cache=new Map<string,{raw:string|null;items:PlanTemplate[]}>();
const empty:PlanTemplate[]=[];
const serverSnapshot=()=>empty;
const storageKey=(userId:string)=>"elevateu:plan-templates:v1:"+userId;
const button="planner-button";

function snapshot(key:string){
  try{
    const raw=localStorage.getItem(key);
    const previous=cache.get(key);
    if(previous?.raw===raw)return previous.items;
    const items=parsePlanTemplates(raw);
    cache.set(key,{raw,items});
    return items;
  }catch{return empty;}
}

export type SaveTemplateResult="saved"|"exists"|"invalid"|"full"|"unavailable";

export function usePlanTemplates(userId:string){
  const key=storageKey(userId);
  const subscribe=useCallback((listener:()=>void)=>{
    function storage(event:StorageEvent){if(event.key===key||event.key===null)listener();}
    window.addEventListener(templateEvent,listener);
    window.addEventListener("storage",storage);
    return ()=>{window.removeEventListener(templateEvent,listener);window.removeEventListener("storage",storage);};
  },[key]);
  const items=useSyncExternalStore(subscribe,useCallback(()=>snapshot(key),[key]),serverSnapshot);
  const save=useCallback((name:string,entry:PlannerEntry):SaveTemplateResult=>{
    try{
      const current=snapshot(key);
      const value=makePlanTemplate(crypto.randomUUID(),name,entry);
      if(!value)return "invalid";
      if(current.some(x=>x.name.toLowerCase()===value.name.toLowerCase()))return "exists";
      if(current.length>=maxPlanTemplates)return "full";
      window.localStorage.setItem(key,JSON.stringify([value,...current]));
      window.dispatchEvent(new Event(templateEvent));return "saved";
    }catch{return "unavailable";}
  },[key]);
  const remove=useCallback((id:string)=>{
    try{
      const current=snapshot(key);
      if(!current.some(x=>x.id===id))return true;
      window.localStorage.setItem(key,JSON.stringify(current.filter(x=>x.id!==id)));
      window.dispatchEvent(new Event(templateEvent));return true;
    }catch{return false;}
  },[key]);
  return {items,save,remove};
}

export function PlanTemplatesPanel({templates,onUse,onRemove}:{templates:readonly PlanTemplate[];onUse:(template:PlanTemplate)=>void;onRemove:(id:string)=>boolean}){
  const [pending,setPending]=useState<string>();
  const [status,setStatus]=useState("");
  return <section className="space-y-3" aria-label="Study block templates">
    <p className="text-sm text-secondary">Choose a template to fill a new block. It won’t appear on the calendar until you save it.</p>
    {!templates.length&&<p className="rounded-xl border border-[var(--surface-border)] p-3 text-sm">No saved templates. Open any named block and choose <strong>Save as template</strong>.</p>}
    {!!templates.length&&<ul className="space-y-2">{templates.map(template=><li key={template.id} className="space-y-2 rounded-xl border border-[var(--surface-border)] p-3">
      <div className="min-w-0"><strong className="block break-words text-sm">{template.name}</strong>
        <p className="break-words text-xs text-secondary">{template.block.title} · {template.block.duration} min · {template.block.time}</p></div>
      <div className="flex flex-wrap gap-2">
        {pending!==template.id?<><button type="button" className={button} onClick={()=>onUse(template)} aria-label={"Use "+template.name}><CopyPlus size={15} aria-hidden="true"/> Use</button>
          <button type="button" className={button} onClick={()=>{setPending(template.id);setStatus("");}} aria-label={"Remove "+template.name}><Trash2 size={15} aria-hidden="true"/> Remove</button></>:
          <><p className="basis-full text-xs text-secondary">Remove this template? Your scheduled blocks will stay.</p>
            <button type="button" className={button} onClick={()=>{const removed=onRemove(template.id);setStatus(removed?"Template removed.":"Couldn’t remove the template from this browser.");setPending(undefined);}}>Remove template</button>
            <button type="button" className={button} onClick={()=>setPending(undefined)}>Cancel</button></>}
      </div>
    </li>)}</ul>}
    <p role="status" className="text-sm text-secondary">{status}</p>
  </section>;
}

export function SavePlanTemplate({entry,onSave}:{entry:PlannerEntry;onSave:(name:string,entry:PlannerEntry)=>SaveTemplateResult}){
  const [editing,setEditing]=useState(false);
  const [name,setName]=useState("");
  const [status,setStatus]=useState("");
  const usable=Boolean(entry.title.trim());
  function save(){
    const result=onSave(name,entry);
    if(result==="saved")setEditing(false);
    setStatus(result==="saved"?"Template saved.":result==="exists"?"You already have a template with that name.":
      result==="full"?`You can keep up to ${maxPlanTemplates} templates. Remove one first.`:
      result==="invalid"?"Enter a template name and a valid block that ends by midnight.":"This browser couldn’t save the template.");
  }
  return <div className="space-y-2 rounded-xl border border-[var(--surface-border)] p-3">
    {!editing?<button type="button" className={button} disabled={!usable} onClick={()=>{setName(entry.title.trim().slice(0,maxPlanTemplateName));setStatus("");setEditing(true);}}>
      <BookmarkPlus size={15} aria-hidden="true"/> Save as template
    </button>:<div className="space-y-2">
      <label className="block text-sm font-medium">Template name
        <input className="mt-1 min-h-11 w-full rounded-lg border border-[var(--surface-border-strong)] bg-primary px-3" maxLength={maxPlanTemplateName} value={name}
          onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();if(normaliseTemplateName(name))save();}}}/>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={!normaliseTemplateName(name)} onClick={save}>Save template</button>
        <button type="button" className={button} onClick={()=>{setEditing(false);setStatus("");}}>Cancel template</button>
      </div>
      <p className="text-xs text-secondary">A template saves your block details, not a date or completion status.</p>
    </div>}
    <p className={status?"text-sm text-secondary":"sr-only"} role="status">{status}</p>
  </div>;
}
