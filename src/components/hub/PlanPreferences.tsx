"use client";
import { useState } from "react";
import { defaultAvailability, validTime, type Availability, type PreviewAdjustment } from "@/lib/realisticPlan";
import type { weekReview } from "@/lib/hubWeek";

const key=(user:string)=>"elevateu:plan-preferences:v1:"+user;
const adjustments: readonly PreviewAdjustment[]=["shorter","protect","retry","starter","specific"];
export function readPlanPreferences(user:string):{ availability:Availability; adjustment?:PreviewAdjustment } {
  try {
    const raw=JSON.parse(localStorage.getItem(key(user))??"null");
    const parse=(kind:keyof Availability)=>{
      const v=raw?.availability?.[kind];
      return typeof v?.enabled==="boolean"&&typeof v.start==="string"&&typeof v.end==="string"&&validTime(v.start)&&validTime(v.end)&&v.start<v.end
        ? {enabled:v.enabled,start:v.start,end:v.end} : defaultAvailability[kind];
    };
    return {availability:{school:parse("school"),weekend:parse("weekend")},adjustment:adjustments.includes(raw?.adjustment)?raw.adjustment:undefined};
  } catch {return {availability:defaultAvailability};}
}
export function writePlanPreferences(user:string, value:ReturnType<typeof readPlanPreferences>){
  try {localStorage.setItem(key(user),JSON.stringify(value));return true;} catch {return false;}
}
export function ApplyPlanChange({userId,review}:{userId:string;review:ReturnType<typeof weekReview>}) {
  const [message,setMessage]=useState("");
  return <div className="mt-2 flex flex-wrap items-center gap-2">
    <button className="hub-soft min-h-11" type="button" onClick={()=>{
      const ok=writePlanPreferences(userId,{...readPlanPreferences(userId),adjustment:review.adjustment});
      setMessage(ok?"Applied to your next plan preview. Nothing was scheduled.":"Couldn’t save the change in this browser.");
    }}>Use this change in my next preview</button>
    <span role="status" className="text-xs text-secondary">{message}</span>
  </div>;
}
