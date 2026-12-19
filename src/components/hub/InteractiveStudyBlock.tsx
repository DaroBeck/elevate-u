"use client";

import {useId,useRef,useState,type CSSProperties,type PointerEvent,type ReactNode} from "react";
import {asMinutes,atMinute} from "@/lib/plannerCalendar";
import {adjustPlannerSlot,samePlannerSlot,type PlanGesture,type Slot} from "@/lib/plannerDirectAdjustment";
import type {PlannerColor} from "@/lib/plannerColors";
import type {PlannerEntry} from "@/lib/studyPlanner";
import "./interactive-study-block.css";

type Gesture = {
  pointer:number; kind:PlanGesture; startX:number; startY:number;
  source:HTMLElement; lanes:HTMLElement[]; crossedThreshold:boolean;
};
type Preview = {slot:Slot; x:number; y:number; height?:number; kind:PlanGesture};
const minutesPerDay=1440;
const dragThreshold=5;

export function InteractiveStudyBlock({entry,label,title,color,style,onEdit,onAdjust,children}:{
  entry:PlannerEntry; label:string; title:string; color:PlannerColor; style:CSSProperties;
  onEdit:()=>void; onAdjust:(entry:PlannerEntry,next:Slot)=>void; children:ReactNode;
}) {
  const instructionsId=useId();
  const active=useRef<Gesture|undefined>(undefined);
  const suppressClick=useRef(false);
  const [preview,setPreview]=useState<Preview>();
  const canAdjust=entry.status!=="done"&&entry.status!=="skipped";

  function clear(){
    active.current=undefined;
    setPreview(undefined);
  }
  function start(event:PointerEvent<HTMLButtonElement>){
    // A study block owns this gesture. Do not begin an empty-slot drag behind it.
    event.stopPropagation();
    suppressClick.current=false;
    if(!canAdjust||event.button!==0||event.pointerType==="touch"||!event.isPrimary)return;
    const element=event.currentTarget;
    const source=element.closest<HTMLElement>("[data-planner-date]");
    if(!source?.parentElement)return;
    const target=event.target instanceof Element?event.target:undefined;
    const kind=target?.closest("[data-direct-resize]")?"resize":"move";
    active.current={pointer:event.pointerId,kind,startX:event.clientX,startY:event.clientY,
      source,lanes:Array.from(source.parentElement.querySelectorAll<HTMLElement>(":scope > [data-planner-date]")),crossedThreshold:false};
    element.focus({preventScroll:true});
    element.setPointerCapture(event.pointerId);
  }
  function project(event:PointerEvent<HTMLButtonElement>,gesture:Gesture):Preview|undefined {
    const dx=event.clientX-gesture.startX,dy=event.clientY-gesture.startY;
    if(!gesture.crossedThreshold){
      if((gesture.kind==="resize"?Math.abs(dy):Math.hypot(dx,dy))<dragThreshold)return;
      gesture.crossedThreshold=true;
    }
    const source=gesture.source.getBoundingClientRect();
    const lane=gesture.kind==="resize"?gesture.source:gesture.lanes.find(candidate=>{
      const rect=candidate.getBoundingClientRect();
      return event.clientX>=rect.left&&event.clientX<rect.right;
    });
    if(!lane?.dataset.plannerDate||!source.height)return;
    const slot=adjustPlannerSlot(entry,gesture.kind,dy*minutesPerDay/source.height,lane.dataset.plannerDate);
    return {
      slot,kind:gesture.kind,x:lane.getBoundingClientRect().left-source.left,
      y:(asMinutes(slot.time)-asMinutes(entry.time))*source.height/minutesPerDay,
      ...(gesture.kind==="resize"&&{height:slot.duration*source.height/minutesPerDay}),
    };
  }
  function move(event:PointerEvent<HTMLButtonElement>){
    const g=active.current;
    if(g?.pointer!==event.pointerId)return;
    event.stopPropagation();
    setPreview(project(event,g));
  }
  function stop(event:PointerEvent<HTMLButtonElement>){
    const g=active.current;
    if(g?.pointer!==event.pointerId)return;
    event.stopPropagation();
    const next=project(event,g);
    suppressClick.current=g.crossedThreshold||g.kind==="resize";
    clear();
    if(next&&!samePlannerSlot(next.slot,entry))onAdjust(entry,next.slot);
  }

  return <button type="button" id={"plan-entry-"+entry.id} aria-label={label}
    aria-describedby={canAdjust?instructionsId:undefined}
    title={title+(canAdjust?" · Drag to move; drag the lower edge to resize.":"")}
    data-color={color} data-state={entry.status} data-direct-plan-dragging={preview?"true":undefined}
    className={"planner-block direct-plan-block"+(canAdjust?" direct-plan-adjustable":"")}
    style={preview?{...style,transform:`translate(${preview.x}px,${preview.y}px)`,...(preview.height!==undefined&&{height:preview.height})}:style}
    onPointerDown={start} onPointerMove={move} onPointerUp={stop}
    onPointerCancel={event=>{if(active.current?.pointer===event.pointerId){event.stopPropagation();suppressClick.current=true;clear();}}}
    onLostPointerCapture={event=>{if(active.current?.pointer===event.pointerId)clear();}}
    onKeyDown={event=>{
      if(event.key!=="Escape"||!active.current)return;
      event.preventDefault();event.stopPropagation();
      const pointer=active.current.pointer;
      clear();suppressClick.current=true;
      if(event.currentTarget.hasPointerCapture(pointer))event.currentTarget.releasePointerCapture(pointer);
    }}
    onClick={event=>{
      event.stopPropagation();
      if(suppressClick.current&&event.detail!==0){event.preventDefault();suppressClick.current=false;return;}
      onEdit();
    }}>
    {preview?<><span className="planner-block-title">{entry.title}</span><small>{preview.slot.time}–{atMinute(asMinutes(preview.slot.time)+preview.slot.duration)}</small></>:children}
    {canAdjust&&<><span className="sr-only" id={instructionsId}>Open to edit. With a mouse, drag to move or drag the lower edge to resize.</span><span aria-hidden="true" className="direct-plan-resize" data-direct-resize/></>}
  </button>;
}
