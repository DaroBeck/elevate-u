"use client";
import {useCallback,useSyncExternalStore} from "react";
import {emptyTaskDesk,parseTaskDesk,type TaskDeskState} from "./taskDeskMeta";
type Store=Pick<Storage,"getItem"|"setItem">;
const prefix="elevateu:task-desk:v1:",event="elevateu:task-desk";
const key=(owner:string)=>prefix+encodeURIComponent(owner);
const fallback={state:emptyTaskDesk(),raw:null,valid:false},server={state:emptyTaskDesk(),raw:null,valid:true};
const cache=new Map<string,{state:TaskDeskState;raw:string|null;valid:boolean}>();
export function readTaskDesk(owner:string,store?:Store){
 try{if(!owner||owner.length>300)return fallback;const raw=(store??localStorage).getItem(key(owner)),old=store?undefined:cache.get(owner);if(old&&old.raw===raw)return old;const state=parseTaskDesk(raw),out={state:state??server.state,raw,valid:state!==null};if(!store)cache.set(owner,out);return out;}catch{return fallback;}
}
const subscribe=(cb:()=>void)=>{const listener=(e:StorageEvent)=>{if(!e.key||e.key.startsWith(prefix))cb();};window.addEventListener(event,cb);window.addEventListener("storage",listener);return()=>{window.removeEventListener(event,cb);window.removeEventListener("storage",listener);};};
export function useTaskDesk(owner:string){return useSyncExternalStore(subscribe,useCallback(()=>readTaskDesk(owner),[owner]),()=>server);}
export function updateTaskDesk(owner:string,fn:(prev:TaskDeskState)=>TaskDeskState|undefined,store?:Store){
 const cur=readTaskDesk(owner,store);if(!cur.valid)return false;
 try{const s=store??localStorage,next=fn(cur.state);if(!next)return false;const raw=JSON.stringify(next);if(!parseTaskDesk(raw)||s.getItem(key(owner))!==cur.raw)return false;s.setItem(key(owner),raw);if(!store)window.dispatchEvent(new Event(event));return true;}catch{return false;}
}
