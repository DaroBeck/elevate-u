import {canopyIdPattern} from "./canopy";
import type {GroupStudy} from "./canopyStudy";
export type ProgressCanopyRoom={id:string;name:string};
export function progressCanopyRooms(raw:unknown):ProgressCanopyRoom[] {
  if(!raw||typeof raw!=="object"||!("rooms" in raw)||!Array.isArray(raw.rooms))return [];
  const unique=new Map<string,ProgressCanopyRoom>();
  for(const room of raw.rooms.slice(0,16)){
    if(!room||typeof room.id!=="string"||!canopyIdPattern.test(room.id)||typeof room.name!=="string"||!room.name.trim()||room.name.length>48)continue;
    unique.set(room.id,{id:room.id,name:room.name.trim()});
  }
  return [...unique.values()];
}
export function progressCanopyTotals(raw:unknown):GroupStudy["totals"] {
  if(!raw||typeof raw!=="object"||!("totals" in raw)||!Array.isArray(raw.totals))return [];
  const unique=new Map<number,GroupStudy["totals"][number]>();
  for(const x of raw.totals.slice(0,30)){
    if(!x||!Number.isInteger(x.seat)||x.seat<1||x.seat>100||
      !Number.isSafeInteger(x.today)||x.today<0||!Number.isSafeInteger(x.week)||x.week<x.today||x.week>604800)continue;
    unique.set(x.seat,{seat:x.seat,you:x.you===true,today:x.today,week:x.week,active:x.active===true,goalCount:Number.isSafeInteger(x.goalCount)&&x.goalCount>0?x.goalCount:0});
  }
  return [...unique.values()];
}
