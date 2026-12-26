"use client";
import { useCallback,useSyncExternalStore } from "react";
import { readHubActivity } from "@/components/hub/hubActivityStorage";
import { bankLocalPrefix } from "./questionBankStorage";
import type { HubActivity } from "./hubActivity";
const empty:HubActivity[]=[];
function subscribe(cb:()=>void){
  function change(e:StorageEvent){if(!e.key||e.key.startsWith("elevateu:hub-activity:owner:v1:")||e.key.startsWith(bankLocalPrefix))cb();}
  window.addEventListener("storage",change);window.addEventListener("elevateu:hub-activity",cb);
  return ()=>{window.removeEventListener("storage",change);window.removeEventListener("elevateu:hub-activity",cb);};
}
export function useAnalyticsActivity(owner:string){
  return useSyncExternalStore(subscribe,useCallback(()=>readHubActivity(owner,false),[owner]),()=>empty);
}
