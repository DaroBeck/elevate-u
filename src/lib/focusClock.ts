import type { HubActivity } from "./hubActivity";

import { cleanFocusDetails, type FocusDetails } from "./focusDetails";

export const sprintMinutes = [10,15,25,45,60] as const;
export type FocusMode = "pomodoro" | "sprint";
export type Phase = "focus" | "short" | "long";
export type Run = {id:string; durationMs:number; remainingMs:number; deadline:number|null; details?:FocusDetails};
export type FocusClock = {mode:FocusMode; sprint:number; phase:Phase; rounds:number; run:Run|null};
export const initialClock:FocusClock={mode:"pomodoro",sprint:25,phase:"focus",rounds:0,run:null};
const phases:Phase[]=["focus","short","long"];
const minute=60_000;
function reasonableId(id:unknown):id is string {return typeof id==="string" && /^focus:[a-zA-Z0-9-]{1,100}$/.test(id);}

export function durationFor(s:FocusClock) {
  return (s.mode==="sprint" ? s.sprint : s.phase==="long" ? 15 : s.phase==="short" ? 5 : 25)*minute;
}
export function parseFocusClock(raw:string|null, legacy:string|null):FocusClock {
  try{
    if(!raw && legacy){
      const old=JSON.parse(legacy);
      const duration=old?.end-old?.start;
      if (reasonableId(old?.id)&&Number.isSafeInteger(old?.start)&&old.start>0&&Number.isSafeInteger(old?.end)&&duration>0&&duration<=60*minute) {
        return {...initialClock,mode:"sprint",sprint:sprintMinutes.find(m=>m*minute===duration)??25,
          run:{id:old.id,durationMs:duration,remainingMs:duration,deadline:old.end}};
      }
    }
    if(!raw||raw.length>1500)return initialClock;
    const value=JSON.parse(raw);
    if(!value||typeof value!=="object")return initialClock;
    const s:FocusClock={
      mode:value.mode==="sprint"?"sprint":"pomodoro",
      sprint:sprintMinutes.find(m=>m===value.sprint)??25,
      phase:phases.find(p=>p===value.phase)??"focus",
      rounds:Number.isInteger(value.rounds)&&value.rounds>=0&&value.rounds<=4?value.rounds:0,
      run:null,
    };
    const r=value.run;
    if(reasonableId(r?.id)&&Number.isSafeInteger(r.durationMs)&&r.durationMs>0&&r.durationMs<=60*minute&&
       Number.isSafeInteger(r.remainingMs)&&r.remainingMs>0&&r.remainingMs<=r.durationMs&&
       (r.deadline===null||Number.isSafeInteger(r.deadline)&&r.deadline>0)) {
      const details=cleanFocusDetails(r.details);
      s.run={id:r.id,durationMs:r.durationMs,remainingMs:r.remainingMs,deadline:r.deadline,...(details&&{details})};
    }
    return s;
  }catch{return initialClock;}
}
export function timeLeft(run:Run,now:number) {
  return run.deadline===null ? run.remainingMs : Math.min(run.remainingMs,Math.max(0,run.deadline-now));
}
export function startFocus(s:FocusClock,id:string,now:number,selection?:FocusDetails):FocusClock {
  const duration=durationFor(s);
  const details=s.mode==="sprint"||s.phase==="focus"?cleanFocusDetails(selection):undefined;
  return s.run?s:{...s,run:{id,durationMs:duration,remainingMs:duration,deadline:now+duration,...(details&&{details})}};
}
export function pauseFocus(s:FocusClock,now:number):FocusClock {
  if(!s.run||s.run.deadline===null)return s;
  const remainingMs=timeLeft(s.run,now);
  return remainingMs?{...s,run:{...s.run,deadline:null,remainingMs}}:s;
}
export function resumeFocus(s:FocusClock,now:number):FocusClock {
  if(!s.run||s.run.deadline!==null)return s;
  return {...s,run:{...s.run,deadline:now+s.run.remainingMs}};
}
export function skipRest(s:FocusClock):FocusClock {
  return s.mode==="pomodoro"&&s.phase!=="focus"&&!s.run?
    {...s,phase:"focus",rounds:s.phase==="long"?0:s.rounds}:s;
}
export function finishFocus(s:FocusClock,now:number):{state:FocusClock;activity?:HubActivity;note:string} {
  if(!s.run)return {state:s,note:""};
  const remaining=timeLeft(s.run,now);
  const seconds=Math.floor((s.run.durationMs-remaining)/1000);
  const done=remaining===0;
  const activity=(s.mode==="sprint"||s.phase==="focus")&&seconds>0
    ? {id:s.run.id,seconds,endedAt:done?s.run.deadline??now:now,kind:"focus" as const,...(s.run.details&&{details:s.run.details})}:undefined;
  const state={...s,run:null};
  if(s.mode==="sprint")return {state,activity,note:activity?"Focus time added to Progress.":"Timer stopped."};
  if(s.phase!=="focus") {
    return done
      ? {state:{...state,phase:"focus",rounds:s.phase==="long"?0:s.rounds},note:"Break complete. Start the next focus when you’re ready."}
      : {state,note:"Break stopped. You can restart or skip it."};
  }
  if(!done)return {state,activity,note:activity?"Focus stopped. Only time worked was logged.":"Timer stopped."};
  const rounds=s.rounds%4+1;
  return {state:{...state,rounds,phase:rounds===4?"long":"short"},activity,
    note:rounds===4?"Four rounds complete. Time for a long break.":"Focus complete. Take a short break when you’re ready."};
}
